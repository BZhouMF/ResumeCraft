// E2 端到端回归：表单写作引导入口、示例/句式/建议长度、动态条目与中英文/窄屏
// 运行：node tests/run-writing-guide-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-writing-guide-tests-')));
const shotDir = join(projectRoot, 'test-img', '写作引导');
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
  fullname: '写作引导测试', age: '', politicalStatus: '', phone: '', email: '', jobIntention: '后端开发',
  address: '', website: '', avatar: null, education: [], experience: [], projects: [],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  skills: '', honors: '', certificates: '', selfIntro: '3 年后端开发经验，关注服务稳定性与性能优化。'
});
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'guide-1',
  manuscripts: [
    {
      id: 'guide-1', name: '写作引导测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), {
        experience: [
          { company: 'Acme', position: '后端工程师', start: '2022-03', end: '2024-06', description: '负责订单服务开发与性能优化。' }
        ],
        projects: [
          { name: '数据平台', role: '负责人', start: '2023-01', end: '2023-08', description: '负责报表链路和缓存改造。' }
        ],
        campus: [
          { name: '学生会', role: '技术部长', start: '2020-09', end: '2021-06', description: '组织迎新活动。' }
        ],
        research: [
          { name: '传感器校准', role: '负责人', start: '2023-09', end: '2024-01', description: '完成低成本传感器实验。' }
        ]
      })
    }
  ]
};
const fixturePath = join(profileDir, 'writing-guide-fixture.json');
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

async function openGuide(key, index = 0) {
  await evaluate(`(function () {
    var triggers = document.querySelectorAll('[data-writing-guide-trigger="${key}"]');
    if (!triggers[${index}]) return false;
    triggers[${index}].click();
    return true;
  })()`, false);
  await sleep(180);
}

async function closeGuide() {
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`, false);
  await sleep(120);
}

async function guideState() {
  return evaluate(`(function () {
    var popover = document.getElementById('writing-guide-popover');
    return {
      visible: !popover.classList.contains('hidden'),
      title: document.getElementById('writing-guide-title').textContent.trim(),
      example: document.getElementById('writing-guide-example').textContent.trim(),
      patterns: Array.from(document.querySelectorAll('#writing-guide-patterns li')).map(function (el) { return el.textContent.trim(); }),
      length: document.getElementById('writing-guide-length').textContent.trim(),
      limit: document.getElementById('writing-guide-limit').textContent.trim(),
      note: document.getElementById('writing-guide-note').textContent.trim(),
      expanded: Array.from(document.querySelectorAll('[data-writing-guide-trigger]')).filter(function (el) { return el.getAttribute('aria-expanded') === 'true'; }).length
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
  await sleep(1000);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  const pure = await evaluate(`(function () {
    var g = window.ResumeWritingGuide;
    var experience = g.guideFor('experience');
    return {
      keys: g.keys(),
      experience: experience,
      missing: g.guideFor('nope')
    };
  })()`, false);
  record('引导模块覆盖五类字段并给出建议区间',
    pure.keys.length === 5 && pure.experience && pure.experience.min === 80 &&
    pure.experience.max === 180 && pure.experience.limit === 300 && pure.missing === null,
    JSON.stringify(pure));

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const fileInput = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1000);

  const initial = await evaluate(`(function () {
    var triggers = Array.from(document.querySelectorAll('[data-writing-guide-trigger]'));
    var self = document.getElementById('self-intro');
    var selfRow = self ? self.previousElementSibling : null;
    return {
      triggers: triggers.length,
      labels: triggers.map(function (el) { return el.textContent.trim(); }),
      rows: document.querySelectorAll('.writing-guide-label-row').length,
      selfCompact: Boolean(selfRow && selfRow.classList.contains('writing-guide-label-row') && selfRow.classList.contains('is-compact')),
      values: {
        experience: document.querySelector('.experience-description') ? document.querySelector('.experience-description').value : '',
        project: document.querySelector('.project-description') ? document.querySelector('.project-description').value : '',
        self: self ? self.value : ''
      }
    };
  })()`, false);
  record('五类字段都有写作引导入口，自我评价使用紧凑行',
    initial.triggers === 5 && initial.rows === 5 && initial.labels.every(function (label) { return label.indexOf('写作引导') !== -1; }) && initial.selfCompact,
    JSON.stringify(initial));

  const guideTexts = {};
  for (const key of ['experience', 'projects', 'campus', 'research', 'selfIntro']) {
    await openGuide(key);
    guideTexts[key] = await guideState();
    await closeGuide();
    guideTexts[key].closed = !(await guideState()).visible;
  }
  record('五类入口分别打开对应示例、句式和长度，且 Esc 可关闭',
    guideTexts.experience.title === '工作描述' && guideTexts.experience.example.indexOf('订单服务') !== -1 &&
    guideTexts.projects.title === '项目描述' && guideTexts.projects.example.indexOf('报表') !== -1 &&
    guideTexts.campus.title === '校园经历' && guideTexts.campus.example.indexOf('迎新') !== -1 &&
    guideTexts.research.title === '科研说明' && guideTexts.research.example.indexOf('传感器') !== -1 &&
    guideTexts.selfIntro.title === '自我评价' && guideTexts.selfIntro.example.indexOf('后端') !== -1 &&
    Object.keys(guideTexts).every(function (key) {
      var item = guideTexts[key];
      return item.visible && item.closed && item.patterns.length === 2 && item.expanded === 1;
    }),
    JSON.stringify(guideTexts));

  await openGuide('experience');
  await evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); true`, false);
  await sleep(120);
  const escaped = await evaluate(`(function () {
    var active = document.activeElement;
    return {
      closed: document.getElementById('writing-guide-popover').classList.contains('hidden'),
      expanded: document.querySelectorAll('[data-writing-guide-trigger][aria-expanded="true"]').length,
      restored: Boolean(active && active.getAttribute && active.getAttribute('data-writing-guide-trigger') === 'experience')
    };
  })()`, false);
  record('Esc 关闭浮层并把焦点还给触发按钮',
    escaped.closed && escaped.expanded === 0 && escaped.restored, JSON.stringify(escaped));

  await openGuide('experience');
  await evaluate(`document.querySelector('#form-panel h2').click(); true`, false);
  await sleep(120);
  const outside = await evaluate(`({
    closed: document.getElementById('writing-guide-popover').classList.contains('hidden'),
    expanded: document.querySelectorAll('[data-writing-guide-trigger][aria-expanded="true"]').length
  })`, false);
  record('点击浮层外部会关闭写作引导',
    outside.closed && outside.expanded === 0, JSON.stringify(outside));

  const experienceValueBefore = await evaluate(`document.querySelector('.experience-description').value`, false);
  await evaluate(`document.querySelector('.experience-description').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(250);
  await openGuide('experience');
  const exampleState = await guideState();
  const experienceValueAfter = await evaluate(`document.querySelector('.experience-description').value`, false);
  record('引导浮层显示示例、两条句式、建议长度与不自动写入说明',
    exampleState.visible && exampleState.title === '工作描述' && exampleState.patterns.length === 2 &&
    exampleState.length.indexOf('80–180') !== -1 && exampleState.limit.indexOf('300') !== -1 &&
    exampleState.note.indexOf('不会自动写入') !== -1 && experienceValueBefore === experienceValueAfter,
    JSON.stringify({ state: exampleState, unchanged: experienceValueBefore === experienceValueAfter }));

  await closeGuide();
  await sleep(300);
  await screenshot('01-字段入口.png');
  await openGuide('experience');
  await sleep(220);
  await screenshot('02-工作示例.png');
  await closeGuide();

  await evaluate(`document.getElementById('add-experience').click(); true`, false);
  await sleep(400);
  const dynamic = await evaluate(`({
    triggers: document.querySelectorAll('[data-writing-guide-trigger="experience"]').length,
    rows: document.querySelectorAll('.experience-item .writing-guide-label-row').length,
    lastDescription: document.querySelectorAll('.experience-item .experience-description').length
  })`, false);
  record('动态新增经历也会注入写作引导入口',
    dynamic.triggers === 2 && dynamic.rows === 2 && dynamic.lastDescription === 2,
    JSON.stringify(dynamic));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
  await openGuide('experience');
  const english = await guideState();
  const englishTrigger = await evaluate(`document.querySelector('[data-writing-guide-trigger="experience"]').textContent.trim()`, false);
  record('英文界面同步引导标题、示例、句式与建议长度',
    english.visible && english.title === 'Work description' && english.example.indexOf('order service') !== -1 &&
    english.patterns.length === 2 && english.length.indexOf('80–180') !== -1 &&
    english.limit.indexOf('300') !== -1 && englishTrigger.indexOf('Writing guide') !== -1,
    JSON.stringify({ state: english, trigger: englishTrigger }));
  await screenshot('03-英文引导.png');
  await closeGuide();

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(450);
  await openGuide('experience');
  const mobile = await evaluate(`(function () {
    var popover = document.getElementById('writing-guide-popover');
    var rect = popover.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      top: Math.round(rect.top),
      bottom: Math.round(rect.bottom),
      visible: !popover.classList.contains('hidden')
    };
  })()`, false);
  record('390px 窄屏引导浮层不溢出',
    mobile.visible && mobile.scrollWidth <= 390 && mobile.left >= 0 && mobile.right <= 390 && mobile.top >= 0 && mobile.bottom <= 844,
    JSON.stringify(mobile));
  await screenshot('04-移动端引导.png');

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} writing-guide tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
