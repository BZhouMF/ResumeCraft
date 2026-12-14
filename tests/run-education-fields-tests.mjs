// D1 端到端回归：教育经历 GPA / 排名 / 课程成绩
// 运行：node tests/run-education-fields-tests.mjs
// 覆盖：14 套模板副标题渲染、课程成绩行、旧稿缺字段无残留、表单录入、
//       导出 JSON、英文标签、侧栏教育模板。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-education-tests-')));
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
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(800);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1800);

  await evaluate(`window.__eRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__eRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__eWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__eRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 9000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__eExport = function () {
    return new Promise(function (res) {
      if (!window.__eExportHooked) {
        window.__eExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__eDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__eDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__eDraft || Date.now() - started > 8000) { res(window.__eDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__eBase = {
    fullname: '教育字段测试', jobIntention: '前端开发工程师', phone: '13800138000', email: 'e@example.com',
    education: [{
      school: '浙江大学', major: '计算机科学与技术', gpa: '3.8/4.0', rank: '5/120', start: '2016-09', end: '2020-06',
      courses: '数据结构、操作系统', courseGrades: '数据结构 95、算法 92'
    }],
    experience: [{ company: '甲公司', position: '前端', start: '2020-07', end: '2022-09', description: '负责业务开发。' }],
    skills: 'JavaScript, TypeScript, Vue', honors: '一等奖学金', certificates: 'CET-6', selfIntro: '测试用自评。'
  };
  window.__eRender = function (templateId, education) {
    var data = JSON.parse(JSON.stringify(window.__eBase));
    data.education = education || data.education;
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
      return rendered.pages.map(function (page) { return page.textContent.replace(/\\s+/g, ' ').trim(); }).join(' ');
    });
  };
  true`, false);

  // 1. 14 套模板都渲染新字段（顺序渲染，避免共享排版状态互相干扰）
  const allTemplates = await evaluate(`(function () {
    var ids = ['1','2','3','4','5','6','7','8','9','10','11','12','13','14'];
    var out = {};
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.__eRender(id).then(function (text) { out[id] = text; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const missing = Object.keys(allTemplates).filter((id) => allTemplates[id].indexOf('GPA 3.8/4.0') === -1 || allTemplates[id].indexOf('排名 5/120') === -1);
  record('14 套模板教育条目都显示 GPA 与排名', missing.length === 0, missing.length ? '缺失模板 ' + missing.join(',') : '14/14');
  const missingGrades = Object.keys(allTemplates).filter((id) => allTemplates[id].indexOf('课程成绩：数据结构 95、算法 92') === -1);
  record('14 套模板都显示课程成绩行', missingGrades.length === 0, missingGrades.length ? '缺失模板 ' + missingGrades.join(',') : '14/14');
  record('副标题按「专业 · GPA · 排名」拼接',
    allTemplates['1'].indexOf('计算机科学与技术 · GPA 3.8/4.0 · 排名 5/120') !== -1, allTemplates['1'].slice(0, 80));
  record('侧栏教育模板（12）也能显示新字段',
    allTemplates['12'].indexOf('GPA 3.8/4.0') !== -1 && allTemplates['12'].indexOf('课程成绩：') !== -1, 't12');

  // 2. 旧稿缺字段时不产生残留
  const legacyText = await evaluate(`window.__eRender('1', [{ school: '浙江大学', major: '计算机', start: '2016-09', end: '2020-06' }])`, true);
  record('旧稿无新字段时不出现 GPA/排名/课程成绩',
    legacyText.indexOf('GPA ') === -1 && legacyText.indexOf('排名 ') === -1 && legacyText.indexOf('课程成绩') === -1,
    legacyText.slice(0, 80));

  // 3. 表单录入 → 预览
  const fill = await evaluate(`(function () {
    var item = document.querySelector('#education-container .education-item');
    if (!item) return false;
    var values = { '.education-gpa': '3.8/4.0', '.education-rank': '5/120', '.education-course-grades': '数据结构 95、算法 92' };
    Object.keys(values).forEach(function (selector) {
      var input = item.querySelector(selector);
      input.value = values[selector];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__eWait()`, true);
  await sleep(500);
  const previewText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('表单录入 GPA/排名/课程成绩后预览同步出现',
    fill && previewText.indexOf('GPA 3.8/4.0') !== -1 && previewText.indexOf('排名 5/120') !== -1 &&
    previewText.indexOf('课程成绩：数据结构 95、算法 92') !== -1, previewText.slice(0, 120));

  // 4. 导出 JSON 保留字段
  const draftText = await evaluate(`window.__eExport()`, true);
  const draft = JSON.parse(draftText || '{}');
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const edu = entry && entry.data && entry.data.education && entry.data.education[0];
  record('导出 JSON 保存 gpa / rank / courseGrades',
    Boolean(edu) && edu.gpa === '3.8/4.0' && edu.rank === '5/120' && edu.courseGrades === '数据结构 95、算法 92',
    JSON.stringify(edu));

  // 5. 英文标签
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(800);
  await evaluate(`window.__eWait()`, true);
  await sleep(400);
  const enText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('英文界面显示 Rank 与 Course grades 标签',
    enText.indexOf('Rank 5/120') !== -1 && enText.indexOf('Course grades: 数据结构 95、算法 92') !== -1, enText.slice(0, 120));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} education tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
