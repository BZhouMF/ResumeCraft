// D4 端到端回归：工作经历管理幅度（团队 / 汇报 / 预算 / 营收）
// 运行：node tests/run-management-scope-tests.mjs
// 覆盖：14 套模板渲染、空/部分字段、表单折叠与摘要、预览同步、导出 JSON、英文标签。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-management-tests-')));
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

async function waitUntil(expression, timeout = 12000) {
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
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1000);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(800);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1800);

  await evaluate(`window.__mRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__mRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__mWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__mRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 9000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__mExport = function () {
    return new Promise(function (res) {
      if (!window.__mExportHooked) {
        window.__mExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__mDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__mDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__mDraft || Date.now() - started > 8000) { res(window.__mDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__mBase = {
    fullname: 'D4 测试', jobIntention: '技术总监', phone: '13800138000', email: 'm@example.com',
    education: [{ school: '浙江大学', major: '计算机', start: '2012-09', end: '2016-06' }],
    experience: [{
      company: '甲公司', position: '技术总监', start: '2020-07', end: '至今', description: '负责研发团队。',
      teamSize: '20 人', reportsTo: 'CTO', budget: '500 万', revenue: '1.2 亿'
    }],
    skills: 'JavaScript, TypeScript, Vue', honors: '一等奖学金', certificates: 'CET-6', selfIntro: '测试用自评。'
  };
  window.__mRender = function (templateId, experience) {
    var data = JSON.parse(JSON.stringify(window.__mBase));
    data.experience = experience || data.experience;
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
      return rendered.pages.map(function (page) { return page.textContent.replace(/\\s+/g, ' ').trim(); }).join(' ');
    });
  };
  true`, false);

  // 1. 14 套模板都渲染管理幅度
  const allTemplates = await evaluate(`(function () {
    var ids = ['1','2','3','4','5','6','7','8','9','10','11','12','13','14'];
    var out = {};
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.__mRender(id).then(function (text) { out[id] = text; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const expected = '管理幅度：团队 20 人 · 汇报 CTO · 预算 500 万 · 营收 1.2 亿';
  const missing = Object.keys(allTemplates).filter((id) => allTemplates[id].indexOf(expected) === -1);
  record('14 套模板都显示完整管理幅度', missing.length === 0, missing.length ? '缺失模板 ' + missing.join(',') : '14/14');

  // 2. 空字段 / 部分字段
  const emptyText = await evaluate(`window.__mRender('1', [{ company: '甲公司', position: '前端', start: '2020-07', end: '2022-09', description: '负责业务。' }])`, true);
  record('没填管理幅度时不出现空行', emptyText.indexOf('管理幅度') === -1 && emptyText.indexOf('undefined') === -1, emptyText.slice(0, 80));
  const partialText = await evaluate(`window.__mRender('1', [{ company: '甲公司', position: '主管', start: '2020-07', end: '2022-09', teamSize: '8' }])`, true);
  record('只填团队人数时只输出团队一项',
    partialText.indexOf('管理幅度：团队 8') !== -1 && partialText.indexOf('汇报') === -1 &&
    partialText.indexOf('预算') === -1 && partialText.indexOf('营收') === -1, partialText.slice(0, 80));

  // 3. 表单折叠与摘要
  const initial = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item');
    return {
      hidden: item.querySelector('.management-fields').classList.contains('hidden'),
      summary: item.querySelector('.management-summary').textContent.trim()
    };
  })()`, false);
  record('管理幅度默认折叠且摘要为空', initial.hidden && initial.summary === '', JSON.stringify(initial));
  await evaluate(`document.querySelector('#experience-container .management-toggle').click(); true`, false);
  const opened = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item');
    return {
      hidden: item.querySelector('.management-fields').classList.contains('hidden'),
      expanded: item.querySelector('.management-toggle').getAttribute('aria-expanded')
    };
  })()`, false);
  record('点开管理幅度后展开四个输入框', !opened.hidden && opened.expanded === 'true', JSON.stringify(opened));

  // 4. 录入 → 预览
  const fill = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item');
    var values = {
      '.experience-team-size': '20 人', '.experience-reports-to': 'CTO',
      '.experience-budget': '500 万', '.experience-revenue': '1.2 亿'
    };
    Object.keys(values).forEach(function (selector) {
      var input = item.querySelector(selector);
      input.value = values[selector];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__mWait()`, true);
  await sleep(500);
  const previewText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('表单录入后预览同步出现管理幅度', fill && previewText.indexOf(expected) !== -1, previewText.slice(0, 120));

  // 5. 收起后摘要
  await evaluate(`document.querySelector('#experience-container .management-toggle').click(); true`, false);
  const collapsed = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item');
    return {
      hidden: item.querySelector('.management-fields').classList.contains('hidden'),
      summary: item.querySelector('.management-summary').textContent.trim()
    };
  })()`, false);
  record('收起后显示一行摘要', collapsed.hidden && collapsed.summary === '团队 20 人 · 汇报 CTO · 预算 500 万 · 营收 1.2 亿', collapsed.summary);

  // 6. 导出 JSON
  const draftText = await evaluate(`window.__mExport()`, true);
  const draft = JSON.parse(draftText || '{}');
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const exp = entry && entry.data && entry.data.experience && entry.data.experience[0];
  record('导出 JSON 保存管理幅度四个字段',
    Boolean(exp) && exp.teamSize === '20 人' && exp.reportsTo === 'CTO' && exp.budget === '500 万' && exp.revenue === '1.2 亿',
    JSON.stringify(exp));

  // 7. 英文标签
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(800);
  await evaluate(`window.__mWait()`, true);
  await sleep(400);
  const enText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('英文界面显示 Scope / Team / Reports to / Budget / Revenue',
    enText.indexOf('Scope: Team 20 人 · Reports to CTO · Budget 500 万 · Revenue 1.2 亿') !== -1, enText.slice(0, 120));
  const enForm = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item');
    return {
      label: item.querySelector('.management-toggle').textContent.replace(/\\s+/g, ' ').trim(),
      team: item.querySelector('.management-fields label').textContent.trim()
    };
  })()`, false);
  record('英文界面表单标签同步翻译',
    enForm.label.indexOf('Management scope (optional)') !== -1 && enForm.team === 'Team size', JSON.stringify(enForm));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} management tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
