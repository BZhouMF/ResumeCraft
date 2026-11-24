// 切换模板的端到端回归：左栏稿件菜单里的「切换模板」入口，只改版式不改内容。
// 覆盖：入口/弹窗结构、当前模板禁用态、弹窗内用当前稿件渲染预览、应用后页眉与左栏同步、
// 工作区预览按新模板重排、取消不改动、以及给非活跃稿件换模板。
// 运行：node tests/run-template-switch-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-20份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = mkdtempSync(join(tmpdir(), 'resume-template-tests-'));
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
  if (!ok) process.exitCode = 1;
}

// 打开某份稿件的三点菜单，再点「切换模板」
async function openTemplateModalFor(name) {
  await evaluate(`(() => {
    const items = Array.from(document.querySelectorAll('.manuscript-item'));
    const item = items.filter((el) => el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)})[0];
    if (!item) return false;
    item.querySelector('.manuscript-menu-btn').click();
    return true;
  })()`);
  await sleep(150);
  await evaluate(`document.querySelector('#manuscript-menu [data-menu-action="template"]').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`!document.getElementById('template-switch-preview').querySelector('.template-switch-skeleton')`, 10000);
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
  evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    return reply.result.value;
  };
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 300));
    }
    if (message.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(String(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text).slice(0, 300));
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
  await evaluate(`localStorage.clear(); true`);
  await send('Page.reload');
  await sleep(1200);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`document.getElementById('welcome-import-btn').click(); true`);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1200);

  const activeName = await evaluate(`document.querySelector('.manuscript-item.is-active .manuscript-name').textContent.trim()`);
  const personName = await evaluate(`document.getElementById('fullname').value.trim()`);
  const started = await evaluate(`({
    header: document.getElementById('editor-template-name').textContent.trim(),
    pages: document.querySelectorAll('#preview-canvas .resume-page').length,
    railMeta: document.querySelector('.manuscript-item.is-active .manuscript-meta').textContent.trim()
  })`);

  // 1) 预览页眉上的显式「切换模板」按钮
  const btnInfo = await evaluate(`(() => {
    const btn = document.getElementById('switch-template-btn');
    if (!btn) return { exists: false };
    const rect = btn.getBoundingClientRect();
    const head = document.querySelector('.preview-head').getBoundingClientRect();
    return { exists: true, text: btn.textContent.trim(), visible: rect.width > 0 && rect.height > 0, insideHead: rect.right <= head.right + 1 && rect.left >= head.left - 1 };
  })()`);
  record('预览页眉有显式切换模板按钮', btnInfo.exists && btnInfo.visible && btnInfo.text === '切换模板', `${btnInfo.text} insideHead=${btnInfo.insideHead}`);
  await evaluate(`document.getElementById('switch-template-btn').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  record('点按钮能打开切换弹窗', true);
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);

  // 2) 左栏菜单入口
  await evaluate(`document.querySelector('.manuscript-item.is-active .manuscript-menu-btn').click(); true`);
  await sleep(150);
  const menuActions = await evaluate(`Array.from(document.querySelectorAll('#manuscript-menu [data-menu-action]')).map((el) => el.getAttribute('data-menu-action')).join(',')`);
  record('左栏菜单含「切换模板」', menuActions.split(',').includes('template'), menuActions);

  // 3) 弹窗结构 + 当前模板禁用
  await evaluate(`document.querySelector('#manuscript-menu [data-menu-action="template"]').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  const modal = await evaluate(`({
    chips: document.querySelectorAll('#template-switch-grid .template-chip').length,
    currentTag: document.querySelectorAll('#template-switch-grid .template-chip-tag').length,
    disabled: document.getElementById('template-switch-apply').disabled
  })`);
  record('模板清单 10 套且标出当前模板', modal.chips === 10 && modal.currentTag === 1, `chips=${modal.chips} tag=${modal.currentTag}`);
  const chipLayout = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const chips = Array.from(grid.querySelectorAll('.template-chip'));
    const rows = new Set(chips.map((el) => Math.round(el.getBoundingClientRect().y)));
    const gridRect = grid.getBoundingClientRect();
    const overflow = chips.some((el) => el.getBoundingClientRect().right > gridRect.right + 1);
    return { rows: rows.size, count: chips.length, overflow, swatches: grid.querySelectorAll('.template-chip-swatch').length };
  })()`);
  record('模板项改紧凑两列色卡', chipLayout.rows === 5 && chipLayout.count === 10 && !chipLayout.overflow && chipLayout.swatches === 10,
    `rows=${chipLayout.rows} swatches=${chipLayout.swatches} overflow=${chipLayout.overflow}`);
  record('停在当前模板时应用按钮禁用', modal.disabled === true, String(modal.disabled));
  await waitUntil(`document.querySelectorAll('#template-switch-preview .resume-page').length === 1`, 10000);
  const modalPreview = await evaluate(`({
    name: document.querySelector('#template-switch-preview .resume-page').textContent,
    status: document.getElementById('template-switch-status').textContent.trim()
  })`);
  record('弹窗用示例内容渲染预览', modalPreview.name.includes('周明远') && modalPreview.status.includes('示例内容'), modalPreview.status);

  // 3) 取消不改动
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
  const afterCancel = await evaluate(`document.getElementById('editor-template-name').textContent.trim()`);
  record('取消后模板不变', afterCancel === started.header, `${started.header} → ${afterCancel}`);

  // 4) 选另一套模板并应用
  await openTemplateModalFor(activeName);
  await evaluate(`(() => {
    const chip = Array.from(document.querySelectorAll('#template-switch-grid .template-chip'))
      .find((el) => el.getAttribute('data-template') === '3');
    chip.click();
    return true;
  })()`);
  await waitUntil(`!document.getElementById('template-switch-apply').disabled`, 4000);
  await waitUntil(`document.querySelectorAll('#template-switch-preview .resume-page').length === 1`, 10000);
  const applied = await evaluate(`({
    selected: document.querySelectorAll('#template-switch-grid .template-chip.is-selected').length,
    selectedId: (document.querySelector('#template-switch-grid .template-chip.is-selected') || {}).getAttribute
      ? document.querySelector('#template-switch-grid .template-chip.is-selected').getAttribute('data-template') : '',
    status: document.getElementById('template-switch-status').textContent.trim()
  })`);
  record('选中态唯一且指向模板 3', applied.selected === 1 && applied.selectedId === '3', `${applied.selectedId} / ${applied.status}`);
  record('切换前能看到该模板页数', /页/.test(applied.status), applied.status);

  await evaluate(`document.getElementById('template-switch-apply').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
  await waitUntil(`document.getElementById('editor-template-name').textContent.trim() !== ${JSON.stringify(started.header)}`, 8000);
  await sleep(900);
  const afterApply = await evaluate(`({
    header: document.getElementById('editor-template-name').textContent.trim(),
    railMeta: document.querySelector('.manuscript-item.is-active .manuscript-meta').textContent.trim(),
    pages: document.querySelectorAll('#preview-canvas .resume-page').length,
    firstPageText: (document.querySelector('#preview-canvas .resume-page') || { textContent: '' }).textContent,
    toast: document.getElementById('toast').textContent.trim()
  })`);
  record('页眉模板名已切换', afterApply.header !== started.header && afterApply.header.length > 0, `${started.header} → ${afterApply.header}`);
  record('左栏元信息同步新模板', afterApply.railMeta.includes(afterApply.header), afterApply.railMeta);
  record('预览已按新模板重排且内容保留', afterApply.pages > 0 && afterApply.firstPageText.includes(personName), `pages=${afterApply.pages}`);
  record('应用后有 toast 提示', afterApply.toast.includes(afterApply.header), afterApply.toast);

  // 5) 页眉模板名也能开弹窗（给当前稿件）
  await evaluate(`document.getElementById('editor-template-chip').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`!document.getElementById('template-switch-preview').querySelector('.template-switch-skeleton')`, 10000);
  const viaChip = await evaluate(`({
    chips: document.querySelectorAll('#template-switch-grid .template-chip').length,
    selected: (document.querySelector('#template-switch-grid .template-chip.is-selected') || {}).getAttribute
      ? document.querySelector('#template-switch-grid .template-chip.is-selected').getAttribute('data-template') : ''
  })`);
  record('页眉模板名可直接开切换弹窗', viaChip.chips === 10 && viaChip.selected === '3', `chips=${viaChip.chips} selected=${viaChip.selected}`);
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);

  // 6) 给非活跃稿件换模板
  const otherName = await evaluate(`(() => {
    const item = Array.from(document.querySelectorAll('.manuscript-item')).find((el) => !el.classList.contains('is-active'));
    return item ? item.querySelector('.manuscript-name').textContent.trim() : '';
  })()`);
  if (otherName) {
    const activeHeaderBefore = await evaluate(`document.getElementById('editor-template-name').textContent.trim()`);
    await openTemplateModalFor(otherName);
    const otherSelected = await evaluate(`(() => {
      const chips = Array.from(document.querySelectorAll('#template-switch-grid .template-chip'));
      const current = chips.find((el) => el.classList.contains('is-selected'));
      const next = chips.find((el) => !el.classList.contains('is-selected'));
      next.click();
      return { current: current ? current.getAttribute('data-template') : '', next: next.getAttribute('data-template') };
    })()`);
    await waitUntil(`!document.getElementById('template-switch-apply').disabled`, 4000);
    await evaluate(`document.getElementById('template-switch-apply').click(); true`);
    await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
    await sleep(600);
    const otherState = await evaluate(`(() => {
      const item = Array.from(document.querySelectorAll('.manuscript-item')).find((el) => el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(otherName)});
      return {
        meta: item ? item.querySelector('.manuscript-meta').textContent.trim() : '',
        activeHeader: document.getElementById('editor-template-name').textContent.trim()
      };
    })()`);
    record('非活跃稿件也能换模板', otherState.meta !== '' && !otherState.meta.includes(otherSelected.current),
      `${otherSelected.current} → ${otherSelected.next} / ${otherState.meta}`);
    record('换非活跃稿件不影响当前稿件页眉', otherState.activeHeader === activeHeaderBefore, otherState.activeHeader);
  }

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} PASS`);
  process.exitCode = failed.length ? 1 : 0;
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
