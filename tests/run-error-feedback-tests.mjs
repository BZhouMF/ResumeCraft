// F4 渲染/导出失败反馈回归：预览失败可读原因、保留上次预览、复制诊断、重试；
// PDF 部分失败仍打包、失败项汇总与只重试失败项、全部失败、英文与 390px。
// 运行：node tests/run-error-feedback-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-error-feedback-')));
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-error-pdf-')));
const shotDir = join(projectRoot, 'test-img', '错误反馈');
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
    await sleep(80);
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
    var nameInput = document.getElementById('manuscript-name-input');
    nameInput.value = ${JSON.stringify(name)};
    nameInput.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);
}

async function setFullname(name) {
  await evaluate(`(function () {
    var field = document.getElementById('fullname');
    field.value = ${JSON.stringify(name)};
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(650);
}

async function installFailure(names, message) {
  await evaluate(`(function () {
    if (!window.__origRenderResume) window.__origRenderResume = window.ResumeLayout.renderResume;
    window.__failNames = ${JSON.stringify(names)};
    window.__failMessage = ${JSON.stringify(message || '模拟排版失败：测试注入')};
    window.ResumeLayout.renderResume = function (options) {
      var name = options && options.data ? String(options.data.fullname || '') : '';
      if (window.__failNames.indexOf(name) !== -1) {
        return Promise.reject(new Error(window.__failMessage));
      }
      return window.__origRenderResume.call(this, options);
    };
    return true;
  })()`, false);
}

async function clearFailure() {
  await evaluate(`(function () {
    if (window.__origRenderResume) window.ResumeLayout.renderResume = window.__origRenderResume;
    window.__failNames = [];
    return true;
  })()`, false);
}

async function openDownload() {
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`, false);
  await sleep(300);
  await evaluate(`document.getElementById('download-select-all').click(); true`, false);
  await sleep(220);
}

async function clickExport() {
  await evaluate(`document.getElementById('download-zip-btn').click(); true`, false);
}

async function previewState() {
  return evaluate(`(function () {
    var box = document.getElementById('preview-error');
    return {
      visible: !box.classList.contains('hidden'),
      title: document.getElementById('preview-error-title').textContent.trim(),
      message: document.getElementById('preview-error-message').textContent.trim(),
      hint: document.getElementById('preview-error-hint').textContent.trim(),
      retry: document.getElementById('preview-error-retry').textContent.trim(),
      badge: document.getElementById('preview-page-badge').textContent.trim(),
      pages: document.querySelectorAll('#preview-canvas .resume-page').length
    };
  })()`, false);
}

async function downloadState() {
  return evaluate(`(function () {
    var result = document.getElementById('download-result');
    var retry = document.getElementById('download-retry-btn');
    return {
      modalVisible: !document.getElementById('download-modal').classList.contains('hidden'),
      progress: document.getElementById('download-progress').textContent.trim(),
      progressError: document.getElementById('download-progress').classList.contains('is-error'),
      resultVisible: !result.classList.contains('hidden'),
      partial: result.classList.contains('is-partial'),
      title: document.getElementById('download-result-title').textContent.trim(),
      summary: document.getElementById('download-result-summary').textContent.trim(),
      items: Array.from(document.querySelectorAll('#download-result-list li')).map(function (li) { return li.textContent.trim(); }),
      retryVisible: retry ? !retry.classList.contains('hidden') : false,
      selected: document.getElementById('download-selected-count').textContent.trim()
    };
  })()`, false);
}

async function toastText() {
  return evaluate(`(function () {
    var toast = document.getElementById('toast');
    return { text: toast.textContent.trim(), visible: toast.classList.contains('show') };
  })()`, false);
}

async function clearToast() {
  await evaluate(`(function () {
    var toast = document.getElementById('toast');
    toast.classList.remove('show');
    toast.textContent = '';
    return true;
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
  try {
    await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
  } catch {}
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(900);
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`(function () {
    window.__zipBlobCount = 0;
    var original = URL.createObjectURL.bind(URL);
    URL.createObjectURL = function (blob) {
      if (blob && blob.type === 'application/zip') window.__zipBlobCount += 1;
      return original(blob);
    };
    return true;
  })()`, false);

  await createBlank('错误反馈甲');
  await setFullname('错误反馈甲');
  await createBlank('错误反馈乙');
  await setFullname('错误反馈乙');
  await waitUntil(`document.querySelectorAll('#preview-canvas .resume-page').length > 0`, 20000);

  await installFailure(['错误反馈乙-改'], '模拟预览失败：测试注入');
  await setFullname('错误反馈乙-改');
  await waitUntil(`!document.getElementById('preview-error').classList.contains('hidden')`, 10000);
  const previewFailed = await previewState();
  record('预览失败显示原因、保留上次成功预览并提供重试',
    previewFailed.visible &&
      previewFailed.title === '排版失败' &&
      previewFailed.message.indexOf('模拟预览失败') !== -1 &&
      previewFailed.hint.indexOf('上一次成功预览已保留') !== -1 &&
      previewFailed.pages === 1 &&
      previewFailed.badge === '排版失败' &&
      previewFailed.retry === '重试',
    JSON.stringify(previewFailed));

  const copied = await evaluate(`(function () {
    var text = Array.from(document.querySelectorAll('#preview-error-message')).map(function (el) { return el.textContent; }).join('');
    return { hasDiagnosticsButton: Boolean(document.getElementById('preview-error-copy')), text: text };
  })()`, false);
  record('预览错误提供复制诊断信息入口', copied.hasDiagnosticsButton && copied.text.length > 0, JSON.stringify(copied));
  await clearToast();
  await evaluate(`document.getElementById('preview-error-copy').click(); true`, false);
  await sleep(280);
  const copyToast = await toastText();
  record('复制诊断信息后给出成功或失败提示',
    copyToast.visible && (copyToast.text.indexOf('已复制') !== -1 || copyToast.text.indexOf('复制失败') !== -1),
    copyToast.text);
  await clearToast();
  await screenshot('01-预览失败与重试.png');

  await clearFailure();
  await evaluate(`document.getElementById('preview-error-retry').click(); true`, false);
  await waitUntil(`document.getElementById('preview-error').classList.contains('hidden')`, 20000);
  const previewRetried = await previewState();
  record('预览重试后错误消失并恢复页面',
    !previewRetried.visible && previewRetried.pages === 1 && previewRetried.badge !== '排版失败',
    JSON.stringify(previewRetried));

  await installFailure(['错误反馈甲'], '模拟 PDF 失败：测试注入');
  const zipsBefore = await evaluate(`window.__zipBlobCount`, false);
  await openDownload();
  const selection = await downloadState();
  record('批量导出前默认全选两份稿件', selection.selected === '已选 2 份', selection.selected);
  await clickExport();
  await waitUntil(`!document.getElementById('download-result').classList.contains('hidden')`, 60000);
  const partial = await downloadState();
  record('PDF 部分失败仍打包并汇总成功/失败项',
    partial.resultVisible &&
      partial.partial &&
      partial.title === '部分稿件导出失败' &&
      partial.summary === '成功 1 份 · 失败 1 份' &&
      partial.items.length === 1 &&
      partial.items[0].indexOf('错误反馈甲') !== -1 &&
      partial.items[0].indexOf('模拟 PDF 失败') !== -1 &&
      partial.retryVisible &&
      partial.progressError,
    JSON.stringify(partial));
  record('部分成功时仍生成 ZIP', await evaluate(`window.__zipBlobCount`, false) > zipsBefore, `${zipsBefore} → ${await evaluate(`window.__zipBlobCount`, false)}`);
  const zipsAfterPartial = await evaluate(`window.__zipBlobCount`, false);
  await clearToast();
  await screenshot('02-PDF部分失败汇总.png');

  await clearFailure();
  await evaluate(`document.getElementById('download-retry-btn').click(); true`, false);
  await sleep(160);
  const retrySelection = await downloadState();
  record('重试失败项只选中失败的 1 份稿件', retrySelection.selected === '已选 1 份', retrySelection.selected);
  await waitUntil(`document.getElementById('download-modal').classList.contains('hidden')`, 30000);
  const retryToast = await toastText();
  record('重试失败项成功后生成 ZIP 并关闭面板',
    retryToast.visible && retryToast.text.indexOf('已打包下载') !== -1 && await evaluate(`window.__zipBlobCount`, false) > zipsAfterPartial,
    retryToast.text);

  await installFailure(['错误反馈甲', '错误反馈乙-改'], '模拟全部失败：测试注入');
  await openDownload();
  await clickExport();
  await waitUntil(`!document.getElementById('download-result').classList.contains('hidden')`, 30000);
  const allFailed = await downloadState();
  record('全部失败时显示失败汇总而非误报成功',
    allFailed.resultVisible &&
      !allFailed.partial &&
      allFailed.title === '全部稿件导出失败' &&
      allFailed.summary === '成功 0 份 · 失败 2 份' &&
      allFailed.items.length === 2 &&
      allFailed.retryVisible &&
      allFailed.progress === 'PDF 生成失败，请重试',
    JSON.stringify(allFailed));
  await clearToast();
  await screenshot('03-PDF全部失败.png');

  await evaluate(`document.querySelector('#download-modal .modal-close').click(); true`, false);
  await sleep(250);
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(250);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(700);
  await evaluate(`document.querySelector('#settings-modal .modal-close').click(); true`, false);
  await sleep(250);
  await openDownload();
  await clickExport();
  await waitUntil(`!document.getElementById('download-result').classList.contains('hidden')`, 30000);
  const english = await downloadState();
  const englishRetry = await evaluate(`document.getElementById('download-retry-btn').textContent.trim()`, false);
  record('英文界面翻译失败汇总与重试按钮',
    english.title === 'All manuscripts failed to export' &&
      english.summary === '0 succeeded · 2 failed' &&
      englishRetry === 'Retry failed',
    JSON.stringify({ title: english.title, summary: english.summary, retry: englishRetry }));
  await clearToast();
  await screenshot('04-英文失败汇总.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(400);
  const mobile = await evaluate(`(function () {
    var modal = document.getElementById('download-modal');
    var panel = modal.querySelector('.modal-panel');
    return {
      bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      panelOverflow: panel.scrollWidth - panel.clientWidth,
      resultVisible: !document.getElementById('download-result').classList.contains('hidden')
    };
  })()`, false);
  record('390px 失败汇总不横向溢出', mobile.bodyOverflow <= 1 && mobile.panelOverflow <= 1 && mobile.resultVisible, JSON.stringify(mobile));
  await clearToast();
  await screenshot('05-移动端失败汇总.png');
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(400);

  await evaluate(`document.querySelector('#download-modal .modal-close').click(); true`, false);
  await sleep(250);
  await installFailure(['错误反馈乙-EN'], 'Layout failed: injected test error');
  await setFullname('错误反馈乙-EN');
  await waitUntil(`!document.getElementById('preview-error').classList.contains('hidden')`, 10000);
  const englishPreview = await previewState();
  record('英文界面预览失败文案已翻译',
    englishPreview.title === 'Layout failed' &&
      englishPreview.message.indexOf('Reason: Layout failed: injected test error') === 0 &&
      englishPreview.retry === 'Retry',
    JSON.stringify(englishPreview));
  await clearToast();
  await screenshot('06-英文预览失败.png');
  await clearFailure();

  const expectedConsole = consoleErrors.filter((line) => line.indexOf('模拟') === -1 && line.indexOf('Layout failed: injected') === -1 && line.indexOf('injected test') === -1);
  record('运行期间无测试注入以外的 JS 异常', expectedConsole.length === 0, expectedConsole.slice(0, 3).join(' | '));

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
