// E1 端到端回归：页面目标策略（auto / warn / fit）
// 运行：node tests/run-page-plan-tests.mjs
// 覆盖：默认自动分页、目标一页提示、手动压缩成功/失败、手动字号取消压缩、
//       切稿隔离、导出 JSON、旧稿兼容、无效 pagePlan 回落与中英文文案。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-page-plan-tests-')));
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-page-plan-downloads-')));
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

function downloadedZips() {
  try {
    return readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.zip')).sort();
  } catch {
    return [];
  }
}

// 只读 ZIP 中央目录，取出文件名与数据（应用写的是 store 模式，无压缩）
function readZipEntries(file) {
  const buffer = readFileSync(file);
  let endOffset = -1;
  for (let index = buffer.length - 22; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) { endOffset = index; break; }
  }
  if (endOffset < 0) throw new Error('ZIP 缺少中央目录结尾记录');
  const entryCount = buffer.readUInt16LE(endOffset + 10);
  let position = buffer.readUInt32LE(endOffset + 16);
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    if (buffer.readUInt32LE(position) !== 0x02014b50) throw new Error('ZIP 中央目录记录损坏');
    const size = buffer.readUInt32LE(position + 24);
    const nameLength = buffer.readUInt16LE(position + 28);
    const extraLength = buffer.readUInt16LE(position + 30);
    const commentLength = buffer.readUInt16LE(position + 32);
    const localOffset = buffer.readUInt32LE(position + 42);
    const name = buffer.subarray(position + 46, position + 46 + nameLength).toString('utf8');
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    entries.push({ name, data: buffer.subarray(dataStart, dataStart + size) });
    position += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function pageCountOf(data) {
  return (data.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
}

async function waitForDownload(expected, timeout = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const files = downloadedZips();
    if (files.length >= expected) return files;
    await sleep(150);
  }
  return downloadedZips();
}

async function captureScreenshot(name) {
  const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const dir = join(projectRoot, 'test-img', '页面目标');
  mkdirSync(dir, { recursive: true });
  const file = join(dir, name);
  writeFileSync(file, Buffer.from(shot.data, 'base64'));
  console.log(`SCREENSHOT ${file}`);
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
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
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

  await evaluate(`window.__ppRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__ppRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__ppWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__ppRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 12000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__ppWaitFit = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var button = document.querySelector('[data-page-plan="fit"]');
        var state = document.getElementById('page-plan-state');
        if (button && !button.disabled && state && state.textContent.indexOf('正在') === -1) {
          setTimeout(res, 220);
          return;
        }
        if (Date.now() - started > 25000) { res(); return; }
        setTimeout(check, 80);
      })();
    });
  };
  window.__ppState = function () {
    var buttons = Array.from(document.querySelectorAll('#page-plan-options [data-page-plan]'));
    var active = buttons.filter(function (button) { return button.classList.contains('is-active'); })
      .map(function (button) { return button.getAttribute('data-page-plan'); });
    var badge = document.getElementById('preview-page-badge');
    var hint = document.getElementById('page-plan-hint');
    var page = document.querySelector('#preview-canvas .resume-page');
    return {
      mode: active[0] || '',
      active: active,
      labels: buttons.map(function (button) { return button.textContent.trim(); }),
      stateText: document.getElementById('page-plan-state').textContent.trim(),
      hint: hint ? hint.textContent.trim() : '',
      hintOver: Boolean(hint && hint.classList.contains('is-over')),
      hintOk: Boolean(hint && hint.classList.contains('is-ok')),
      badgeText: badge ? badge.textContent.trim() : '',
      badgeOver: Boolean(badge && badge.classList.contains('is-over-target')),
      badgeOn: Boolean(badge && badge.classList.contains('is-on-target')),
      pages: Number((document.getElementById('page-total') || {}).textContent) || 1,
      zoom: page ? (page.style.zoom || '') : ''
    };
  };
  window.__ppSetScale = function (value) {
    var range = document.getElementById('font-scale-range');
    var setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(range, String(value));
    range.dispatchEvent(new Event('input', { bubbles: true }));
    range.dispatchEvent(new Event('change', { bubbles: true }));
    return document.getElementById('font-scale-value').textContent.trim();
  };
  window.__ppExport = function () {
    return new Promise(function (res) {
      if (!window.__ppExportHooked) {
        window.__ppExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__ppDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__ppDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__ppDraft || Date.now() - started > 8000) { res(window.__ppDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__ppSwitchTo = function (name) {
    return new Promise(function (res) {
      var items = Array.from(document.querySelectorAll('.manuscript-item'));
      var item = items.filter(function (el) {
        var label = el.querySelector('.manuscript-name');
        return label && label.textContent.trim() === name;
      })[0];
      if (!item) { res(false); return; }
      window.__ppRenderCount = 0;
      item.click();
      window.__ppWait().then(function () { res(true); });
    });
  };
  window.__ppFind = function (kind) {
    return window.__ppExport().then(function (text) {
      var parsed = JSON.parse(text);
      var items = parsed.manuscripts || [];
      var index = 0;
      function next() {
        if (index >= items.length) return null;
        var item = items[index++];
        if (!item || !item.data) return next();
        return window.ResumeLayout.renderResume({ data: item.data, templateId: item.templateId, lang: 'zh' }).then(function (one) {
          if (one.pages.length <= 1) return next();
          var fittedData = Object.assign({}, item.data);
          fittedData.style = Object.assign({}, item.data.style || {}, { fontScale: 0.85 });
          return window.ResumeLayout.renderResume({ data: fittedData, templateId: item.templateId, lang: 'zh' }).then(function (fitted) {
            if (kind === 'fit' && fitted.pages.length === 1) {
              return { name: item.name, pages: one.pages.length, fitPages: fitted.pages.length };
            }
            if (kind === 'fail' && fitted.pages.length > 1) {
              return { name: item.name, pages: one.pages.length, fitPages: fitted.pages.length };
            }
            return next();
          });
        });
      }
      return next();
    });
  };
  true`, false);

  await evaluate(`document.getElementById('style-settings-btn').click(); true`, false);
  await sleep(150);

  const initial = await evaluate(`({
    state: window.__ppState(),
    oldPlan: window.ResumeLayout.normalizeResumeData({ fullname: '旧稿' }).pagePlan,
    invalidFit: window.ResumeLayout.normalizeResumeData({ pagePlan: { mode: 'fit', fitScale: 0.4 } }).pagePlan,
    invalidMode: window.ResumeLayout.normalizeResumeData({ pagePlan: { mode: 'unknown', fitScale: 0.9 } }).pagePlan
  })`, false);
  record('页面目标默认自动分页，三档按钮完整',
    initial.state.mode === 'auto' &&
    initial.state.labels.join('|') === '自动分页|一页·提示|一页·压缩' &&
    initial.state.stateText === '自动' &&
    initial.state.hint.indexOf('自动分页') !== -1,
    JSON.stringify(initial.state));
  record('旧稿缺 pagePlan 时回落为自动分页',
    initial.oldPlan.mode === 'auto' && initial.oldPlan.fitScale === null,
    JSON.stringify(initial.oldPlan));
  record('无效 pagePlan 安全回落（fit 缺合法字号→warn，未知模式→auto）',
    initial.invalidFit.mode === 'warn' && initial.invalidFit.fitScale === null &&
    initial.invalidMode.mode === 'auto' && initial.invalidMode.fitScale === null,
    JSON.stringify(initial.invalidFit) + ' / ' + JSON.stringify(initial.invalidMode));
  await captureScreenshot('01-自动分页.png');

  await evaluate(`document.querySelector('[data-page-plan="fit"]').click(); true`, false);
  await evaluate(`window.__ppWaitFit()`, true);
  await sleep(250);
  const already = await evaluate(`({ state: window.__ppState(), toast: document.getElementById('toast').textContent.trim() })`, false);
  record('单页稿点「一页·压缩」不记录无意义比例，提示无需压缩',
    already.state.mode === 'warn' && already.state.pages === 1 &&
    already.state.hint.indexOf('当前 1 页') !== -1 &&
    already.toast.indexOf('无需压缩') !== -1,
    JSON.stringify(already));
  await evaluate(`document.querySelector('[data-page-plan="auto"]').click(); true`, false);
  await evaluate(`window.__ppWait()`, true);

  const fitCandidate = await evaluate(`window.__ppFind('fit')`, true);
  record('找到 2 页且 85% 能压到 1 页的测试稿', Boolean(fitCandidate), JSON.stringify(fitCandidate));
  if (!fitCandidate) throw new Error('没有可用于压缩成功的测试稿');

  const switched = await evaluate(`window.__ppSwitchTo(${JSON.stringify(fitCandidate.name)})`, true);
  record('切换到压缩候选稿', switched === true, fitCandidate.name);
  await evaluate(`(function () {
    var popover = document.getElementById('style-popover');
    if (popover && popover.classList.contains('hidden')) document.getElementById('style-settings-btn').click();
    return true;
  })()`, false);
  await sleep(120);

  await evaluate(`document.querySelector('[data-page-plan="warn"]').click(); true`, false);
  await evaluate(`window.__ppWait()`, true);
  const warn = await evaluate(`window.__ppState()`, false);
  record('「一页·提示」只提示不改版：页数保持 2 页、状态为 2 / 1',
    warn.mode === 'warn' && warn.pages === fitCandidate.pages && warn.stateText === `${fitCandidate.pages} / 1 页`,
    JSON.stringify(warn));
  record('超页时提示、页数徽章转为警告色',
    warn.hint.indexOf('超过目标 1 页') !== -1 && warn.hintOver && warn.badgeOver && !warn.badgeOn,
    warn.hint + ' / ' + warn.badgeText);
  await captureScreenshot('02-目标一页提示.png');

  await evaluate(`document.querySelector('[data-page-plan="auto"]').click(); true`, false);
  await evaluate(`window.__ppWait()`, true);
  const auto = await evaluate(`window.__ppState()`, false);
  record('切回自动分页后清除目标状态与警告',
    auto.mode === 'auto' && auto.hint.indexOf('自动分页') !== -1 && !auto.hintOver && !auto.badgeOver && !auto.badgeOn,
    JSON.stringify(auto));

  const scaleReadout = await evaluate(`window.__ppSetScale(150)`, false);
  await evaluate(`window.__ppWait()`, true);
  record('压缩前可把字号调到 150% 制造多页', scaleReadout === '150%', scaleReadout);

  await evaluate(`document.querySelector('[data-page-plan="fit"]').click(); true`, false);
  await evaluate(`window.__ppWaitFit()`, true);
  await evaluate(`window.__ppWait()`, true);
  const fit = await evaluate(`window.__ppState()`, false);
  const fitZoom = parseFloat(fit.zoom || '1');
  record('「一页·压缩」成功后压到 1 页并显示实际压缩比例',
    fit.mode === 'fit' && fit.pages === 1 && fit.hint.indexOf('已压缩到') !== -1 && fit.badgeOn && !fit.badgeOver,
    JSON.stringify(fit));
  record('压缩比例低于手动 150% 且不低于 85%',
    fitZoom < 1.5 && fitZoom >= 0.84,
    String(fitZoom));
  await captureScreenshot('03-压缩到一页.png');

  const exported = JSON.parse(await evaluate(`window.__ppExport()`, true));
  const active = (exported.manuscripts || []).find((item) => item.id === exported.activeId) || {};
  const activePlan = (active.data && active.data.pagePlan) || {};
  const activeStyle = (active.data && active.data.style) || {};
  record('压缩结果写入 pagePlan，且不覆盖手动字号',
    activePlan.mode === 'fit' && activePlan.fitScale < 1.5 && activePlan.fitScale >= 0.85 &&
    Math.abs(Number(activeStyle.fontScale) - 1.5) < 0.001,
    JSON.stringify(activePlan) + ' / fontScale=' + activeStyle.fontScale);

  const pdfBefore = downloadedZips().length;
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`, false);
  await sleep(300);
  const pdfSelected = await evaluate(`document.getElementById('download-selected-count').textContent.trim()`, false);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`, false);
  const pdfFiles = await waitForDownload(pdfBefore + 1);
  const pdfState = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`, false);
  const pdfZip = pdfFiles.length > pdfBefore ? join(downloadDir, pdfFiles[pdfFiles.length - 1]) : '';
  const pdfEntries = pdfZip ? readZipEntries(pdfZip) : [];
  const pdfSeparate = pdfEntries.filter((entry) => entry.name.startsWith('Separate/') || entry.name.startsWith('分开版本/'));
  const pdfMerged = pdfEntries.filter((entry) => entry.name.startsWith('Merged/') || entry.name.startsWith('合并版本/'));
  record('压缩后导出 PDF：默认只选当前稿且导出不失败',
    pdfSelected === '已选 1 份' && pdfState.error === false,
    pdfSelected + ' / ' + (pdfState.text || '(empty)'));
  record('压缩后导出 PDF：分开 1 页 + 合并 1 份，均按 fitScale 只排 1 页',
    pdfSeparate.length === 1 && pdfMerged.length === 1 &&
    pdfSeparate.every((entry) => pageCountOf(entry.data) === 1) &&
    pdfMerged.every((entry) => pageCountOf(entry.data) === 1),
    pdfEntries.map((entry) => `${entry.name} ${pageCountOf(entry.data)}p`).join(' | ') || 'none');
  await evaluate(`document.querySelector('[data-close="download-modal"]').click(); true`, false);
  await sleep(150);

  const otherFitName = '多页 · 周明远 · 专业侧栏模板';
  await evaluate(`window.__ppSwitchTo(${JSON.stringify(otherFitName)})`, true);
  const otherFit = await evaluate(`window.__ppState()`, false);
  record('切到其他稿件不继承页面目标',
    otherFit.mode === 'auto' && otherFit.hint.indexOf('自动分页') !== -1 && !otherFit.badgeOver && !otherFit.badgeOn,
    JSON.stringify(otherFit));
  await evaluate(`window.__ppSwitchTo(${JSON.stringify(fitCandidate.name)})`, true);
  const backFit = await evaluate(`window.__ppState()`, false);
  record('切回原稿保留压缩结果',
    backFit.mode === 'fit' && backFit.pages === 1 && backFit.hint.indexOf('已压缩到') !== -1 && backFit.badgeOn,
    JSON.stringify(backFit));

  await evaluate(`document.getElementById('font-scale-reset').click(); true`, false);
  await sleep(260);
  await evaluate(`window.__ppWait()`, true);
  const afterManualState = await evaluate(`window.__ppState()`, false);
  const manualDraftText = await evaluate(`window.__ppExport()`, true);
  const manualDraft = JSON.parse(manualDraftText);
  const manualActive = (manualDraft.manuscripts || []).find((item) => item.id === manualDraft.activeId) || {};
  const manualPlan = (manualActive.data && manualActive.data.pagePlan) || {};
  record('手动改字号会取消自动压缩并回到提示模式',
    afterManualState.mode === 'warn' && manualPlan.mode === 'warn' && manualPlan.fitScale === null,
    JSON.stringify(afterManualState) + ' / ' + JSON.stringify(manualPlan));

  const failCandidate = await evaluate(`window.__ppFind('fail')`, true);
  record('找到 85% 仍无法压到 1 页的测试稿', Boolean(failCandidate), JSON.stringify(failCandidate));
  if (!failCandidate) throw new Error('没有可用于压缩失败的测试稿');
  await evaluate(`window.__ppSwitchTo(${JSON.stringify(failCandidate.name)})`, true);
  await evaluate(`window.__ppSetScale(150)`, false);
  await evaluate(`window.__ppWait()`, true);
  await evaluate(`document.querySelector('[data-page-plan="fit"]').click(); true`, false);
  await evaluate(`window.__ppWaitFit()`, true);
  await evaluate(`window.__ppWait()`, true);
  const failed = await evaluate(`({ state: window.__ppState(), toast: document.getElementById('toast').textContent.trim(), toastError: document.getElementById('toast').classList.contains('error') })`, false);
  record('压缩失败时回到提示模式、保留原页数并提示最低 85%',
    failed.state.mode === 'warn' && failed.state.pages > 1 && failed.state.hint.indexOf('超过目标 1 页') !== -1 &&
    failed.toast.indexOf('85%') !== -1 && failed.toastError,
    JSON.stringify(failed));

  const en = await evaluate(`(function () {
    var old = window.ResumeI18n.getLang();
    window.ResumeI18n.setLang('en');
    var out = {
      labels: ['pagePlan.auto', 'pagePlan.warn', 'pagePlan.fit'].map(function (key) { return window.ResumeI18n.t(key); }),
      over: window.ResumeI18n.t('pagePlan.over', { n: 2 }),
      fitOk: window.ResumeI18n.t('pagePlan.fitOk', { scale: 88 })
    };
    window.ResumeI18n.setLang(old);
    return out;
  })()`, false);
  record('页面目标中英文词条完整',
    en.labels.join('|') === 'Auto|1 page · hint|1 page · fit' &&
    en.over.indexOf('over the 1-page target') !== -1 &&
    en.fitOk.indexOf('Fitted to 88%') !== -1,
    JSON.stringify(en));

  record('运行期间无 JS 控制台错误', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));
} catch (error) {
  console.error(error);
  record('测试执行未抛异常', false, error.message);
} finally {
  try { socket && socket.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
  const passed = results.filter((item) => item.ok).length;
  console.log(`\n${passed}/${results.length} passed`);
  process.exit(results.length && passed === results.length ? 0 : 1);
}
