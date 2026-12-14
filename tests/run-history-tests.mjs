// E7 端到端回归：编辑器撤销/重做、条目增删、排序、键盘快捷键与不串稿
// 运行：node tests/run-history-tests.mjs
// 覆盖：初始禁用、输入合并、按钮撤销/重做、删除条目恢复、排序恢复、
//       Ctrl+Z / Ctrl+Shift+Z、切换稿件历史隔离、无 JS 异常。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-history-tests-')));
const shotDir = join(projectRoot, 'test-img', '撤销重做');
const port = 20000 + Math.floor(Math.random() * 40000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
mkdirSync(shotDir, { recursive: true });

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

async function screenshot(name) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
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
  await sleep(900);
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`(async function () {
    document.getElementById('welcome-create-btn').click();
    await new Promise(function (resolve) { setTimeout(resolve, 220); });
    var name = document.getElementById('manuscript-name-input');
    name.value = '撤销重做测试';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.create-card').click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);

  const initial = await evaluate(`({
    undo: document.getElementById('undo-btn').disabled,
    redo: document.getElementById('redo-btn').disabled
  })`, false);
  record('新稿件初始撤销/重做都禁用', initial.undo && initial.redo, JSON.stringify(initial));

  await evaluate(`(function () {
    var input = document.getElementById('fullname');
    input.value = '甲';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(750);
  const afterType = await evaluate(`({
    undo: document.getElementById('undo-btn').disabled,
    redo: document.getElementById('redo-btn').disabled,
    preview: document.getElementById('preview-canvas').textContent.indexOf('甲') !== -1
  })`, false);
  record('输入后撤销可用、重做仍禁用且预览已更新',
    !afterType.undo && afterType.redo && afterType.preview, JSON.stringify(afterType));

  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const afterUndo = await evaluate(`({
    value: document.getElementById('fullname').value,
    previewHas: document.getElementById('preview-canvas').textContent.indexOf('甲') !== -1,
    undo: document.getElementById('undo-btn').disabled,
    redo: document.getElementById('redo-btn').disabled,
    toast: document.getElementById('toast').textContent
  })`, false);
  record('按钮撤销输入并允许重做',
    afterUndo.value === '' && !afterUndo.previewHas && afterUndo.undo && !afterUndo.redo && afterUndo.toast === '已撤销',
    JSON.stringify(afterUndo));

  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(800);
  const afterRedo = await evaluate(`({
    value: document.getElementById('fullname').value,
    previewHas: document.getElementById('preview-canvas').textContent.indexOf('甲') !== -1,
    toast: document.getElementById('toast').textContent
  })`, false);
  record('按钮重做恢复输入和预览',
    afterRedo.value === '甲' && afterRedo.previewHas && afterRedo.toast === '已重做', JSON.stringify(afterRedo));

  await evaluate(`(function () {
    document.getElementById('add-education').click();
    var item = document.querySelector('#education-container .education-item');
    item.querySelector('.education-school').value = 'A大学';
    item.querySelector('.education-major').value = 'A专业';
    item.querySelectorAll('input').forEach(function(input) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(750);
  const afterAdd = await evaluate(`({
    count: document.querySelectorAll('#education-container .education-item').length,
    undo: document.getElementById('undo-btn').disabled
  })`, false);
  record('添加教育条目后撤销可用', afterAdd.count === 1 && !afterAdd.undo, JSON.stringify(afterAdd));

  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const afterAddUndo = await evaluate(`document.querySelectorAll('#education-container .education-item').length`, false);
  record('撤销添加会移除整条教育经历', afterAddUndo === 0, String(afterAddUndo));

  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(800);
  const afterAddRedo = await evaluate(`(function () {
    var item = document.querySelector('#education-container .education-item');
    return {
      count: document.querySelectorAll('#education-container .education-item').length,
      school: item ? item.querySelector('.education-school').value : '',
      major: item ? item.querySelector('.education-major').value : ''
    };
  })()`, false);
  record('重做恢复条目字段',
    afterAddRedo.count === 1 && afterAddRedo.school === 'A大学' && afterAddRedo.major === 'A专业',
    JSON.stringify(afterAddRedo));

  await evaluate(`(function () {
    window.confirm = function () { return true; };
    document.querySelector('#education-container .remove-item').click();
    return true;
  })()`, false);
  await sleep(800);
  const afterDelete = await evaluate(`({
    count: document.querySelectorAll('#education-container .education-item').length,
    undo: document.getElementById('undo-btn').disabled
  })`, false);
  record('删除教育条目后撤销可用', afterDelete.count === 0 && !afterDelete.undo, JSON.stringify(afterDelete));

  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const afterDeleteUndo = await evaluate(`(function () {
    var item = document.querySelector('#education-container .education-item');
    return {
      count: document.querySelectorAll('#education-container .education-item').length,
      school: item ? item.querySelector('.education-school').value : ''
    };
  })()`, false);
  record('撤销删除恢复整条教育经历',
    afterDeleteUndo.count === 1 && afterDeleteUndo.school === 'A大学', JSON.stringify(afterDeleteUndo));

  await evaluate(`(function () {
    document.getElementById('add-education').click();
    var items = document.querySelectorAll('#education-container .education-item');
    var item = items[items.length - 1];
    item.querySelector('.education-school').value = 'B大学';
    item.querySelector('.education-school').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  // 先让“添加 B”独立形成一条历史，再移动，才能验证排序本身的撤销。
  await sleep(800);
  await evaluate(`(function () {
    document.querySelectorAll('#education-container .entry-move-down')[0].click();
    return true;
  })()`, false);
  await sleep(800);
  const beforeOrderUndo = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const afterOrderUndo = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  record('撤销排序恢复条目顺序',
    beforeOrderUndo === 'B大学,A大学' && afterOrderUndo === 'A大学,B大学',
    JSON.stringify({ before: beforeOrderUndo, after: afterOrderUndo }));

  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true, cancelable: true })); true`, false);
  await sleep(800);
  const afterKeyboardUndo = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true })); true`, false);
  await sleep(800);
  const afterKeyboardRedo = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  record('Ctrl+Z 和 Ctrl+Shift+Z 可撤销/重做',
    afterKeyboardUndo === 'A大学' && afterKeyboardRedo === 'A大学,B大学',
    JSON.stringify({ undo: afterKeyboardUndo, redo: afterKeyboardRedo }));

  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const keyboardFinal = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  await screenshot('01-撤销后条目.png');
  record('连续撤销回到上一条历史状态', keyboardFinal === 'A大学', keyboardFinal);

  await evaluate(`document.getElementById('add-skill').click(); true`, false);
  await evaluate(`(function () {
    var input = document.querySelector('#skills-container .skill-input');
    input.value = 'JavaScript';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  const skillAdded = await evaluate(`document.querySelectorAll('#skills-container .skill-item').length`, false);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const skillUndone = await evaluate(`document.querySelectorAll('#skills-container .skill-item').length`, false);
  record('技能 chip 的添加也可撤销',
    skillAdded === 1 && skillUndone === 0, JSON.stringify({ added: skillAdded, undone: skillUndone }));

  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(800);
  await screenshot('02-重做后表单.png');
  const skillRedone = await evaluate(`(function () {
    var input = document.querySelector('#skills-container .skill-input');
    return {
      count: document.querySelectorAll('#skills-container .skill-item').length,
      value: input ? input.value : ''
    };
  })()`, false);
  record('重做恢复技能 chip 内容',
    skillRedone.count === 1 && skillRedone.value === 'JavaScript', JSON.stringify(skillRedone));

  await evaluate(`(function () {
    var box = document.getElementById('display-section-honors');
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  const displayHidden = await evaluate(`document.getElementById('display-section-honors').checked`, false);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const displayRestored = await evaluate(`document.getElementById('display-section-honors').checked`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(800);
  const displayRedone = await evaluate(`document.getElementById('display-section-honors').checked`, false);
  record('投递显示开关支持撤销/重做',
    displayHidden === false && displayRestored === true && displayRedone === false,
    JSON.stringify({ hidden: displayHidden, undo: displayRestored, redo: displayRedone }));

  await evaluate(`(function () {
    document.getElementById('new-manuscript-btn').click();
    return true;
  })()`, false);
  await sleep(300);
  await evaluate(`(function () {
    var name = document.getElementById('manuscript-name-input');
    name.value = '历史隔离测试';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelectorAll('.create-card')[1].click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, false);
  await sleep(1000);
  const secondInitial = await evaluate(`({
    name: document.getElementById('editor-manuscript-name').textContent,
    undo: document.getElementById('undo-btn').disabled,
    redo: document.getElementById('redo-btn').disabled
  })`, false);
  record('新稿件不继承上一份稿件的撤销历史',
    secondInitial.name === '历史隔离测试' && secondInitial.undo && secondInitial.redo,
    JSON.stringify(secondInitial));

  await evaluate(`(function () {
    document.querySelector('#manuscript-list .manuscript-item').click();
    return true;
  })()`, false);
  await sleep(1000);
  const backToFirst = await evaluate(`({
    name: document.getElementById('editor-manuscript-name').textContent,
    undo: document.getElementById('undo-btn').disabled,
    redo: document.getElementById('redo-btn').disabled
  })`, false);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(800);
  const firstHistoryRestored = await evaluate(`document.getElementById('display-section-honors').checked`, false);
  record('切回原稿保留自己的撤销历史且不串稿',
    backToFirst.name === '撤销重做测试' && !backToFirst.undo && backToFirst.redo && firstHistoryRestored === true,
    JSON.stringify({ back: backToFirst, honors: firstHistoryRestored }));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const passed = results.filter((item) => item.ok).length;
  console.log(`\n${passed}/${results.length} history tests`);
  process.exitCode = passed === results.length ? 0 : 1;
} catch (error) {
  console.error('TEST ERROR', error.stack || error.message);
  process.exitCode = 1;
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
}
