// E11 键盘快捷键回归：默认组合键、说明面板、设置内修改、冲突/非法/保留键、
// 本地持久化与恢复默认、弹窗与输入法防护、英文、390px、Esc 分层和 Ctrl+Z 兼容。
// 运行：node tests/run-shortcut-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-shortcut-')));
const shotDir = join(projectRoot, 'test-img', '快捷键');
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

async function waitUntil(expression, timeout = 15000) {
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
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await sleep(250);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
}

async function createBlank(name) {
  await evaluate(`(async function () {
    var trigger = document.getElementById('app-shell').classList.contains('hidden')
      ? document.getElementById('welcome-create-btn')
      : document.getElementById('new-manuscript-btn');
    trigger.click();
    await new Promise(function (resolve) { setTimeout(resolve, 220); });
    var name = document.getElementById('manuscript-name-input');
    name.value = ${JSON.stringify(name)};
    name.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);
}

async function dispatchShortcut(key, options = {}) {
  return evaluate(`(function () {
    var event = new KeyboardEvent('keydown', {
      key: ${JSON.stringify(key)},
      ctrlKey: ${Boolean(options.ctrl)},
      altKey: ${Boolean(options.alt)},
      shiftKey: ${Boolean(options.shift)},
      metaKey: false,
      isComposing: ${Boolean(options.composing)},
      bubbles: true,
      cancelable: true
    });
    return document.dispatchEvent(event);
  })()`, false);
}

async function openSettings() {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(220);
}

async function closeSettings() {
  await evaluate(`(function () {
    var modal = document.getElementById('settings-modal');
    var close = modal ? modal.querySelector('.modal-close') : null;
    if (close) close.click();
    return true;
  })()`, false);
  await sleep(200);
}

async function clearToast() {
  await evaluate(`(function () {
    var toast = document.getElementById('toast');
    toast.classList.remove('show');
    toast.textContent = '';
    return true;
  })()`, false);
}

async function toastState() {
  return evaluate(`(function () {
    var toast = document.getElementById('toast');
    return { text: toast.textContent.trim(), visible: toast.classList.contains('show') };
  })()`, false);
}

async function settingsState() {
  return evaluate(`(function () {
    var list = document.getElementById('shortcut-settings-list');
    return Array.from(list.querySelectorAll('.shortcut-row')).map(function (row) {
      return {
        action: row.getAttribute('data-shortcut-action'),
        name: row.querySelector('.shortcut-name').textContent.trim(),
        combo: row.querySelector('.shortcut-combo') ? row.querySelector('.shortcut-combo').textContent.trim() : '',
        recording: row.classList.contains('is-recording'),
        status: row.querySelector('.shortcut-recording') ? row.querySelector('.shortcut-recording').textContent.trim() : '',
        button: row.querySelector('.shortcut-edit').textContent.trim()
      };
    });
  })()`, false);
}

async function clickShortcutEdit(actionId) {
  await evaluate(`(function () {
    var row = document.querySelector('#shortcut-settings-list [data-shortcut-action="${actionId}"]');
    var button = row ? row.querySelector('.shortcut-edit') : null;
    if (button) button.click();
    return true;
  })()`, false);
  await sleep(180);
}

async function helpState() {
  return evaluate(`(function () {
    var modal = document.getElementById('shortcut-modal');
    var rows = Array.from(document.querySelectorAll('#shortcut-help-list .shortcut-help-row')).map(function (row) {
      return {
        name: row.querySelector('.shortcut-help-name').textContent.trim(),
        combo: row.querySelector('.shortcut-combo').textContent.trim(),
        note: row.querySelector('.shortcut-help-note') ? row.querySelector('.shortcut-help-note').textContent.trim() : ''
      };
    });
    return { visible: !modal.classList.contains('hidden'), rows: rows };
  })()`, false);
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

  await createBlank('快捷键测试');

  await openSettings();
  const defaults = await settingsState();
  const headerButton = await evaluate(`Boolean(document.getElementById('shortcut-help-btn'))`, false);
  record('设置面板列出 6 个可配置快捷键，页眉有快捷键入口',
    headerButton && defaults.length === 6 &&
      defaults.map((row) => row.action).join(',') === 'save,import,download,create,template,help' &&
      defaults.map((row) => row.combo).join(',') === 'Ctrl+S,Ctrl+O,Ctrl+P,Alt+N,Alt+T,Ctrl+/' &&
      defaults.every((row) => row.button === '修改' && !row.recording),
    JSON.stringify(defaults));

  await closeSettings();
  await evaluate(`document.getElementById('shortcut-help-btn').click(); true`, false);
  await sleep(220);
  const help = await helpState();
  record('页眉按钮打开快捷键说明，含 6 个动作与固定 Esc',
    help.visible && help.rows.length === 7 &&
      help.rows[0].combo === 'Ctrl+S' && help.rows[6].combo === 'Esc' &&
      help.rows[6].name.indexOf('关闭弹窗') === 0,
    JSON.stringify(help.rows));
  await clearToast();
  await screenshot('01-快捷键说明.png');
  await dispatchShortcut('Escape');
  await sleep(220);
  record('Esc 关闭快捷键说明', !(await helpState()).visible, '');

  await dispatchShortcut('/', { ctrl: true });
  await sleep(220);
  const ctrlSlashHelp = await helpState();
  record('Ctrl+/ 直接打开快捷键说明', ctrlSlashHelp.visible, '');
  await dispatchShortcut('Escape');
  await sleep(220);

  await clearToast();
  await dispatchShortcut('s', { ctrl: true });
  await sleep(400);
  const exportToast = await toastState();
  record('Ctrl+S 触发保存草稿导出', exportToast.visible && exportToast.text.indexOf('已导出 1 份稿件') !== -1, JSON.stringify(exportToast));

  await evaluate(`(function () {
    window.__shortcutFileClicks = 0;
    var input = document.getElementById('draft-file-input');
    input.click = function () { window.__shortcutFileClicks += 1; };
    return true;
  })()`, false);
  await dispatchShortcut('o', { ctrl: true });
  await sleep(300);
  const importClicks = await evaluate(`window.__shortcutFileClicks`, false);
  record('Ctrl+O 打开导入文件选择', importClicks === 1, String(importClicks));

  await dispatchShortcut('p', { ctrl: true });
  await sleep(300);
  const downloadOpen = await evaluate(`!document.getElementById('download-modal').classList.contains('hidden')`, false);
  await dispatchShortcut('Escape');
  await sleep(220);
  const downloadClosed = await evaluate(`document.getElementById('download-modal').classList.contains('hidden')`, false);
  record('Ctrl+P 打开下载 PDF 面板，Esc 关闭', downloadOpen && downloadClosed, JSON.stringify({ downloadOpen, downloadClosed }));

  await dispatchShortcut('n', { alt: true });
  await sleep(260);
  const createOpen = await evaluate(`!document.getElementById('create-modal').classList.contains('hidden')`, false);
  await dispatchShortcut('Escape');
  await sleep(220);
  const createClosed = await evaluate(`document.getElementById('create-modal').classList.contains('hidden')`, false);
  record('Alt+N 打开新建稿件，Esc 关闭', createOpen && createClosed, JSON.stringify({ createOpen, createClosed }));

  await dispatchShortcut('t', { alt: true });
  await sleep(320);
  const templateOpen = await evaluate(`!document.getElementById('template-modal').classList.contains('hidden')`, false);
  await dispatchShortcut('Escape');
  await sleep(260);
  const templateClosed = await evaluate(`document.getElementById('template-modal').classList.contains('hidden')`, false);
  record('Alt+T 打开切换模板，Esc 关闭', templateOpen && templateClosed, JSON.stringify({ templateOpen, templateClosed }));

  await evaluate(`(function () {
    var field = document.getElementById('self-intro');
    field.focus();
    return document.activeElement === field;
  })()`, false);
  await clearToast();
  await dispatchShortcut('s', { ctrl: true });
  await sleep(400);
  const focusedExport = await toastState();
  record('输入框聚焦时 Ctrl+S 仍然生效', focusedExport.visible && focusedExport.text.indexOf('已导出') !== -1, JSON.stringify(focusedExport));
  await evaluate(`document.getElementById('self-intro').blur(); true`, false);

  await clearToast();
  await dispatchShortcut('s', { ctrl: true, composing: true });
  await sleep(320);
  const composingToast = await toastState();
  record('中文输入法组字中不触发快捷键', !composingToast.visible, JSON.stringify(composingToast));

  await evaluate(`document.getElementById('shortcut-help-btn').click(); true`, false);
  await sleep(220);
  await dispatchShortcut('n', { alt: true });
  await sleep(260);
  const guard = await evaluate(`(function () {
    return {
      help: !document.getElementById('shortcut-modal').classList.contains('hidden'),
      create: !document.getElementById('create-modal').classList.contains('hidden')
    };
  })()`, false);
  record('弹窗打开时不叠加执行其他快捷键', guard.help && !guard.create, JSON.stringify(guard));
  await dispatchShortcut('Escape');
  await sleep(220);

  await openSettings();
  await clickShortcutEdit('save');
  const recording = await settingsState();
  record('点「修改」进入录制状态并提示按键', recording[0].recording && recording[0].status.indexOf('按下新的组合键') === 0 && recording[0].button === '取消',
    JSON.stringify(recording[0]));

  await dispatchShortcut('s', { alt: true });
  await sleep(320);
  const modified = await settingsState();
  const storedOverride = await evaluate(`(function () {
    try { return JSON.parse(localStorage.getItem('resumecraft.shortcuts') || '{}'); } catch (error) { return {}; }
  })()`, false);
  record('在设置里把保存草稿改为 Alt+S 并写入本机',
    modified[0].combo === 'Alt+S' && !modified[0].recording && storedOverride.save === 'Alt+S',
    JSON.stringify({ row: modified[0], stored: storedOverride }));

  await clickShortcutEdit('save');
  await clearToast();
  await dispatchShortcut('o', { ctrl: true });
  await sleep(300);
  const conflictToast = await toastState();
  const afterConflict = await settingsState();
  const storedAfterConflict = await evaluate(`(function () {
    try { return JSON.parse(localStorage.getItem('resumecraft.shortcuts') || '{}'); } catch (error) { return {}; }
  })()`, false);
  record('与已有快捷键冲突时拒绝并提示',
    conflictToast.visible && conflictToast.text.indexOf('已被「导入草稿」使用') !== -1 &&
      afterConflict[0].recording && storedAfterConflict.save === 'Alt+S',
    JSON.stringify({ toast: conflictToast, row: afterConflict[0], stored: storedAfterConflict }));
  await dispatchShortcut('Escape');
  await sleep(220);
  const afterCancel = await settingsState();
  record('取消录制后保留原组合键', !afterCancel[0].recording && afterCancel[0].combo === 'Alt+S', JSON.stringify(afterCancel[0]));

  await clickShortcutEdit('save');
  await clearToast();
  await dispatchShortcut('s', { shift: true });
  await sleep(260);
  const invalidToast = await toastState();
  record('缺少 Ctrl/Alt 的组合被拒绝', invalidToast.visible && invalidToast.text.indexOf('至少包含 Ctrl 或 Alt') !== -1, JSON.stringify(invalidToast));
  await dispatchShortcut('Escape');
  await sleep(180);

  await clickShortcutEdit('save');
  await clearToast();
  await dispatchShortcut('n', { ctrl: true });
  await sleep(260);
  const reservedToast = await toastState();
  record('浏览器保留的 Ctrl+N 被拒绝并说明原因',
    reservedToast.visible && reservedToast.text.indexOf('浏览器保留') !== -1,
    JSON.stringify(reservedToast));
  await dispatchShortcut('Escape');
  await sleep(180);

  await clickShortcutEdit('save');
  await clearToast();
  await screenshot('02-设置中修改快捷键.png');
  await dispatchShortcut('Escape');
  await sleep(180);

  await closeSettings();
  await clearToast();
  await dispatchShortcut('s', { ctrl: true });
  await sleep(300);
  const oldComboToast = await toastState();
  await dispatchShortcut('s', { alt: true });
  await sleep(350);
  const newComboToast = await toastState();
  record('修改后旧组合键失效、新组合键生效',
    !oldComboToast.visible && newComboToast.visible && newComboToast.text.indexOf('已导出') !== -1,
    JSON.stringify({ old: oldComboToast, now: newComboToast }));

  await evaluate(`document.getElementById('shortcut-help-btn').click(); true`, false);
  await sleep(220);
  const customHelp = await helpState();
  record('说明面板同步显示新组合键与默认值提示',
    customHelp.rows[0].combo === 'Alt+S' && customHelp.rows[0].note.indexOf('默认 Ctrl+S') !== -1,
    JSON.stringify(customHelp.rows[0]));
  await clearToast();
  await screenshot('03-自定义快捷键说明.png');
  await dispatchShortcut('Escape');
  await sleep(200);

  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(900);
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);
  await createBlank('快捷键持久化');
  await openSettings();
  const persisted = await settingsState();
  record('刷新后自定义快捷键仍保留', persisted[0].combo === 'Alt+S', JSON.stringify(persisted[0]));

  await evaluate(`document.getElementById('shortcut-reset-btn').click(); true`, false);
  await sleep(300);
  const resetState = await settingsState();
  const resetStorage = await evaluate(`localStorage.getItem('resumecraft.shortcuts')`, false);
  record('恢复默认清空覆盖并回到原始组合键',
    resetState.map((row) => row.combo).join(',') === 'Ctrl+S,Ctrl+O,Ctrl+P,Alt+N,Alt+T,Ctrl+/' && resetStorage === null,
    JSON.stringify({ rows: resetState.map((row) => row.combo), storage: resetStorage }));

  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(900);
  const englishRows = await settingsState();
  const englishHead = await evaluate(`(function () {
    var head = document.querySelector('.settings-shortcuts-head strong');
    return {
      title: head.textContent.trim(),
      reset: document.getElementById('shortcut-reset-btn').textContent.trim(),
      desc: document.querySelector('#shortcut-modal .modal-desc').textContent.trim()
    };
  })()`, false);
  record('设置与说明面板支持英文',
    englishRows[0].name === 'Save draft' && englishRows[0].button === 'Change' &&
      englishHead.title === 'Keyboard shortcuts' && englishHead.reset === 'Reset' &&
      englishHead.desc.indexOf('Press Ctrl+/') !== -1,
    JSON.stringify({ rows: englishRows.slice(0, 2), head: englishHead }));
  await clearToast();
  await screenshot('04-英文快捷键设置.png');
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(700);
  await closeSettings();

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  await openSettings();
  const mobileFit = await evaluate(`(function () {
    var panel = document.querySelector('#settings-modal .modal-panel');
    var list = document.getElementById('shortcut-settings-list');
    var rows = Array.from(list.querySelectorAll('.shortcut-row'));
    var widest = rows.reduce(function (max, row) { return Math.max(max, row.scrollWidth - row.clientWidth); }, 0);
    return {
      panelOverflow: panel.scrollWidth - panel.clientWidth,
      listOverflow: list.scrollWidth - list.clientWidth,
      rowOverflow: widest,
      rows: rows.length,
      bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
    };
  })()`, false);
  record('390px 设置面板不横向溢出', mobileFit.panelOverflow <= 1 && mobileFit.listOverflow <= 1 && mobileFit.rowOverflow <= 1 && mobileFit.bodyOverflow <= 1 && mobileFit.rows === 6,
    JSON.stringify(mobileFit));
  await evaluate(`(function () {
    var body = document.querySelector('#settings-modal .modal-body');
    body.scrollTop = body.scrollHeight;
    return true;
  })()`, false);
  await sleep(200);
  await clearToast();
  await screenshot('05-移动端快捷键设置.png');
  await closeSettings();
  await evaluate(`document.getElementById('shortcut-help-btn').click(); true`, false);
  await sleep(220);
  const mobileHelp = await helpState();
  await screenshot('06-移动端快捷键说明.png');
  record('390px 快捷键说明可打开', mobileHelp.visible && mobileHelp.rows.length === 7, '');
  await dispatchShortcut('Escape');
  await sleep(200);
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(400);

  await evaluate(`(function () {
    var field = document.getElementById('self-intro');
    field.value = '撤销前内容';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  await evaluate(`(function () {
    var field = document.getElementById('self-intro');
    field.value = '撤销后内容';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  await dispatchShortcut('z', { ctrl: true });
  await sleep(800);
  const undoValue = await evaluate(`document.getElementById('self-intro').value`, false);
  record('快捷键接入后 Ctrl+Z 撤销仍然可用', undoValue === '撤销前内容', undoValue);

  record('运行期间 0 个 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  const passed = results.filter((item) => item.ok).length;
  console.log(`\n${passed}/${results.length} 通过`);
  socket.close();
  chrome.kill();
  process.exit(passed === results.length ? 0 : 1);
} catch (error) {
  console.error(error);
  try { socket && socket.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
