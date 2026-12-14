// D10 端到端回归：应届模式开关、零实习引导、快捷入口、持久化与中英文/窄屏
// 运行：node tests/run-entry-mode-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-entry-mode-tests-')));
const shotDir = join(projectRoot, 'test-img', '应届模式');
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
const baseData = (overrides = {}) => Object.assign({
  display: { avatar: true, age: true, politicalStatus: true, sections: { qualifications: true, academic: true, research: true, campus: true, honors: true, selfIntro: true } },
  sectionOrder: [],
  style: { accent: null, fontScale: 1 },
  pagePlan: { mode: 'auto', fitScale: null },
  features: { skillStyle: '', dateStyle: '', experienceLayout: '' },
  fullname: '应届模式测试', age: '', politicalStatus: '', phone: '', email: '', jobIntention: '前端开发',
  address: '', website: '', avatar: null, education: [], experience: [], projects: [],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  skills: '', honors: '', certificates: '', selfIntro: ''
}, overrides);
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'entry-1',
  manuscripts: [
    {
      id: 'entry-1', name: '应届模式测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false, entryMode: false,
      data: baseData({ fullname: '应届模式测试A', selfIntro: '关注前端工程化与用户体验。' })
    },
    {
      id: 'entry-2', name: '有实习对照稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false, entryMode: true,
      data: baseData({
        fullname: '应届模式测试B',
        experience: [{ company: 'Acme', position: '前端实习生', start: '2024-03', end: '2024-08', description: '参与组件库开发。' }]
      })
    }
  ]
};
const fixturePath = join(profileDir, 'entry-mode-fixture.json');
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

async function modeState() {
  return evaluate(`(function () {
    var toggle = document.getElementById('entry-mode-toggle');
    var coach = document.getElementById('entry-mode-coach');
    var empty = document.getElementById('experience-empty-hint');
    var count = document.getElementById('entry-mode-count');
    var active = document.activeElement;
    return {
      pressed: toggle.getAttribute('aria-pressed'),
      coach: !coach.classList.contains('hidden'),
      empty: !empty.classList.contains('hidden'),
      help: document.getElementById('experience-section-desc').textContent.trim(),
      count: count ? count.textContent.trim() : '',
      toggleText: toggle.textContent.trim(),
      title: toggle.title,
      focused: active && active.className ? String(active.className) : '',
      projects: document.querySelectorAll('.project-item.entry-card').length,
      campus: document.querySelectorAll('.campus-item.entry-card').length,
      experience: document.querySelectorAll('.experience-item.entry-card').length,
      skills: document.querySelectorAll('.skill-input').length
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

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const fileInput = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: fileInput.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1000);

  const initial = await modeState();
  record('导入的普通稿件默认关闭应届模式',
    initial.pressed === 'false' && !initial.coach && !initial.empty &&
    initial.help.indexOf('点击本卡片右下角') !== -1 && initial.toggleText.indexOf('应届模式') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('entry-mode-toggle').click(); true`, false);
  await sleep(300);
  const enabled = await modeState();
  record('开启应届模式显示零实习引导、空状态与素材计数',
    enabled.pressed === 'true' && enabled.coach && enabled.empty &&
    enabled.help.indexOf('没有实习可以留空') !== -1 &&
    enabled.count.indexOf('项目 0') !== -1 && enabled.count.indexOf('校园 0') !== -1 && enabled.count.indexOf('技能 0') !== -1,
    JSON.stringify(enabled));

  await evaluate(`document.getElementById('experience-section').scrollIntoView({ block: 'start' }); true`, false);
  await sleep(2600);
  await screenshot('01-应届模式入口.png');

  await evaluate(`document.querySelector('#entry-mode-coach [data-entry-mode-action="project"]').click(); true`, false);
  await sleep(300);
  const projectAdded = await modeState();
  record('写课程项目快捷入口会新增项目并聚焦名称',
    projectAdded.projects === 1 && projectAdded.focused.indexOf('project-name') !== -1 &&
    projectAdded.count.indexOf('项目 1') !== -1 && projectAdded.empty,
    JSON.stringify(projectAdded));

  await evaluate(`document.querySelector('#entry-mode-coach [data-entry-mode-action="campus"]').click(); true`, false);
  await sleep(300);
  const campusAdded = await modeState();
  record('补充校园经历快捷入口会新增条目并聚焦名称',
    campusAdded.campus === 1 && campusAdded.focused.indexOf('campus-name') !== -1 &&
    campusAdded.count.indexOf('校园 1') !== -1,
    JSON.stringify(campusAdded));

  await evaluate(`document.querySelector('#entry-mode-coach [data-entry-mode-action="skills"]').click(); true`, false);
  await sleep(250);
  const skillFocused = await modeState();
  const skillFocusedOk = skillFocused.focused.indexOf('skill-input') !== -1;
  await evaluate(`(function () {
    var inputs = document.querySelectorAll('.skill-input');
    var input = inputs[inputs.length - 1];
    input.value = 'TypeScript';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(420);
  const skillsAdded = await modeState();
  record('补充专业技能快捷入口会新增输入并更新技能计数',
    skillFocusedOk && skillsAdded.skills === 1 && skillsAdded.count.indexOf('技能 1') !== -1,
    JSON.stringify({ focused: skillFocused, after: skillsAdded }));

  await evaluate(`(function () {
    var project = document.querySelector('.project-item');
    if (project) {
      project.querySelector('.project-name').value = '课程表应用';
      project.querySelector('.project-role').value = '独立开发';
      var projectDescription = project.querySelector('.project-description');
      projectDescription.value = '用 Vue 3 实现课程导入、周视图与冲突提醒，服务 200 名同学。';
      projectDescription.dispatchEvent(new Event('input', { bubbles: true }));
    }
    var campus = document.querySelector('.campus-item');
    if (campus) {
      campus.querySelector('.campus-name').value = '计算机协会';
      campus.querySelector('.campus-role').value = '技术部长';
      var campusDescription = campus.querySelector('.campus-description');
      campusDescription.value = '组织 3 场技术分享，累计 120 人参加。';
      campusDescription.dispatchEvent(new Event('input', { bubbles: true }));
    }
    document.getElementById('experience-section').scrollIntoView({ block: 'start' });
    return true;
  })()`, false);
  await sleep(700);
  await screenshot('02-快捷入口与计数.png');

  await evaluate(`document.getElementById('add-experience').click(); true`, false);
  await sleep(350);
  const experienceAdded = await modeState();
  record('新增实习后零实习空状态收起，引导仍保留',
    experienceAdded.experience === 1 && !experienceAdded.empty && experienceAdded.coach,
    JSON.stringify(experienceAdded));

  await evaluate(`(function () {
    var experience = document.querySelector('.experience-item');
    if (experience) {
      experience.querySelector('.experience-company').value = '校园项目组';
      experience.querySelector('.experience-position').value = '前端开发';
      experience.querySelector('.experience-description').value = '参与课程表应用开发，负责周视图与冲突提醒。';
    }
    return true;
  })()`, false);
  await sleep(350);

  await evaluate(`document.getElementById('entry-mode-toggle').click(); true`, false);
  await sleep(250);
  const disabled = await modeState();
  record('关闭应届模式收起引导并恢复标准说明',
    disabled.pressed === 'false' && !disabled.coach && !disabled.empty &&
    disabled.help.indexOf('点击本卡片右下角') !== -1,
    JSON.stringify(disabled));

  await evaluate(`document.getElementById('entry-mode-toggle').click(); true`, false);
  await sleep(250);
  await evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('.manuscript-item')).find(function (el) { return el.textContent.indexOf('有实习对照稿') !== -1; });
    if (item) item.click();
    return Boolean(item);
  })()`, false);
  await sleep(1000);
  const second = await modeState();
  await evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('.manuscript-item')).find(function (el) { return el.textContent.indexOf('应届模式测试稿') !== -1; });
    if (item) item.click();
    return Boolean(item);
  })()`, false);
  await sleep(1000);
  const back = await modeState();
  record('应届模式跟随稿件保存，切换稿件不会串状态',
    second.pressed === 'true' && second.coach && !second.empty &&
    back.pressed === 'true' && back.coach && !back.empty,
    JSON.stringify({ second, back }));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (!toggle.checked) toggle.click();
    return true;
  })()`, false);
  await sleep(450);
  await waitUntil(`localStorage.getItem('resumecraft.workspace.v2') !== null`, 5000);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
  const payload = await evaluate(`(function () {
    try {
      var raw = localStorage.getItem('resumecraft.workspace.v2');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      var item = (parsed.manuscripts || []).filter(function (m) { return m.name === '应届模式测试稿'; })[0];
      return item ? { entryMode: item.entryMode, dataHasMode: Object.prototype.hasOwnProperty.call(item.data || {}, 'entryMode') } : null;
    } catch (error) { return { error: String(error) }; }
  })()`, false);
  record('自动保存快照保留稿件模式，简历数据不新增字段',
    payload && payload.entryMode === true && payload.dataHasMode === false,
    JSON.stringify(payload));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
  const english = await modeState();
  record('英文界面同步应届模式、引导与计数',
    english.toggleText.indexOf('Entry-level mode') !== -1 &&
    english.help.indexOf('No internship? Leave it blank') !== -1 &&
    english.count.indexOf('projects') !== -1 &&
    english.title.indexOf('No internship?') !== -1,
    JSON.stringify(english));
  await sleep(3200);
  await evaluate(`document.getElementById('experience-section').scrollIntoView({ block: 'start' }); true`, false);
  await sleep(300);
  await screenshot('03-英文应届模式.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(450);
  const mobile = await evaluate(`(function () {
    var coach = document.getElementById('entry-mode-coach');
    var rect = coach.getBoundingClientRect();
    return {
      coach: !coach.classList.contains('hidden'),
      scrollWidth: document.documentElement.scrollWidth,
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      height: Math.round(rect.height)
    };
  })()`, false);
  record('390px 窄屏引导面板不横向溢出',
    mobile.coach && mobile.scrollWidth <= 390 && mobile.left >= 0 && mobile.right <= 390 && mobile.height < 420,
    JSON.stringify(mobile));
  await evaluate(`document.getElementById('experience-section').scrollIntoView({ block: 'start' }); true`, false);
  await sleep(350);
  await screenshot('04-移动端应届模式.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(500);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);

  await evaluate(`document.getElementById('new-manuscript-btn').click(); true`, false);
  await sleep(300);
  await evaluate(`document.querySelector('#create-template-grid .create-card').click(); true`, false);
  await sleep(150);
  await evaluate(`(function () {
    var input = document.getElementById('manuscript-name-input');
    input.value = '应届模式新建稿';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('create-entry-mode').checked = true;
    return true;
  })()`, false);
  await sleep(150);
  await evaluate(`document.getElementById('create-manuscript-confirm').click(); true`, false);
  await waitUntil(`Boolean(document.getElementById('create-modal').classList.contains('hidden'))`, 12000);
  await sleep(900);
  const created = await modeState();
  record('新建稿件勾选应届模式后直接进入引导',
    created.pressed === 'true' && created.coach && created.empty && created.projects === 0,
    JSON.stringify(created));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} entry-mode tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
