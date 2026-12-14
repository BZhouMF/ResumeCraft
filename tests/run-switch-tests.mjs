// 稿件切换的端到端回归：内容正确性 + 切换耗时预算。
// 背景：切换曾经串行走「输入防抖 280ms → 全量重排 → 每套模板重复预热」，
// 实测 430ms 左右；现在改为立即重排 + 每套模板只预热一次 + 预览渲染缓存。
// 运行：node tests/run-switch-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-switch-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到测试稿：${fixturePath}`);
  process.exit(1);
}

// 28 份测试稿里前 10 套（20 份）都是同一个人（周明远），不能再靠姓名判断切没切对；
// 改成按稿件名映射到「页数 + 独有内容」：多页长稿含远程实习公司，单页短稿没有。
const LONG_MARKER = '杭州鲸落网络';
const draftInfo = new Map();
{
  const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
  for (const item of fixture.manuscripts) {
    const isLong = item.name.startsWith('多页');
    draftInfo.set(item.name, { isLong, pages: isLong ? 2 : 1 });
  }
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--window-size=1500,1200',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`,
  'about:blank'
], { stdio: 'ignore' });

async function getJson(path) {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}${path}`);
      if (response.ok) return response.json();
    } catch {}
    await sleep(100);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

let socket;
let send;
let evaluate;

async function waitUntil(expression, timeout = 8000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const value = await evaluate(expression);
    if (value) return value;
    await sleep(60);
  }
  throw new Error(`等待超时：${expression}`);
}

function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}

try {
  const targets = await getJson('/json');
  const target = targets.find((item) => item.type === 'page');
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    socket.addEventListener('open', res, { once: true });
    socket.addEventListener('error', rej, { once: true });
  });

  const pending = new Map();
  let messageId = 0;
  send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++messageId;
    pending.set(id, { res, rej });
    socket.send(JSON.stringify({ id, method, params }));
  });
  evaluate = async (expression, awaitPromise = true) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    return reply.result.value;
  };
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 300));
    }
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1200);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1500);

  await evaluate(`window.__switchTo = function (name) {
    return new Promise(function (res) {
      var items = Array.from(document.querySelectorAll('.manuscript-item'));
      var item = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() === name; })[0];
      if (!item) { res(false); return; }
      window.__clickAt = performance.now();
      var t0 = performance.now();
      item.click();
      var started = Date.now();
      var check = function () {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (stage && !stage.classList.contains('is-rendering') && canvas && canvas.children.length) {
          requestAnimationFrame(function () {
            requestAnimationFrame(function () { res(Math.round(performance.now() - t0)); });
          });
          return;
        }
        if (Date.now() - started > 4000) { res(Math.round(performance.now() - t0)); return; }
        setTimeout(check, 8);
      };
      check();
    });
  };
  window.__renderStats = [];
  window.__clickAt = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function (options) {
      window.__renderStats.push({ delay: Math.round(performance.now() - window.__clickAt) });
      return original.call(this, options);
    };
  })();
  true`, false);

  const manuscripts = await evaluate(`Array.from(document.querySelectorAll('.manuscript-item')).map(function (el) {
    return { name: el.querySelector('.manuscript-name').textContent.trim() };
  })`, false);
  const has = async (needle) => evaluate(`document.getElementById('preview-canvas').textContent.indexOf(${JSON.stringify(needle)}) !== -1`, false);

  const targets2 = [manuscripts[1], manuscripts[2], manuscripts[1], manuscripts[3], manuscripts[1]];
  const timings = [];
  await evaluate(`window.__switchTo(${JSON.stringify(targets2[0].name)})`, true); // 预热
  for (let index = 0; index < targets2.length; index += 1) {
    const elapsed = await evaluate(`window.__switchTo(${JSON.stringify(targets2[index].name)})`, true);
    timings.push(elapsed);
    const info = draftInfo.get(targets2[index].name) || { isLong: false, pages: 1 };
    const state = await evaluate(`({
      total: Number(document.getElementById('page-total').textContent || 0),
      text: document.getElementById('preview-canvas').textContent
    })`);
    const longMarkerOk = info.isLong ? state.text.includes(LONG_MARKER) : !state.text.includes(LONG_MARKER);
    record(`切到「${targets2[index].name}」预览内容正确`,
      state.text.includes('周明远') && longMarkerOk && state.total === info.pages,
      `${elapsed}ms · ${state.total} 页 · 长稿标记 ${longMarkerOk}`);
  }

  const sorted = timings.slice().sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];
  console.log(`INFO  切换耗时：median ${median}ms, min ${sorted[0]}ms, max ${sorted[sorted.length - 1]}ms`);

  // 结构性断言（不受机器负载影响）：切换不等输入防抖，且切回看过的稿件走缓存不重排
  const stats = await evaluate(`window.__renderStats.slice()`, false);
  const maxDelay = Math.max.apply(null, stats.map((item) => item.delay));
  console.log(`INFO  点击 → 排版开始的最大延迟 ${maxDelay}ms，排版次数 ${stats.length}`);
  record('切换不等待输入防抖（点击到排版开始 <100ms）', maxDelay < 100, `${maxDelay}ms`);

  await evaluate(`window.__renderStats = []; true`, false);
  await evaluate(`window.__switchTo(${JSON.stringify(manuscripts[1].name)})`, true);
  await evaluate(`window.__switchTo(${JSON.stringify(manuscripts[2].name)})`, true);
  await evaluate(`window.__switchTo(${JSON.stringify(manuscripts[1].name)})`, true);
  const cachedStats = await evaluate(`window.__renderStats.slice()`, false);
  record('切回已看过稿件命中缓存（3 次切换只重排 1 次）', cachedStats.length === 1, `重排 ${cachedStats.length} 次`);

  // 编辑必须让缓存失效：改姓名后预览立即反映
  await evaluate(`(() => {
    const input = document.getElementById('fullname');
    input.value = '切换回归测试姓名';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  record('编辑后预览更新为新姓名', await has('切换回归测试姓名'));
  await evaluate(`window.__switchTo(${JSON.stringify(manuscripts[2].name)})`, true);
  await evaluate(`window.__switchTo(${JSON.stringify(manuscripts[1].name)})`, true);
  record('切回后仍显示编辑后的姓名', await has('切换回归测试姓名'));
  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} switch tests`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error('FAILED:', error.message);
  console.log(consoleErrors.join('\n'));
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
