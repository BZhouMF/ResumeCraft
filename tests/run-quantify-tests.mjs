// E5 端到端回归：量化成果提示、字数浮层量化总览与定位
// 运行：node tests/run-quantify-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-quantify-tests-')));
const shotDir = join(projectRoot, 'test-img', '量化提示');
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
  fullname: '量化测试', age: '', politicalStatus: '', phone: '', email: '', jobIntention: '',
  address: '', website: '', avatar: null, education: [], experience: [], projects: [],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  skills: '', honors: '', certificates: '', selfIntro: ''
});
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'quant-1',
  manuscripts: [
    {
      id: 'quant-1', name: '量化提示测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), {
        experience: [
          { company: 'Acme', position: '后端工程师', start: '2023-01', end: '2024-01', description: '负责后端接口开发与性能优化，维护核心服务。' }
        ],
        projects: [
          { name: '数据平台', role: '负责人', start: '2023-01', end: '2023-06', description: '服务 10 万用户，接口延迟降低 40%。' }
        ],
        campus: [
          { name: '学生会', role: '部长', start: '2022-09', end: '2023-06', description: '组织活动。' }
        ],
        research: [
          { name: '课题', role: '负责人', start: '2023-01', end: '2023-06', description: '完成 3 项课题，发表 2 篇论文。' }
        ]
      })
    }
  ]
};
const fixturePath = join(profileDir, 'quantify-fixture.json');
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

async function openStats() {
  const hidden = await evaluate(`document.getElementById('text-stats-popover').classList.contains('hidden')`);
  if (hidden) await evaluate(`document.getElementById('text-stats-btn').click(); true`, false);
  await sleep(220);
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

  const pure = await evaluate(`(function () {
    var q = window.ResumeQuantify;
    return {
      metrics: q.findMetrics('服务 10 万用户，延迟降低 40%'),
      versionOnly: q.findMetrics('Vue 3 + TypeScript'),
      yearOnly: q.findMetrics('2024 年完成开发'),
      chinese: q.findMetrics('三人小组，交付 3 个项目'),
      plus: q.hasQuantified('累计 200+ 人次')
    };
  })()`, false);
  record('纯函数识别比例、规模、中文数量并忽略年份与工具版本',
    pure.metrics.length >= 2 && pure.versionOnly.length === 0 && pure.yearOnly.length === 0 &&
    pure.chinese.length >= 2 && pure.plus === true, JSON.stringify(pure));

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const fileInput = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1200);

  const initial = await evaluate(`({
    hints: document.querySelectorAll('#form-panel .quantify-hint').length,
    experienceHint: Boolean(document.querySelector('.experience-description + .quantify-hint')),
    projectHint: Boolean(document.querySelector('.project-description + .quantify-hint')),
    hintText: document.querySelector('#form-panel .quantify-hint') ? document.querySelector('#form-panel .quantify-hint').textContent.trim() : '',
    title: document.getElementById('text-stats-btn').title
  })`, false);
  record('导入后只在没有数字的描述下显示量化提示',
    initial.hints === 1 && initial.experienceHint && !initial.projectHint &&
    initial.hintText.indexOf('量化提示') !== -1 && initial.title.indexOf('1 条待量化') !== -1,
    JSON.stringify(initial));
  await evaluate(`(function () {
    var field = document.querySelector('.experience-description');
    if (field) field.scrollIntoView({ block: 'center' });
    return true;
  })()`, false);
  await sleep(1500);
  await screenshot('01-量化提示.png');

  await openStats();
  const overview = await evaluate(`({
    head: document.querySelector('#text-stats-popover .text-stats-quantify-head').textContent.trim(),
    note: document.querySelector('#text-stats-popover .text-stats-quantify-note').textContent.trim(),
    items: Array.from(document.querySelectorAll('#text-stats-popover .text-stats-quantify-item')).map(function (el) { return el.textContent.trim(); })
  })`, false);
  record('字数浮层显示量化总览和待补充条目',
    overview.head.indexOf('成果量化') !== -1 && overview.head.indexOf('2 / 3') !== -1 &&
    overview.note.indexOf('仅提示') !== -1 && overview.items.length === 1 &&
    overview.items[0].indexOf('Acme') !== -1 && overview.items[0].indexOf('待补充量化') !== -1,
    JSON.stringify(overview));
  await screenshot('02-量化总览.png');

  await evaluate(`document.querySelector('#text-stats-popover [data-stats-quantify]').click(); true`, false);
  await sleep(260);
  const jumped = await evaluate(`({
    closed: document.getElementById('text-stats-popover').classList.contains('hidden'),
    focused: document.activeElement ? document.activeElement.className : '',
    flash: Boolean(document.querySelector('#form-panel .form-locate-flash'))
  })`, false);
  record('点待补充条目可关闭浮层并定位到描述字段',
    jumped.closed && jumped.focused.indexOf('experience-description') !== -1 && jumped.flash,
    JSON.stringify(jumped));

  await setValue('.experience-description', '负责后端接口开发与性能优化，维护核心服务；接口延迟降低 40%，服务 10 万用户。');
  const supplemented = await evaluate(`({
    hints: document.querySelectorAll('#form-panel .quantify-hint').length,
    title: document.getElementById('text-stats-btn').title
  })`, false);
  record('补充数字后对应提示消失且标题不再显示待量化',
    supplemented.hints === 0 && supplemented.title.indexOf('待量化') === -1,
    JSON.stringify(supplemented));
  await openStats();
  const all = await evaluate(`({
    head: document.querySelector('#text-stats-popover .text-stats-quantify-head').textContent.trim(),
    all: document.querySelector('#text-stats-popover .text-stats-quantify-empty') ? document.querySelector('#text-stats-popover .text-stats-quantify-empty').textContent.trim() : ''
  })`, false);
  record('全部描述含数字时显示正向结论',
    all.head.indexOf('3 / 3') !== -1 && all.all.indexOf('所有描述') !== -1,
    JSON.stringify(all));
  await screenshot('03-全部量化.png');

  await evaluate(`document.getElementById('add-experience').click(); true`, false);
  await sleep(300);
  const expIndex = await evaluate(`document.querySelectorAll('.experience-company').length - 1`, false);
  await setValue('.experience-company', 'Beta', expIndex);
  await setValue('.experience-description', '负责数据平台建设与日常维护工作', expIndex);
  const added = await evaluate(`({
    hints: document.querySelectorAll('#form-panel .quantify-hint').length,
    lastHint: Boolean(document.querySelectorAll('.experience-description')[${expIndex}] && document.querySelectorAll('.experience-description')[${expIndex}].nextElementSibling && document.querySelectorAll('.experience-description')[${expIndex}].nextElementSibling.classList.contains('quantify-hint')),
    title: document.getElementById('text-stats-btn').title
  })`, false);
  record('新增经历缺少数字时重新出现量化提示',
    added.hints === 1 && added.lastHint && added.title.indexOf('1 条待量化') !== -1,
    JSON.stringify(added));

  await setValue('.experience-description', 'c'.repeat(301), expIndex);
  const overlong = await evaluate(`(function () {
    var fields = document.querySelectorAll('.experience-description');
    var field = fields[fields.length - 1];
    var next = field ? field.nextElementSibling : null;
    return {
      hint: Boolean(next && next.classList.contains('quantify-hint')),
      warning: Boolean(next && next.classList.contains('length-warning')),
      title: document.getElementById('text-stats-btn').title
    };
  })()`, false);
  record('描述超建议长度时只保留超长警告，不叠加量化提示',
    !overlong.hint && overlong.warning && overlong.title.indexOf('1 条待量化') !== -1,
    JSON.stringify(overlong));
  await setValue('.experience-description', '负责数据平台建设与日常维护工作', expIndex);

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
  await openStats();
  const english = await evaluate(`({
    hint: document.querySelector('#form-panel .quantify-hint') ? document.querySelector('#form-panel .quantify-hint').textContent.trim() : '',
    head: document.querySelector('#text-stats-popover .text-stats-quantify-head').textContent.trim(),
    item: document.querySelector('#text-stats-popover .text-stats-quantify-item') ? document.querySelector('#text-stats-popover .text-stats-quantify-item').textContent.trim() : ''
  })`, false);
  record('英文界面同步量化提示、总览与待补充文案',
    english.hint.indexOf('Quantify it') !== -1 && english.head.indexOf('Quantified results') !== -1 &&
    english.head.indexOf('3/4') !== -1 && english.item.indexOf('Needs numbers') !== -1,
    JSON.stringify(english));
  await screenshot('04-英文量化提示.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(450);
  const mobile = await evaluate(`(function () {
    var hint = document.querySelector('#form-panel .quantify-hint');
    var popover = document.getElementById('text-stats-popover');
    var h = hint ? hint.getBoundingClientRect() : null;
    var p = popover.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      hintRight: h ? Math.round(h.right) : 0,
      popoverLeft: Math.round(p.left),
      popoverRight: Math.round(p.right)
    };
  })()`, false);
  record('窄屏量化提示与浮层不溢出',
    mobile.scrollWidth <= 390 && mobile.hintRight <= 390 && mobile.popoverLeft >= 0 && mobile.popoverRight <= 390,
    JSON.stringify(mobile));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} quantify tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
