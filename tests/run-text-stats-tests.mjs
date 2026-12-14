// E9 端到端回归：字数统计、分板块计数与描述类字段超长提示
// 运行：node tests/run-text-stats-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-text-stats-tests-')));
const shotDir = join(projectRoot, 'test-img', '字数统计');
const port = 25000 + Math.floor(Math.random() * 30000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
mkdirSync(shotDir, { recursive: true });

const now = new Date().toISOString();
const baseData = () => ({
  display: { avatar: true, age: true, politicalStatus: true, sections: { qualifications: true, academic: true, research: true, campus: true, honors: true, selfIntro: true } },
  sectionOrder: [],
  style: { accent: null, fontScale: 1 },
  pagePlan: { mode: 'auto', fitScale: null },
  features: { skillStyle: '', dateStyle: '', experienceLayout: '' },
  fullname: '', age: '', politicalStatus: '', phone: '', email: '', jobIntention: '',
  address: '', website: '', avatar: null, education: [], experience: [], projects: [],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  skills: '', honors: '', certificates: '', selfIntro: ''
});
const longText = 'a'.repeat(221);
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'stats-1',
  manuscripts: [
    {
      id: 'stats-1', name: '字数统计测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), { fullname: 'Test', selfIntro: longText })
    },
    {
      id: 'stats-2', name: '短稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), { fullname: 'B' })
    }
  ]
};
const fixturePath = join(profileDir, 'text-stats-fixture.json');
writeFileSync(fixturePath, JSON.stringify(fixture));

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

async function setValue(selector, value, index = 0) {
  await evaluate(`(function () {
    var el = document.querySelectorAll(${JSON.stringify(selector)})[${index}];
    if (!el) return false;
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(360);
}

async function switchManuscript(name) {
  const ok = await evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('#manuscript-list .manuscript-item')).filter(function (el) {
      return el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (!item) return false;
    item.click();
    return true;
  })()`, false);
  await sleep(750);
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
  await sleep(1000);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const fileInput = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1200);

  const pure = await evaluate(`(function () {
    var stats = window.ResumeTextStats;
    var counted = stats.countResume({
      fullname: 'Test',
      phone: '1234567890',
      education: [{ start: '2020-09', school: 'X', gpa: '3.8' }],
      selfIntro: 'aaaaaaaaaa'
    });
    return { count: stats.count(' a\\nb '), total: counted.total, sum: counted.sections.reduce(function (n, s) { return n + s.count; }, 0) };
  })()`, false);
  record('纯函数按去空白字符计数并跳过日期/联系方式',
    pure.count === 2 && pure.total === 15 && pure.sum === 15, JSON.stringify(pure));

  const initial = await evaluate(`({
    button: Boolean(document.getElementById('text-stats-btn')),
    count: document.getElementById('text-stats-count').textContent.trim(),
    warn: document.getElementById('text-stats-warn').textContent.trim(),
    warnHidden: document.getElementById('text-stats-warn').classList.contains('hidden'),
    warningCount: document.querySelectorAll('#form-panel .length-warning').length,
    warningText: document.querySelector('#form-panel .length-warning') ? document.querySelector('#form-panel .length-warning').textContent.trim() : '',
    hasWarningClass: document.getElementById('text-stats-btn').classList.contains('has-warning'),
    title: document.getElementById('text-stats-btn').title
  })`, false);
  record('导入后显示总字数并标出超长字段',
    initial.button && initial.count === '225 字' && initial.warn === '1' && !initial.warnHidden &&
    initial.warningCount === 1 && initial.warningText.indexOf('221 字') !== -1 &&
    initial.warningText.indexOf('220 字') !== -1 && initial.hasWarningClass && initial.title.indexOf('1 处偏长') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('text-stats-btn').click(); true`, false);
  await sleep(220);
  const popover = await evaluate(`({
    hidden: document.getElementById('text-stats-popover').classList.contains('hidden'),
    expanded: document.getElementById('text-stats-btn').getAttribute('aria-expanded'),
    total: document.querySelector('#text-stats-popover .text-stats-total strong').textContent.trim(),
    sections: Array.from(document.querySelectorAll('#text-stats-popover .text-stats-row')).map(function (row) {
      return row.querySelector('span').textContent.trim() + ':' + row.querySelector('strong').textContent.trim();
    }),
    warnings: Array.from(document.querySelectorAll('#text-stats-popover [data-stats-warning]')).map(function (row) { return row.textContent.trim(); })
  })`, false);
  record('统计浮层显示总字数、五个板块和偏长条目',
    !popover.hidden && popover.expanded === 'true' && popover.total === '225' &&
    JSON.stringify(popover.sections) === JSON.stringify(['基本信息:4', '教育与经历:0', '项目与校园:0', '科研与学术:0', '技能与自评:221']) &&
    popover.warnings.length === 1 && popover.warnings[0].indexOf('自我评价') !== -1,
    JSON.stringify(popover));
  await screenshot('01-字数统计.png');

  await evaluate(`document.querySelector('#text-stats-popover [data-stats-warning]').click(); true`, false);
  await sleep(220);
  const jumped = await evaluate(`({
    closed: document.getElementById('text-stats-popover').classList.contains('hidden'),
    focused: document.activeElement && document.activeElement.id,
    flash: Boolean(document.querySelector('#form-panel .form-locate-flash'))
  })`, false);
  record('点偏长条目可关闭浮层并定位到对应输入框',
    jumped.closed && jumped.focused === 'self-intro' && jumped.flash, JSON.stringify(jumped));

  await setValue('#self-intro', 'b'.repeat(100));
  const shortened = await evaluate(`({
    count: document.getElementById('text-stats-count').textContent.trim(),
    warnHidden: document.getElementById('text-stats-warn').classList.contains('hidden'),
    warnings: document.querySelectorAll('#form-panel .length-warning').length,
    hasWarningClass: document.getElementById('text-stats-btn').classList.contains('has-warning')
  })`, false);
  record('缩短文本后总字数更新且超长提示清除',
    shortened.count === '104 字' && shortened.warnHidden && shortened.warnings === 0 && !shortened.hasWarningClass,
    JSON.stringify(shortened));

  await evaluate(`document.getElementById('text-stats-btn').click(); true`, false);
  await sleep(160);
  await screenshot('02-字数统计无预警.png');

  await evaluate(`document.getElementById('add-experience').click(); true`, false);
  await sleep(300);
  await setValue('.experience-company', 'Acme');
  await setValue('.experience-description', 'c'.repeat(301));
  const added = await evaluate(`({
    count: document.getElementById('text-stats-count').textContent.trim(),
    warn: document.getElementById('text-stats-warn').textContent.trim(),
    warningText: Array.from(document.querySelectorAll('.experience-item .length-warning')).map(function (el) { return el.textContent.trim(); }),
    title: document.getElementById('text-stats-btn').title
  })`, false);
  record('新增经历后统计描述字数并提示超过建议长度',
    added.count === '409 字' && added.warn === '1' &&
    added.warningText.length === 1 && added.warningText[0].indexOf('301 字') !== -1 &&
    added.warningText[0].indexOf('300 字') !== -1 && added.title.indexOf('1 处偏长') !== -1,
    JSON.stringify(added));

  await evaluate(`(function () {
    var popover = document.getElementById('text-stats-popover');
    if (popover.classList.contains('hidden')) document.getElementById('text-stats-btn').click();
    return true;
  })()`, false);
  await sleep(180);
  const addedPopover = await evaluate(`({
    total: document.querySelector('#text-stats-popover .text-stats-total strong').textContent.trim(),
    warning: document.querySelector('#text-stats-popover [data-stats-warning]') ? document.querySelector('#text-stats-popover [data-stats-warning]').textContent.trim() : ''
  })`, false);
  record('经验条目的公司名进入浮层偏长条目上下文',
    addedPopover.total === '409' && addedPopover.warning.indexOf('Acme') !== -1 && addedPopover.warning.indexOf('工作描述') !== -1,
    JSON.stringify(addedPopover));
  await evaluate(`(function () {
    document.getElementById('text-stats-btn').click();
    var field = document.querySelector('.experience-description');
    if (field) field.scrollIntoView({ block: 'center' });
    return true;
  })()`, false);
  await sleep(420);
  await screenshot('03-描述超长预警.png');

  const switched = await switchManuscript('短稿');
  const afterSwitch = await evaluate(`({
    count: document.getElementById('text-stats-count').textContent.trim(),
    warnHidden: document.getElementById('text-stats-warn').classList.contains('hidden'),
    warnings: document.querySelectorAll('#form-panel .length-warning').length,
    popoverHidden: document.getElementById('text-stats-popover').classList.contains('hidden')
  })`, false);
  record('切换稿件后字数与提示按新稿件重新计算',
    switched && afterSwitch.count === '1 字' && afterSwitch.warnHidden && afterSwitch.warnings === 0,
    JSON.stringify(afterSwitch));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(250);
  await evaluate(`document.getElementById('text-stats-btn').click(); true`, false);
  await sleep(200);
  const english = await evaluate(`({
    count: document.getElementById('text-stats-count').textContent.trim(),
    title: document.getElementById('text-stats-btn').title,
    heading: document.querySelector('#text-stats-popover .text-stats-pop-head strong').textContent.trim(),
    sections: Array.from(document.querySelectorAll('#text-stats-popover .text-stats-row span')).map(function (el) { return el.textContent.trim(); }),
    note: document.querySelector('#text-stats-popover .text-stats-note').textContent.trim(),
    empty: document.querySelector('#text-stats-popover .text-stats-empty').textContent.trim()
  })`, false);
  record('英文界面同步字数、板块与空态文案',
    english.count === '1 char' && english.title.indexOf('Text stats') === 0 &&
    english.heading === 'Text stats' &&
    JSON.stringify(english.sections) === JSON.stringify(['Basics', 'Education & experience', 'Projects & campus', 'Research & academic', 'Skills & summary']) &&
    english.note.indexOf('excludes dates') !== -1 && english.empty.indexOf('No fields') !== -1,
    JSON.stringify(english));
  await screenshot('04-英文统计.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(450);
  const mobile = await evaluate(`(function () {
    var button = document.getElementById('text-stats-btn');
    var popover = document.getElementById('text-stats-popover');
    var b = button.getBoundingClientRect();
    var p = popover.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      buttonRight: Math.round(b.right),
      popoverLeft: Math.round(p.left),
      popoverRight: Math.round(p.right),
      hidden: popover.classList.contains('hidden')
    };
  })()`, false);
  record('窄屏顶部统计按钮与浮层不溢出',
    mobile.scrollWidth <= 390 && mobile.buttonRight <= 390 &&
    !mobile.hidden && mobile.popoverLeft >= 0 && mobile.popoverRight <= 390,
    JSON.stringify(mobile));
  await screenshot('05-移动端统计.png');

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} text stats tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
