// 特殊提示稿验收：验证 28 份模板稿 + 3 份特殊提示稿能触发全部非阻断提示
// 运行：node tests/run-special-warning-tests.mjs
// 覆盖：日期倒置、9 类重复条目、工作经历重叠、七类超长文本、页面目标超页、
//       本地头像导入提示、旧日期写法兼容与 0 个 JS 异常。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const shotDir = join(projectRoot, 'test-img', '特殊提示');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-special-warning-tests-')));
const port = 28000 + Math.floor(Math.random() * 30000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到特殊提示夹具：${fixturePath}`);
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

async function switchTo(name) {
  const ok = await evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('#manuscript-list .manuscript-item')).filter(function (el) {
      return el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (!item) return false;
    item.click();
    return true;
  })()`, false);
  await sleep(1200);
  return ok;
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
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const fileInput = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(350);

  const imported = await evaluate(`({
    total: document.querySelectorAll('#manuscript-list .manuscript-item').length,
    names: Array.from(document.querySelectorAll('#manuscript-list .manuscript-name')).map(function (el) { return el.textContent.trim(); }),
    toast: document.getElementById('toast').textContent.trim()
  })`, false);
  record('导入整包后包含 28 份模板稿和 3 份特殊提示稿',
    imported.total === 31 &&
    imported.names.indexOf('特殊提示 · 日期重复与重叠') !== -1 &&
    imported.names.indexOf('特殊提示 · 七类超长预警') !== -1 &&
    imported.names.indexOf('特殊提示 · 日期格式与本地头像') !== -1,
    JSON.stringify(imported));
  record('本地头像稿件触发导入提示',
    imported.toast.indexOf('31') !== -1 && imported.toast.indexOf('1 份头像') !== -1,
    imported.toast);
  await waitUntil(`document.querySelectorAll('#preview-canvas .resume-page').length > 0`, 20000);
  await screenshot('00-导入本地头像提示.png');
  await evaluate(`document.getElementById('toast').classList.remove('show'); true`, false);
  await sleep(180);

  // 1. 日期、重复与重叠
  await switchTo('特殊提示 · 日期重复与重叠');
  const validation = await evaluate(`(function () {
    var entryWarnings = Array.from(document.querySelectorAll('#form-panel .entry-warning:not(.hidden)'));
    var dateWarnings = Array.from(document.querySelectorAll('#form-panel .date-warning:not(.hidden)'));
    var cards = Array.from(document.querySelectorAll('#form-panel .entry-card')).filter(function (card) {
      return card.querySelector('.entry-warning:not(.hidden), .date-warning:not(.hidden)');
    });
    return {
      summary: document.getElementById('form-validation-text').textContent.trim(),
      summaryVisible: !document.getElementById('form-validation-summary').classList.contains('hidden'),
      duplicateCount: entryWarnings.length,
      dateCount: dateWarnings.length,
      kinds: cards.map(function (card) { return card.getAttribute('data-entry-kind'); }),
      duplicateTexts: entryWarnings.map(function (el) { return el.textContent.trim(); }).slice(0, 3),
      dateTexts: dateWarnings.map(function (el) { return el.textContent.trim(); }).slice(0, 3)
    };
  })()`, false);
  record('日期稿触发 16 处提示并覆盖重复、倒置与重叠',
    validation.summaryVisible && validation.summary === '有 16 处日期或重复条目待确认' &&
    validation.duplicateCount === 9 && validation.dateCount === 7,
    JSON.stringify(validation));
  const kindSet = Array.from(new Set(validation.kinds)).sort();
  record('提示覆盖 9 类条目，重复与日期提示同时出现',
    JSON.stringify(kindSet) === JSON.stringify(['campus', 'copyrights', 'education', 'experience', 'papers', 'patents', 'projects', 'qualifications', 'research']) &&
    validation.duplicateTexts.every((text) => text.indexOf('内容重复') !== -1) &&
    validation.dateTexts.some((text) => text.indexOf('结束时间早于开始时间') !== -1) &&
    validation.dateTexts.some((text) => text.indexOf('时间重叠') !== -1),
    JSON.stringify({ kinds: kindSet, duplicateTexts: validation.duplicateTexts, dateTexts: validation.dateTexts }));
  await evaluate(`document.getElementById('form-validation-summary').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(220);
  await screenshot('01-日期校验总览.png');

  await evaluate(`document.getElementById('form-validation-jump').click(); true`, false);
  await sleep(520);
  const jumped = await evaluate(`({
    scrollTop: document.getElementById('form-scroll').scrollTop,
    visibleWarnings: document.querySelectorAll('#form-panel .form-warning:not(.hidden)').length
  })`, false);
  record('顶部「查看」能定位到表单中的警告',
    jumped.scrollTop > 0 && jumped.visibleWarnings > 0, JSON.stringify(jumped));
  await screenshot('02-日期重复与倒置提示.png');

  // 2. 七类超长与页面目标
  await switchTo('特殊提示 · 七类超长预警');
  const lengthState = await evaluate(`({
    count: document.getElementById('text-stats-count').textContent.trim(),
    warn: document.getElementById('text-stats-warn').textContent.trim(),
    warnHidden: document.getElementById('text-stats-warn').classList.contains('hidden'),
    title: document.getElementById('text-stats-btn').title,
    warningCount: document.querySelectorAll('#form-panel .length-warning').length,
    warningTexts: Array.from(document.querySelectorAll('#form-panel .length-warning')).map(function (el) { return el.textContent.trim(); }),
    badge: document.getElementById('preview-page-badge').textContent.trim(),
    badgeOver: document.getElementById('preview-page-badge').classList.contains('is-over-target'),
    pageHint: document.getElementById('page-plan-hint').textContent.trim(),
    pageHintOver: document.getElementById('page-plan-hint').classList.contains('is-over')
  })`, false);
  record('七类超长字段全部出现就地提示',
    lengthState.warn === '7' && !lengthState.warnHidden && lengthState.warningCount === 7 &&
    lengthState.title.indexOf('7 处偏长') !== -1 &&
    lengthState.warningTexts.every((text) => text.indexOf('建议不超过') !== -1),
    JSON.stringify(lengthState));
  record('页面目标一页提示同时触发',
    lengthState.badgeOver && lengthState.badge.indexOf('/ 1 页') !== -1 &&
    lengthState.pageHintOver && lengthState.pageHint.indexOf('超过目标 1 页') !== -1,
    JSON.stringify(lengthState));

  await evaluate(`document.getElementById('style-settings-btn').click(); true`, false);
  await sleep(260);
  await screenshot('03-页面目标超页.png');
  await evaluate(`document.getElementById('style-popover-close').click(); true`, false);
  await sleep(180);

  await evaluate(`document.getElementById('text-stats-btn').click(); true`, false);
  await sleep(260);
  const statsPopover = await evaluate(`({
    hidden: document.getElementById('text-stats-popover').classList.contains('hidden'),
    rows: Array.from(document.querySelectorAll('#text-stats-popover [data-stats-warning]')).map(function (row) { return row.textContent.trim(); }),
    sections: Array.from(document.querySelectorAll('#text-stats-popover .text-stats-row')).map(function (row) { return row.textContent.trim(); })
  })`, false);
  record('字数浮层列出七条偏长条目和五板块明细',
    !statsPopover.hidden && statsPopover.rows.length === 7 && statsPopover.sections.length === 5,
    JSON.stringify(statsPopover));
  await screenshot('04-七类超长预警.png');

  await evaluate(`document.querySelector('#text-stats-popover [data-stats-warning]').click(); true`, false);
  await sleep(650);
  const focused = await evaluate(`({
    closed: document.getElementById('text-stats-popover').classList.contains('hidden'),
    id: document.activeElement && document.activeElement.id ? document.activeElement.id : '',
    flash: Boolean(document.querySelector('#form-panel .form-locate-flash'))
  })`, false);
  record('偏长条目可定位回输入框',
    focused.closed && focused.id === 'self-intro' && focused.flash, JSON.stringify(focused));
  await evaluate(`document.getElementById('self-intro').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(220);
  await screenshot('05-超长字段就地提示.png');

  // 3. 旧日期格式与本地头像
  await switchTo('特殊提示 · 日期格式与本地头像');
  const formatState = await evaluate(`(function () {
    var values = {};
    [
      ['.education-start', 'educationStart'], ['.education-end', 'educationEnd'],
      ['.experience-start', 'experienceStart'], ['.experience-end', 'experienceEnd'],
      ['.project-start', 'projectStart'], ['.campus-start', 'campusStart'],
      ['.research-start', 'researchStart'], ['.qualification-valid-from', 'qualificationFrom']
    ].forEach(function (pair) {
      var el = document.querySelector(pair[0]);
      values[pair[1]] = el ? el.value : '';
    });
    var avatar = document.getElementById('avatar-preview');
    return {
      values: values,
      avatar: avatar ? avatar.getAttribute('src') : '',
      validationVisible: !document.getElementById('form-validation-summary').classList.contains('hidden'),
      statsWarnHidden: document.getElementById('text-stats-warn').classList.contains('hidden')
    };
  })()`, false);
  record('旧日期写法在表单中原样保留',
    formatState.values.educationStart === '2018.09' &&
    formatState.values.educationEnd === '2022年6月' &&
    formatState.values.experienceStart === '2022/07' &&
    formatState.values.experienceEnd === '2024-08' &&
    formatState.values.projectStart === '2023年3月' &&
    formatState.values.campusStart === '2020' &&
    formatState.values.researchStart === '2025.01.15' &&
    formatState.values.qualificationFrom === '2021-06',
    JSON.stringify(formatState));
  record('日期格式稿不产生校验或超长误报',
    !formatState.validationVisible && formatState.statsWarnHidden, JSON.stringify(formatState));
  record('本地头像路径仍能用于预览',
    formatState.avatar.indexOf('id-photo-man.png') !== -1, formatState.avatar);
  await evaluate(`document.getElementById('form-validation-summary').scrollIntoView({ block: 'start' }); true`, false);
  await sleep(220);
  await screenshot('06-日期格式与本地头像.png');

  record('整轮运行无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} special warning tests`);
  process.exitCode = failed.length ? 1 : 0;
} catch (error) {
  console.error('FAILED:', error.message);
  console.log(consoleErrors.join('\n'));
  process.exitCode = 1;
} finally {
  if (socket) socket.close();
  await sleep(150);
  spawn('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
}
