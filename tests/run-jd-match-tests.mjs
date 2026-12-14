// E4 端到端回归：岗位 JD 关键词提取、覆盖检查、缺失词定位、随稿保存与刷新恢复
// 运行：node tests/run-jd-match-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-jd-match-tests-')));
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-jd-export-')));
const shotDir = join(projectRoot, 'test-img', '岗位对照');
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
const jd = '岗位职责：负责 Python 后端服务开发，熟悉 FastAPI、MySQL、Redis，了解 Docker 与 Kubernetes；有自动化测试和 CI/CD 经验；具备良好的沟通能力和团队协作精神。';
const realJd = `职位描述
Nginx 向量数据库 爬虫经验 MySQL Redis Python

岗位职责
1、负责产品的日常功能开发与维护；
2、与前端、服务端等其他岗位协作完成接口与功能联调；
3、参与部分自动化、脚本、工具类模块的设计与实现；
4、能独立承担指定模块，从方案到开发落地。

岗位要求
1、熟练掌握 Python，具备扎实的编码习惯，能写结构清晰、可维护的代码；
2、具备一定的并发编程经验（协程、多线程、多进程理解并能在项目中合理使用即可，无需精通底层）；
3、理解常用的编程思想（面向对象、抽象、封装等），能在实际工程中落地；
4、熟悉常用组件与工具链，如 Redis、MySQL、消息队列、Nginx 等的使用场景及基本原理；
5、具备良好的沟通能力、学习能力与问题排查能力，能够独立定位问题并推进解决；
6、有一定的项目经验，能快速理解业务并落地开发。

加分项
1、对 RPA（自动化）有经验：如 Windows API、uiautomation、鼠标键盘控制、窗口操作等；
2、有爬虫/逆向相关经验或能快速学习定位复杂问题；
3、有大模型相关经验：如本地模型部署、推理加速、API 对接；
4、使用过向量数据库（如 FAISS、Chroma 等）并理解其基本使用场景；
5、动手能力强，愿意尝试新技术并快速落地。`;
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'jd-1',
  manuscripts: [
    {
      id: 'jd-1', name: '岗位对照测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), {
        fullname: '岗位测试',
        jobIntention: 'Python 后端工程师',
        skills: 'Python, FastAPI, MySQL, Docker',
        experience: [{
          company: 'Acme',
          position: '后端开发',
          description: '使用 FastAPI 开发接口，使用 MySQL 与 Docker 部署服务；负责自动化测试。'
        }],
        projects: [{
          name: '数据平台',
          role: '开发',
          description: '使用 Redis 缓存与 Kubernetes 部署'
        }],
        selfIntro: '具备良好的沟通能力与团队协作。'
      })
    },
    {
      id: 'jd-2', name: '空白岗位稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: Object.assign(baseData(), { fullname: '空白稿' })
    }
  ]
};
const fixturePath = join(profileDir, 'jd-match-fixture.json');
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
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });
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
  if (!(await evaluate(`document.getElementById('autosave-toggle').checked`, false))) {
    await evaluate(`document.getElementById('settings-btn').click(); true`, false);
    await sleep(180);
    await evaluate(`document.getElementById('autosave-toggle').click(); true`, false);
    await sleep(500);
    await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
    await sleep(260);
  }

  const pure = await evaluate(`(function () {
    var match = window.ResumeJdMatch;
    var keywords = match.extractKeywords(${JSON.stringify(jd)}).map(function (item) { return item.label; });
    var analysis = match.analyze(${JSON.stringify(jd)}, {
      fullname: '岗位测试',
      jobIntention: 'Python 后端工程师',
      skills: 'Python, FastAPI, MySQL, Docker',
      experience: [{ company: 'Acme', position: '后端开发', description: '使用 FastAPI 开发接口，使用 MySQL 与 Docker 部署服务；负责自动化测试。' }],
      projects: [{ name: '数据平台', role: '开发', description: '使用 Redis 缓存与 Kubernetes 部署' }],
      selfIntro: '具备良好的沟通能力与团队协作。'
    });
    return { keywords: keywords, total: analysis.total, covered: analysis.covered.length, missing: analysis.missing.map(function (item) { return item.label; }), score: analysis.score };
  })()`, false);
  record('纯函数提取岗位关键词并过滤职责类泛词',
    ['Python', 'FastAPI', 'MySQL', 'Redis', 'Docker', 'Kubernetes', '自动化测试', '持续集成', '沟通能力', '团队协作'].every((label) => pure.keywords.includes(label)) &&
    !['负责', '熟悉', '了解', '经验', '具备', '服务', '开发', '精神'].some((label) => pure.keywords.includes(label)) &&
    pure.total === 10 && pure.covered === 9 && JSON.stringify(pure.missing) === JSON.stringify(['持续集成']) && pure.score === 90,
    JSON.stringify(pure));

  const real = await evaluate(`(function () {
    var keywords = window.ResumeJdMatch.extractKeywords(${JSON.stringify(realJd)}).map(function (item) { return item.label; });
    return keywords;
  })()`, false);
  const realRequired = ['Nginx', '向量数据库', '爬虫', 'MySQL', 'Redis', 'Python', '自动化', '接口联调', '脚本', '编码习惯', '可维护性', '并发编程', '协程', '多线程', '多进程', '面向对象', '抽象', '封装', '工具链', '消息队列', '沟通能力', '学习能力', '问题排查', 'RPA', 'Windows API', 'uiautomation', '键鼠控制', '窗口操作', '逆向', '大模型', '本地模型部署', '推理加速', 'API 对接', 'FAISS', 'Chroma'];
  const realNoise = ['负责', '熟悉', '服务', '开发', '精神', '职位', '加分', '工程', '实现', '尝试', '结构', '清晰', '合理', '项目经验', '数据库', '模型', '向量', '自动'];
  record('真实 JD 覆盖并发、RPA、爬虫与向量数据库关键词且不混入泛词',
    realRequired.every((label) => real.includes(label)) &&
    !realNoise.some((label) => real.includes(label)) &&
    real.length >= 32 && real.length <= 40,
    JSON.stringify({ total: real.length, keywords: real }));

  const initial = await evaluate(`({
    bar: Boolean(document.getElementById('jd-match-bar')),
    title: document.querySelector('.jd-match-title').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    hidden: document.getElementById('jd-match-panel').classList.contains('hidden'),
    expanded: document.getElementById('jd-match-toggle').getAttribute('aria-expanded'),
    toggle: document.querySelector('#jd-match-toggle .jd-toggle-label').textContent.trim(),
    note: document.querySelector('.jd-save-note').textContent.trim(),
    toggleSize: (function () {
      var rect = document.getElementById('jd-match-toggle').getBoundingClientRect();
      return { width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 };
    })(),
    align: (function () {
      function left(selector) {
        var el = document.querySelector(selector);
        return el ? Math.round(el.getBoundingClientRect().left * 10) / 10 : null;
      }
      function height(id) {
        var el = document.getElementById(id);
        return el ? Math.round(el.getBoundingClientRect().height * 10) / 10 : null;
      }
      return {
        titles: [
          left('.jd-match-title'),
          left('.display-bar .text-sm.font-semibold'),
          left('.order-bar .text-sm.font-semibold')
        ],
        descriptions: [
          left('.jd-match-desc'),
          left('.display-bar p'),
          left('.order-bar p')
        ],
        heights: [height('jd-match-bar'), height('display-settings-bar'), height('order-settings-bar')]
      };
    })(),
    adjustSize: (function () {
      var rect = document.getElementById('display-settings-btn').getBoundingClientRect();
      return { width: Math.round(rect.width * 10) / 10, height: Math.round(rect.height * 10) / 10 };
    })()
  })`, false);
  record('编辑区显示岗位对照入口且默认收起',
    initial.bar && initial.title === '岗位对照' && initial.summary === '粘贴 JD，检查关键词覆盖' &&
    initial.hidden && initial.expanded === 'false' && initial.toggle === '打开' &&
    initial.note === '随稿保存' &&
    initial.align.titles.every(Number.isFinite) &&
    Math.max.apply(null, initial.align.titles) - Math.min.apply(null, initial.align.titles) <= 0.5 &&
    initial.align.descriptions.every(Number.isFinite) &&
    Math.max.apply(null, initial.align.descriptions) - Math.min.apply(null, initial.align.descriptions) <= 0.5 &&
    initial.align.heights.every(Number.isFinite) &&
    Math.max.apply(null, initial.align.heights) - Math.min.apply(null, initial.align.heights) <= 0.5 &&
    Math.abs(initial.toggleSize.width - initial.adjustSize.width) <= 0.5 &&
    Math.abs(initial.toggleSize.height - initial.adjustSize.height) <= 0.5,
    JSON.stringify(initial));
  await screenshot('00-岗位对照入口.png');

  await evaluate(`document.getElementById('jd-match-toggle').click(); true`, false);
  await sleep(220);
  const opened = await evaluate(`({
    hidden: document.getElementById('jd-match-panel').classList.contains('hidden'),
    expanded: document.getElementById('jd-match-toggle').getAttribute('aria-expanded'),
    toggle: document.querySelector('#jd-match-toggle .jd-toggle-label').textContent.trim(),
    focused: document.activeElement && document.activeElement.id
  })`, false);
  record('打开岗位对照面板并聚焦 JD 输入框',
    !opened.hidden && opened.expanded === 'true' && opened.toggle === '收起' && opened.focused === 'jd-input',
    JSON.stringify(opened));

  await setValue('#jd-input', jd);
  await evaluate(`document.getElementById('jd-analyze').click(); true`, false);
  await sleep(360);
  const analyzed = await evaluate(`({
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    covered: Array.from(document.querySelectorAll('#jd-results .jd-chip.is-covered')).map(function (el) { return el.textContent.trim(); }),
    missing: Array.from(document.querySelectorAll('#jd-results .jd-chip.is-missing')).map(function (el) { return el.textContent.trim(); }),
    missingTitle: document.querySelector('#jd-results .jd-chip.is-missing') ? document.querySelector('#jd-results .jd-chip.is-missing').title : '',
    hasGap: document.getElementById('jd-match-bar').classList.contains('has-gap'),
    groups: Array.from(document.querySelectorAll('#jd-results .jd-group-head')).map(function (el) { return el.textContent.trim(); })
  })`, false);
  record('分析 JD 后显示覆盖度、已覆盖与建议补充关键词',
    analyzed.summary === '已覆盖 9 / 10，1 个待补充' && analyzed.score === '90%' &&
    analyzed.covered.length === 9 && analyzed.missing.length === 1 && analyzed.missing[0].indexOf('持续集成') !== -1 &&
    analyzed.missingTitle.indexOf('经历') !== -1 && analyzed.hasGap &&
    JSON.stringify(analyzed.groups) === JSON.stringify(['已覆盖9 个', '建议补充1 个']),
    JSON.stringify(analyzed));
  await screenshot('01-岗位对照结果.png');

  await evaluate(`document.getElementById('jd-keyword-edit').click(); true`, false);
  await sleep(200);
  const editorOpened = await evaluate(`({
    barVisible: !document.getElementById('jd-keyword-bar').classList.contains('hidden'),
    editorVisible: !document.getElementById('jd-keywords-editor').classList.contains('hidden'),
    mode: document.getElementById('jd-keyword-mode').textContent.trim(),
    editLabel: document.getElementById('jd-keyword-edit').textContent.trim(),
    resetHidden: document.getElementById('jd-keyword-reset').classList.contains('hidden'),
    tags: document.querySelectorAll('#jd-keyword-list .jd-keyword-tag').length
  })`, false);
  const removed = await evaluate(`(function () {
    var tags = Array.from(document.querySelectorAll('#jd-keyword-list .jd-keyword-tag'));
    var target = tags.filter(function (tag) { return tag.textContent.trim().indexOf('持续集成') !== -1; })[0];
    if (!target) return false;
    target.querySelector('button').click();
    return true;
  })()`, false);
  await sleep(360);
  const afterRemove = await evaluate(`({
    mode: document.getElementById('jd-keyword-mode').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    missing: document.querySelectorAll('#jd-results .jd-chip.is-missing').length,
    resetHidden: document.getElementById('jd-keyword-reset').classList.contains('hidden'),
    tags: document.querySelectorAll('#jd-keyword-list .jd-keyword-tag').length
  })`, false);
  await setValue('#jd-keyword-input', 'Rust');
  await evaluate(`document.getElementById('jd-keyword-add').click(); true`, false);
  await sleep(360);
  const afterAdd = await evaluate(`({
    mode: document.getElementById('jd-keyword-mode').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    missing: Array.from(document.querySelectorAll('#jd-results .jd-chip.is-missing')).map(function (el) { return el.textContent.trim(); }),
    tags: Array.from(document.querySelectorAll('#jd-keyword-list .jd-keyword-tag')).map(function (el) { return el.textContent.trim(); })
  })`, false);
  await screenshot('06-编辑关键词.png');
  await evaluate(`document.getElementById('jd-keyword-reset').click(); true`, false);
  await sleep(360);
  const afterReset = await evaluate(`({
    mode: document.getElementById('jd-keyword-mode').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    resetHidden: document.getElementById('jd-keyword-reset').classList.contains('hidden'),
    tags: document.querySelectorAll('#jd-keyword-list .jd-keyword-tag').length
  })`, false);
  record('编辑关键词：删除误识别词、添加自定义词并恢复自动识别',
    editorOpened.barVisible && editorOpened.editorVisible && editorOpened.mode === '自动识别 · 10 个关键词' &&
    editorOpened.editLabel === '完成' && editorOpened.resetHidden && editorOpened.tags === 10 &&
    removed && afterRemove.mode === '已手动调整 · 9 个关键词' &&
    afterRemove.summary === '已覆盖全部 9 个关键词' && afterRemove.score === '100%' &&
    afterRemove.missing === 0 && !afterRemove.resetHidden && afterRemove.tags === 9 &&
    afterAdd.mode === '已手动调整 · 10 个关键词' &&
    afterAdd.summary === '已覆盖 9 / 10，1 个待补充' && afterAdd.score === '90%' &&
    afterAdd.missing.length === 1 && afterAdd.missing[0].indexOf('Rust') !== -1 &&
    afterAdd.tags.length === 10 && afterAdd.tags.join('|').indexOf('Rust') !== -1 &&
    afterReset.mode === '自动识别 · 10 个关键词' && afterReset.summary === '已覆盖 9 / 10，1 个待补充' &&
    afterReset.score === '90%' && afterReset.resetHidden && afterReset.tags === 10,
    JSON.stringify({ editorOpened: editorOpened, removed: removed, afterRemove: afterRemove, afterAdd: afterAdd, afterReset: afterReset }));
  await evaluate(`document.getElementById('jd-keyword-edit').click(); true`, false);
  await sleep(180);

  await evaluate(`document.querySelector('#jd-results .jd-chip.is-missing').click(); true`, false);
  await sleep(260);
  const jumped = await evaluate(`({
    closed: document.getElementById('jd-match-panel').classList.contains('hidden'),
    expanded: document.getElementById('jd-match-toggle').getAttribute('aria-expanded'),
    focused: document.activeElement && document.activeElement.className,
    flash: Boolean(document.querySelector('#form-panel .form-locate-flash')),
    summary: document.getElementById('jd-match-summary').textContent.trim()
  })`, false);
  record('点击建议补充词后收起面板并定位到对应经历字段',
    jumped.closed && jumped.expanded === 'false' && jumped.focused.indexOf('experience-description') !== -1 &&
    jumped.flash && jumped.summary === '已覆盖 9 / 10，1 个待补充',
    JSON.stringify(jumped));
  await screenshot('02-点击缺失词定位.png');

  const description = await evaluate(`document.querySelector('.experience-description').value`, false);
  await setValue('.experience-description', description + ' 使用 CI/CD 发布版本。');
  await sleep(500);
  const allCovered = await evaluate(`({
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    missing: document.querySelectorAll('#jd-results .jd-chip.is-missing').length,
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    hasGap: document.getElementById('jd-match-bar').classList.contains('has-gap')
  })`, false);
  record('补充简历内容后覆盖度实时重算为全部覆盖',
    allCovered.summary === '已覆盖全部 10 个关键词' && allCovered.missing === 0 &&
    allCovered.score === '100%' && !allCovered.hasGap,
    JSON.stringify(allCovered));

  await evaluate(`document.getElementById('jd-match-toggle').click(); true`, false);
  await sleep(180);
  const reopened = await evaluate(`({
    input: document.getElementById('jd-input').value,
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    hidden: document.getElementById('jd-match-panel').classList.contains('hidden')
  })`, false);
  record('重新打开面板保留 JD 与最新覆盖结果',
    !reopened.hidden && reopened.input === jd && reopened.summary === '已覆盖全部 10 个关键词' && reopened.score === '100%',
    JSON.stringify(reopened));
  await evaluate(`document.getElementById('form-scroll').scrollTo(0, 0); true`, false);
  await sleep(180);
  await screenshot('03-全部覆盖.png');

  const switched = await switchManuscript('空白岗位稿');
  const blank = await evaluate(`({
    value: document.getElementById('jd-input').value,
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    resultsHidden: document.getElementById('jd-results').classList.contains('hidden'),
    panelHidden: document.getElementById('jd-match-panel').classList.contains('hidden'),
    hasGap: document.getElementById('jd-match-bar').classList.contains('has-gap')
  })`, false);
  record('切换到另一份稿件后 JD 与分析结果不串稿',
    switched && blank.value === '' && blank.summary === '粘贴 JD，检查关键词覆盖' &&
    blank.resultsHidden && !blank.panelHidden && !blank.hasGap,
    JSON.stringify(blank));

  const switchedBack = await switchManuscript('岗位对照测试稿');
  const restored = await evaluate(`({
    value: document.getElementById('jd-input').value,
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : ''
  })`, false);
  record('切回原稿件后 JD 仍在本次会话中并可继续对照',
    switchedBack && restored.value === jd && restored.summary === '已覆盖全部 10 个关键词' && restored.score === '100%',
    JSON.stringify(restored));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(520);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(260);
  if (await evaluate(`document.getElementById('jd-match-panel').classList.contains('hidden')`, false)) {
    await evaluate(`document.getElementById('jd-match-toggle').click(); true`, false);
    await sleep(180);
  }
  const english = await evaluate(`({
    title: document.querySelector('.jd-match-title').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    toggle: document.querySelector('#jd-match-toggle .jd-toggle-label').textContent.trim(),
    note: document.querySelector('.jd-save-note').textContent.trim(),
    inputLabel: document.querySelector('.jd-input-head label').textContent.trim(),
    analyze: document.getElementById('jd-analyze').textContent.trim(),
    groups: Array.from(document.querySelectorAll('#jd-results .jd-group-head')).map(function (el) { return el.textContent.trim(); }),
    foot: document.querySelector('#jd-results .jd-foot') ? document.querySelector('#jd-results .jd-foot').textContent.trim() : ''
  })`, false);
  record('英文界面同步岗位对照标题、摘要与分组文案',
    english.title === 'Job match' && english.summary === 'All 10 keywords covered' &&
    english.toggle === 'Close' && english.note === 'Saved with draft' && english.inputLabel === 'Job description (JD)' &&
    english.analyze.indexOf('Analyze match') !== -1 &&
    JSON.stringify(english.groups) === JSON.stringify(['Covered10', 'To add0']) &&
    english.foot.indexOf('literal') !== -1,
    JSON.stringify(english));
  await screenshot('04-英文岗位对照.png');

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(520);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(260);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(450);
  if (await evaluate(`document.getElementById('jd-match-panel').classList.contains('hidden')`, false)) {
    await evaluate(`document.getElementById('jd-match-toggle').click(); true`, false);
    await sleep(220);
  }
  const mobile = await evaluate(`(function () {
    var bar = document.getElementById('jd-match-bar');
    var panel = document.getElementById('jd-match-panel');
    var results = document.getElementById('jd-results');
    var b = bar.getBoundingClientRect();
    var p = panel.getBoundingClientRect();
    return {
      scrollWidth: document.documentElement.scrollWidth,
      barLeft: Math.round(b.left), barRight: Math.round(b.right),
      panelLeft: Math.round(p.left), panelRight: Math.round(p.right),
      groups: getComputedStyle(results.querySelector('.jd-groups')).gridTemplateColumns,
      inputWidth: Math.round(document.getElementById('jd-input').getBoundingClientRect().width)
    };
  })()`, false);
  record('390px 窄屏岗位对照面板不溢出且分组单列',
    mobile.scrollWidth <= 390 && mobile.barLeft >= 0 && mobile.barRight <= 390 &&
    mobile.panelLeft >= 0 && mobile.panelRight <= 390 && mobile.inputWidth > 250 &&
    mobile.groups.split(' ').length === 1,
    JSON.stringify(mobile));
  await screenshot('05-移动端岗位对照.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  await evaluate(`document.getElementById('jd-keyword-edit').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var tags = Array.from(document.querySelectorAll('#jd-keyword-list .jd-keyword-tag'));
    var target = tags.filter(function (tag) { return tag.textContent.trim().indexOf('Docker') !== -1; })[0];
    if (target) target.querySelector('button').click();
  })()`, false);
  await sleep(320);
  await setValue('#jd-keyword-input', 'Acme');
  await evaluate(`document.getElementById('jd-keyword-add').click(); true`, false);
  await sleep(360);
  const customKeywords = await evaluate(`({
    mode: document.getElementById('jd-keyword-mode').textContent.trim(),
    summary: document.getElementById('jd-match-summary').textContent.trim(),
    score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : '',
    tags: Array.from(document.querySelectorAll('#jd-keyword-list .jd-keyword-tag')).map(function (el) { return el.textContent.trim(); }),
    resetHidden: document.getElementById('jd-keyword-reset').classList.contains('hidden')
  })`, false);
  await evaluate(`document.getElementById('jd-keyword-edit').click(); true`, false);
  await sleep(180);

  await sleep(800);
  const saved = await evaluate(`(function () {
    var raw = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    var active = raw.activeId || '';
    var item = (raw.manuscripts || []).filter(function (ms) { return ms.id === active; })[0];
    return { jdText: item ? item.jdText : '', jdKeywords: item ? item.jdKeywords : null, activeId: active };
  })()`, false);
  await evaluate(`document.getElementById('save-draft-btn').click(); true`, false);
  let exported = null;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const files = readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.json'));
    if (files.length) {
      exported = JSON.parse(readFileSync(join(downloadDir, files[0]), 'utf8'));
      break;
    }
    await sleep(100);
  }
  const exportedItem = exported && (exported.manuscripts || []).filter((ms) => ms.id === saved.activeId)[0];
  const exportedJd = exportedItem ? exportedItem.jdText : '';
  const exportedKeywords = exportedItem && Array.isArray(exportedItem.jdKeywords) ? exportedItem.jdKeywords : [];
  const savedLabels = Array.isArray(saved.jdKeywords) ? saved.jdKeywords.map(function (item) { return item.label; }) : [];
  const exportedLabels = exportedKeywords.map(function (item) { return item.label; });
  var refreshed = null;
  if (saved.jdText === jd) {
    await evaluate(`location.reload(); true`, false);
    await sleep(1000);
    refreshed = await waitUntil(`(function () {
      var input = document.getElementById('jd-input');
      return input && input.value === ${JSON.stringify(jd)} ? {
        value: input.value,
        mode: document.getElementById('jd-keyword-mode').textContent.trim(),
        summary: document.getElementById('jd-match-summary').textContent.trim(),
        score: document.querySelector('#jd-results .jd-score-num') ? document.querySelector('#jd-results .jd-score-num').textContent.trim() : ''
      } : null;
    })()`, 20000).catch(function () { return null; });
    await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
    await sleep(400);
    if (await evaluate(`document.getElementById('jd-match-panel').classList.contains('hidden')`, false)) {
      await evaluate(`document.getElementById('jd-match-toggle').click(); true`, false);
      await sleep(260);
    }
    await screenshot('07-刷新后恢复.png');
  }
  record('JD 与自定义关键词随稿写入自动保存快照和导出 JSON，刷新后恢复',
    saved.jdText === jd && Boolean(saved.activeId) && exportedJd === jd &&
    customKeywords.mode === '已手动调整 · 10 个关键词' && customKeywords.summary === '已覆盖全部 10 个关键词' &&
    customKeywords.score === '100%' && customKeywords.tags.length === 10 &&
    customKeywords.tags.join('|').indexOf('Acme') !== -1 && customKeywords.tags.join('|').indexOf('Docker') === -1 &&
    !customKeywords.resetHidden &&
    savedLabels.indexOf('Acme') !== -1 && savedLabels.indexOf('Docker') === -1 &&
    exportedLabels.indexOf('Acme') !== -1 && exportedLabels.indexOf('Docker') === -1 &&
    refreshed && refreshed.value === jd && refreshed.mode === '已手动调整 · 10 个关键词' &&
    refreshed.summary === '已覆盖全部 10 个关键词' && refreshed.score === '100%',
    JSON.stringify({ saved: saved, exportedJd: exportedJd, exportedKeywords: exportedKeywords, customKeywords: customKeywords, refreshed: refreshed }));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} JD match tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
