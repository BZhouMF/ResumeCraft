// 分层字体回归：五层角色、字号迁移、撤销/重做、恢复默认、自动保存、英文与 390px。
// 运行：node tests/run-font-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-fonts-')));
const shotDir = join(projectRoot, 'test-img', '字体');
const port = 20000 + Math.floor(Math.random() * 40000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到模板测试稿：${fixturePath}`);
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
  await sleep(260);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
}

async function click(id) {
  await evaluate(`(function () {
    var el = document.getElementById(${JSON.stringify(id)});
    if (!el) throw new Error('缺少元素：${id}');
    try { el.focus(); } catch (error) { /* ignore */ }
    el.click();
    return true;
  })()`, false);
  await sleep(220);
}

async function setRole(role, preset) {
  await evaluate(`(function () {
    var select = document.getElementById('font-role-${role}');
    if (!select) throw new Error('缺少字体角色：${role}');
    select.value = ${JSON.stringify(preset)};
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return select.value;
  })()`, false);
  await sleep(520);
}

async function switchManuscript(name) {
  const switched = await evaluate(`(function () {
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var target = items.find(function (item) {
      var label = item.querySelector('.manuscript-name');
      return label && label.textContent.trim() === ${JSON.stringify(name)};
    });
    if (!target) return false;
    target.click();
    return true;
  })()`, false);
  if (!switched) throw new Error(`找不到稿件：${name}`);
  await waitUntil(`document.getElementById('editor-manuscript-name').textContent.trim() === ${JSON.stringify(name)}`, 6000);
  await sleep(700);
}

async function roleState() {
  return evaluate(`(function () {
    var page = document.querySelector('.resume-page');
    var name = page && page.querySelector('[data-resume-type="profile"] h2');
    var heading = page && page.querySelector('[data-resume-type="section"]');
    var entry = page && page.querySelector('[data-rs-font="entry"]');
    var subtitle = page && page.querySelector('[data-rs-font="subtitle"]');
    var body = page && page.querySelector('[data-resume-type="paragraph"]');
    var icon = page && page.querySelector('.fa');
    function family(el) { return el ? getComputedStyle(el).fontFamily : ''; }
    function selectValue(role) {
      var el = document.getElementById('font-role-' + role);
      return el ? el.value : null;
    }
    return {
      page: Boolean(page),
      classes: page ? Array.from(page.classList).filter(function (name) { return name.indexOf('rs-font-') === 0; }) : [],
      values: {
        name: selectValue('name'),
        heading: selectValue('heading'),
        entry: selectValue('entry'),
        subtitle: selectValue('subtitle'),
        body: selectValue('body')
      },
      fonts: {
        name: family(name),
        heading: family(heading),
        entry: family(entry),
        subtitle: family(subtitle),
        body: family(body),
        icon: family(icon)
      },
      resetDisabled: Boolean(document.getElementById('font-reset') && document.getElementById('font-reset').disabled)
    };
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
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`localStorage.setItem('resumecraft.autosave', '1'); localStorage.removeItem('resumecraft.workspace.v2'); location.reload()`);
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  await click('welcome-import-btn');
  const fileInput = await send('Runtime.evaluate', { expression: `document.getElementById('draft-file-input')`, returnByValue: false });
  if (!fileInput.result.objectId) throw new Error('导入输入框不存在');
  await send('DOM.setFileInputFiles', { files: [fixturePath], objectId: fileInput.result.objectId });
  await waitUntil(`document.getElementById('import-summary-title') && document.getElementById('import-summary-title').textContent.includes('31')`, 5000);
  await click('import-confirm-btn');
  await waitUntil(`document.querySelectorAll('.manuscript-item').length === 31 && document.getElementById('page-total').textContent !== '0'`, 20000);
  await evaluate(`(function () {
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var target = items.find(function (item) {
      var name = item.querySelector('.manuscript-name');
      return name && name.textContent.trim() === '单页 · 周明远 · 奶油暖棕';
    });
    if (target) target.click();
    return Boolean(target);
  })()`, false);
  await waitUntil(`document.getElementById('editor-manuscript-name').textContent.trim() === '单页 · 周明远 · 奶油暖棕'`, 6000);
  await sleep(700);

  const controls = await evaluate(`(function () {
    var fontBtn = document.getElementById('font-settings-btn');
    var styleBtn = document.getElementById('style-settings-btn');
    return {
      fontButton: Boolean(fontBtn),
      adjacent: fontBtn && styleBtn && fontBtn.parentElement === styleBtn.parentElement,
      roleCount: document.querySelectorAll('.font-role-select').length,
      styleHasScale: Boolean(document.querySelector('#style-popover #font-scale-range')),
      fontHasScale: Boolean(document.querySelector('#font-popover #font-scale-range')),
      styleButtonText: styleBtn ? String(styleBtn.innerText || '').trim() : '',
      fontButtonText: fontBtn ? String(fontBtn.innerText || '').trim() : ''
    };
  })()`, false);
  record('右上角有独立字体按钮，字号已迁入字体面板',
    controls.fontButton && controls.adjacent && controls.roleCount === 5 &&
      !controls.styleHasScale && controls.fontHasScale &&
      controls.fontButtonText.indexOf('字体') !== -1,
    JSON.stringify(controls));

  await click('font-settings-btn');
  const opened = await evaluate(`(function () {
    var popover = document.getElementById('font-popover');
    var box = popover.getBoundingClientRect();
    return {
      visible: !popover.classList.contains('hidden'),
      expanded: document.getElementById('font-settings-btn').getAttribute('aria-expanded'),
      styleHidden: document.getElementById('style-popover').classList.contains('hidden'),
      width: box.width,
      viewport: document.documentElement.clientWidth,
      rightOverflow: box.right - document.documentElement.clientWidth
    };
  })()`, false);
  record('字体面板打开且与样式面板互斥',
    opened.visible && opened.expanded === 'true' && opened.styleHidden &&
      opened.rightOverflow <= 1 && opened.width <= opened.viewport,
    JSON.stringify(opened));
  await screenshot('01-字体面板默认.png');

  const defaults = await roleState();
  record('默认五层全部跟随模板且无字体类',
    Object.values(defaults.values).every((value) => value === '') &&
      defaults.classes.length === 0 && defaults.resetDisabled,
    JSON.stringify({ values: defaults.values, classes: defaults.classes }));

  await setRole('name', 'mono');
  await setRole('heading', 'kai');
  await setRole('entry', 'song');
  await setRole('subtitle', 'serif');
  await setRole('body', 'hei');
  const mixed = await roleState();
  const has = (family, token) => family.toLowerCase().indexOf(token.toLowerCase()) !== -1;
  record('五层分别生效且互不串层',
    mixed.classes.length === 5 &&
      mixed.classes.indexOf('rs-font-name') !== -1 &&
      mixed.classes.indexOf('rs-font-heading') !== -1 &&
      mixed.classes.indexOf('rs-font-entry') !== -1 &&
      mixed.classes.indexOf('rs-font-subtitle') !== -1 &&
      mixed.classes.indexOf('rs-font-body') !== -1 &&
      has(mixed.fonts.name, 'Consolas') &&
      has(mixed.fonts.heading, 'KaiTi') &&
      has(mixed.fonts.entry, 'Songti') &&
      has(mixed.fonts.subtitle, 'Georgia') &&
      has(mixed.fonts.body, 'Microsoft YaHei') &&
      !has(mixed.fonts.entry, 'KaiTi') &&
      !has(mixed.fonts.body, 'Consolas') &&
      mixed.fonts.icon !== '' &&
      !has(mixed.fonts.icon, 'Microsoft YaHei'),
    JSON.stringify(mixed));
  record('字体修改后恢复默认按钮可用',
    mixed.resetDisabled === false,
    String(mixed.resetDisabled));
  await sleep(650);
  await click('font-popover-close');
  await screenshot('02-五层字体混排.png');
  await click('font-settings-btn');

  const savedFonts = await evaluate(`(function () {
    try {
      var raw = localStorage.getItem('resumecraft.workspace.v2');
      var payload = raw ? JSON.parse(raw) : null;
      var active = payload && payload.manuscripts && payload.manuscripts.find(function (item) { return item.id === payload.activeId; });
      return active && active.data && active.data.style ? active.data.style.fonts : null;
    } catch (error) { return null; }
  })()`, false);
  record('分层字体进入自动保存快照',
    savedFonts && savedFonts.name === 'mono' && savedFonts.heading === 'kai' &&
      savedFonts.entry === 'song' && savedFonts.subtitle === 'serif' && savedFonts.body === 'hei',
    JSON.stringify(savedFonts));

  // 撤销只能回退字体，不影响其它字段
  await setRole('subtitle', 'sans');
  await sleep(900);
  const undoEnabled = await evaluate(`!document.getElementById('undo-btn').disabled`, false);
  await click('undo-btn');
  await sleep(900);
  const undoState = await roleState();
  record('撤销按钮能回退字体设置',
    undoEnabled && undoState.values.subtitle === 'serif' && undoState.classes.indexOf('rs-font-subtitle') !== -1,
    JSON.stringify({ undoEnabled, subtitle: undoState.values.subtitle }));
  await click('redo-btn');
  await sleep(900);
  const redoState = await roleState();
  record('重做按钮能恢复字体设置',
    redoState.values.subtitle === 'sans',
    redoState.values.subtitle);
  await click('font-settings-btn');
  await screenshot('03-字体撤销重做.png');

  await click('font-reset');
  await sleep(700);
  const resetState = await roleState();
  record('恢复默认清空五层并移除字体类',
    Object.values(resetState.values).every((value) => value === '') &&
      resetState.classes.length === 0 && resetState.resetDisabled,
    JSON.stringify({ values: resetState.values, classes: resetState.classes }));
  await screenshot('04-恢复默认.png');

  await evaluate(`document.getElementById('font-scale-range').value = '120'; document.getElementById('font-scale-range').dispatchEvent(new Event('input', { bubbles: true })); document.getElementById('font-scale-range').dispatchEvent(new Event('change', { bubbles: true })); true`, false);
  await sleep(800);
  const scaleState = await evaluate(`(function () {
    return {
      label: document.getElementById('font-scale-value').textContent,
      resetDisabled: document.getElementById('font-scale-reset').disabled,
      pageScale: document.querySelector('.resume-page').style.zoom
    };
  })()`, false);
  record('字号滑杆位于字体面板且立即生效',
    scaleState.label === '120%' && !scaleState.resetDisabled && scaleState.pageScale !== '',
    JSON.stringify(scaleState));
  await click('font-scale-reset');
  await sleep(600);
  const scaleReset = await evaluate(`document.getElementById('font-scale-value').textContent`, false);
  record('字号可恢复 100%', scaleReset === '100%', scaleReset);

  // 语言切换后下拉选项与角色说明都翻译，已选字体不丢
  // 字体按稿件保存：切到另一份稿件不应串用，切回来仍保留
  await setRole('heading', 'kai');
  await switchManuscript('单页 · 周明远 · 专业侧栏模板');
  await click('font-settings-btn');
  const otherManuscript = await roleState();
  record('字体设置按稿件隔离，不串到另一份稿件',
    otherManuscript.values.heading === '' &&
      otherManuscript.classes.indexOf('rs-font-heading') === -1,
    JSON.stringify(otherManuscript.values));
  await click('font-popover-close');
  await switchManuscript('单页 · 周明远 · 奶油暖棕');
  await click('font-settings-btn');
  const backToTarget = await roleState();
  record('切回原稿件后字体设置仍保留',
    backToTarget.values.heading === 'kai' &&
      backToTarget.classes.indexOf('rs-font-heading') !== -1,
    JSON.stringify(backToTarget.values));
  await click('font-popover-close');

  await click('settings-btn');
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await waitUntil(`document.documentElement.lang === 'en'`, 4000);
  await sleep(700);
  await evaluate(`document.querySelector('#settings-modal .modal-close').click(); true`, false);
  await sleep(250);
  await click('font-settings-btn');
  const english = await evaluate(`(function () {
    var select = document.getElementById('font-role-name');
    var labels = Array.from(document.querySelectorAll('.font-role-copy .style-label')).map(function (el) { return String(el.innerText || '').trim(); });
    var options = Array.from(select.options).map(function (option) { return option.textContent.trim(); });
    return {
      labels: labels,
      options: options.slice(0, 3),
      headingValue: document.getElementById('font-role-heading').value,
      resetText: document.getElementById('font-reset').textContent.trim(),
      popoverWidth: document.getElementById('font-popover').getBoundingClientRect().width
    };
  })()`, false);
  record('英文界面字体面板词条与下拉选项同步翻译',
    english.labels.join('|').indexOf('Name title') !== -1 &&
      english.options.join('|').indexOf('Template default') !== -1 &&
      english.options.join('|').indexOf('Modern sans') !== -1 &&
      english.resetText === 'Reset fonts' &&
      english.headingValue === 'kai',
    JSON.stringify(english));
  await screenshot('05-英文字体面板.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobileOpen = await evaluate(`(function () {
    var pane = document.querySelector('.preview-pane');
    if (!pane.classList.contains('is-mobile-open')) {
      var trigger = document.getElementById('mobile-preview-btn');
      if (trigger) trigger.click();
    }
    return pane.classList.contains('is-mobile-open');
  })()`, false);
  if (!mobileOpen) {
    await evaluate(`document.querySelector('.preview-pane').classList.add('is-mobile-open'); true`, false);
  }
  await sleep(600);
  await evaluate(`(function () {
    var popover = document.getElementById('font-popover');
    if (popover.classList.contains('hidden')) document.getElementById('font-settings-btn').click();
    return !popover.classList.contains('hidden');
  })()`, false);
  await sleep(300);
  const mobile = await evaluate(`(function () {
    var popover = document.getElementById('font-popover');
    var box = popover.getBoundingClientRect();
    var head = document.querySelector('.preview-head');
    return {
      visible: !popover.classList.contains('hidden'),
      bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      popoverOverflow: popover.scrollWidth - popover.clientWidth,
      headOverflow: head.scrollWidth - head.clientWidth,
      right: box.right,
      viewport: document.documentElement.clientWidth,
      roleRows: document.querySelectorAll('.font-role-row').length,
      scaleVisible: Boolean(document.getElementById('font-scale-range').getClientRects().length)
    };
  })()`, false);
  record('390px 字体面板不横向溢出',
    mobile.visible && mobile.bodyOverflow <= 1 && mobile.popoverOverflow <= 1 &&
      mobile.headOverflow <= 1 && mobile.right <= mobile.viewport + 1 &&
      mobile.roleRows === 5 && mobile.scaleVisible,
    JSON.stringify(mobile));
  await screenshot('06-移动端字体面板.png');
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(350);

  await click('settings-btn');
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await waitUntil(`document.documentElement.lang === 'zh-CN'`, 4000);
  await evaluate(`document.querySelector('#settings-modal .modal-close').click(); true`, false);
  await sleep(400);

  const persisted = await evaluate(`(function () {
    try {
      var payload = JSON.parse(localStorage.getItem('resumecraft.workspace.v2'));
      var active = payload.manuscripts.find(function (item) { return item.id === payload.activeId; });
      return { heading: active.data.style.fonts.heading, activeId: payload.activeId };
    } catch (error) { return { error: String(error) }; }
  })()`, false);
  record('字体设置写入当前稿件的自动保存快照',
    persisted.heading === 'kai', JSON.stringify(persisted));

  record('运行期间无 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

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
