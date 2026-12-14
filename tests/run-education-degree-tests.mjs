// D17 教育学习形式 / 双学位 / 辅修回归。
// 运行：node tests/run-education-degree-tests.mjs
// 覆盖：表单字段与三列布局、14 套模板渲染、旧稿/部分填写、表单编辑同步、
//       导出 JSON、自动保存、切稿隔离、撤销/重做、英文标签与 390px。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-education-degree-')));
const shotDir = join(projectRoot, 'test-img', '教育学位信息');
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
const mainData = {
  fullname: '沈知夏',
  jobIntention: '产品经理',
  phone: '13800138000',
  email: 'shen@example.com',
  education: [{
    school: '浙江大学',
    major: '计算机科学与技术',
    degreeType: 'regular',
    secondDegree: '金融学',
    minor: '英语',
    start: '2018-09',
    end: '2022-06',
    gpa: '3.8/4.0',
    rank: '5/120'
  }],
  experience: [{
    company: '澄明科技',
    position: '产品经理',
    start: '2022-07',
    end: '至今',
    description: '负责企业协作产品，服务 10 万用户。'
  }],
  skills: 'Figma, SQL',
  honors: '一等奖学金',
  certificates: 'CET-6',
  selfIntro: '关注复杂业务的产品化落地。'
};
const draft = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'd17-main',
  manuscripts: [{
    id: 'd17-main',
    name: '教育信息测试',
    templateId: '1',
    data: mainData,
    jdText: '',
    jdKeywords: null,
    entryMode: false,
    createdAt: now,
    updatedAt: now,
    pageCount: null,
    pinned: false
  }, {
    id: 'd17-other',
    name: '教育信息隔离稿',
    templateId: '1',
    data: {
      fullname: '对照稿',
      jobIntention: '测试',
      education: [],
      experience: [],
      skills: '',
      honors: '',
      certificates: '',
      selfIntro: ''
    },
    jdText: '',
    jdKeywords: null,
    entryMode: false,
    createdAt: now,
    updatedAt: now,
    pageCount: null,
    pinned: false
  }]
};
const draftPath = join(profileDir, 'd17-workspace.json');
writeFileSync(draftPath, JSON.stringify(draft), 'utf8');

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

async function scrollEducationIntoView() {
  await evaluate(`(function () {
    var scroller = document.getElementById('form-scroll');
    var item = document.querySelector('.education-item');
    if (!scroller || !item) return false;
    var top = item.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTop = Math.max(0, top - 100);
    return true;
  })()`, false);
  await sleep(250);
}

async function setLanguage(lang) {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="${lang}"]').click(); true`, false);
  await sleep(650);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(350);
}

async function clickManuscript(name) {
  const clicked = await evaluate(`(function () {
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var target = items.filter(function (item) {
      return item.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (target) target.click();
    return Boolean(target);
  })()`, false);
  await sleep(1200);
  return clicked;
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
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [draftPath] });
  await sleep(800);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1800);

  const imported = await evaluate(`(function () {
    var grid = document.querySelector('.education-degree-grid');
    return {
      degree: document.querySelector('.education-degree-type') ? document.querySelector('.education-degree-type').value : null,
      second: document.querySelector('.education-second-degree') ? document.querySelector('.education-second-degree').value : null,
      minor: document.querySelector('.education-minor') ? document.querySelector('.education-minor').value : null,
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')
    };
  })()`, false);
  const importedPreview = imported.preview;
  record('表单回填学习形式、双学位与辅修',
    imported.degree === 'regular' && imported.second === '金融学' && imported.minor === '英语',
    JSON.stringify({ degree: imported.degree, second: imported.second, minor: imported.minor }));
  record('桌面端学习形式/双学位/辅修三列布局', imported.cols === 3, 'cols=' + imported.cols);
  record('预览显示学习形式与双学位/辅修信息行',
    importedPreview.indexOf('计算机科学与技术（统招）') !== -1 &&
      importedPreview.indexOf('双学位：金融学 · 辅修：英语') !== -1,
    importedPreview.slice(0, 200));

  await evaluate(`(function () {
    window.__d17Base = ${JSON.stringify(mainData)};
    window.__d17Render = function (templateId, education) {
      var data = JSON.parse(JSON.stringify(window.__d17Base));
      data.education = education || data.education;
      return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
        return {
          pages: rendered.pages.length,
          warnings: rendered.warnings.length,
          text: rendered.pages.map(function (page) { return page.textContent.replace(/\\s+/g, ' ').trim(); }).join(' ')
        };
      });
    };
    true;
  })()`, false);

  const allTemplates = await evaluate(`(function () {
    var ids = ['1','2','3','4','5','6','7','8','9','10','11','12','13','14'];
    var out = {};
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.__d17Render(id).then(function (result) { out[id] = result; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const missing = Object.keys(allTemplates).filter((id) =>
    allTemplates[id].text.indexOf('计算机科学与技术（统招）') === -1 ||
    allTemplates[id].text.indexOf('双学位：金融学 · 辅修：英语') === -1);
  const overflow = Object.keys(allTemplates).filter((id) => allTemplates[id].pages !== 1 || allTemplates[id].warnings !== 0);
  record('14 套模板都显示学习形式与双学位/辅修', missing.length === 0, missing.length ? '缺失模板 ' + missing.join(',') : '14/14');
  record('14 套模板保持 1 页 / 0 排版警告', overflow.length === 0,
    overflow.length ? overflow.map((id) => id + ':' + allTemplates[id].pages + 'p/' + allTemplates[id].warnings + 'w').join(',') : '14/14');
  record('侧栏教育模板（12）同样显示新增信息',
    allTemplates['12'].text.indexOf('计算机科学与技术（统招）') !== -1 &&
      allTemplates['12'].text.indexOf('双学位：金融学') !== -1, allTemplates['12'].text.slice(0, 160));

  const legacy = await evaluate(`window.__d17Render('1', [{ school: '浙江大学', major: '计算机', start: '2016-09', end: '2020-06' }])`, true);
  record('旧稿缺字段时不输出学习形式与双学位/辅修',
    legacy.text.indexOf('计算机（') === -1 && legacy.text.indexOf('双学位：') === -1 && legacy.text.indexOf('辅修：') === -1,
    legacy.text.slice(0, 120));

  const partial = await evaluate(`window.__d17Render('1', [{ school: '浙江大学', major: '计算机', secondDegree: '金融学', start: '2016-09', end: '2020-06' }])`, true);
  record('只填双学位时不留空辅修或多余分隔符',
    partial.text.indexOf('双学位：金融学') !== -1 && partial.text.indexOf('辅修：') === -1 &&
      partial.text.indexOf('双学位：金融学 ·') === -1,
    partial.text.slice(0, 140));

  await scrollEducationIntoView();
  await sleep(1000);
  await screenshot('01-表单与预览.png');

  const edited = await evaluate(`(function () {
    var select = document.querySelector('.education-degree-type');
    select.value = 'selfStudy';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    var second = document.querySelector('.education-second-degree');
    second.value = '经济学';
    second.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(1000);
  const editedPreview = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('表单修改学习形式与双学位后预览同步',
    edited && editedPreview.indexOf('计算机科学与技术（自考）') !== -1 &&
      editedPreview.indexOf('双学位：经济学 · 辅修：英语') !== -1,
    editedPreview.slice(0, 180));

  await sleep(1500);
  const exported = await evaluate(`(function () {
    return new Promise(function (resolve) {
      var original = URL.createObjectURL;
      URL.createObjectURL = function (blob) {
        if (blob && blob.type === 'application/json') blob.text().then(function (text) { resolve(text); });
        return original.call(URL, blob);
      };
      document.getElementById('save-draft-btn').click();
      setTimeout(function () { resolve(''); }, 6000);
    });
  })()`, true);
  let exportedDraft = {};
  try { exportedDraft = JSON.parse(exported || '{}'); } catch {}
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const activeDraft = (exportedDraft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const exportedEdu = activeDraft && activeDraft.data && activeDraft.data.education && activeDraft.data.education[0];
  record('导出 JSON 保存 degreeType / secondDegree / minor',
    Boolean(exportedEdu) && exportedEdu.degreeType === 'selfStudy' &&
      exportedEdu.secondDegree === '经济学' && exportedEdu.minor === '英语',
    JSON.stringify(exportedEdu));

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (!toggle.checked) toggle.click();
    return true;
  })()`, false);
  await sleep(1200);
  const autosave = await evaluate(`(function () {
    var payload = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    var active = (payload.manuscripts || []).filter(function (item) { return item.id === payload.activeId; })[0];
    var edu = active && active.data && active.data.education && active.data.education[0];
    return edu ? { degreeType: edu.degreeType, secondDegree: edu.secondDegree, minor: edu.minor } : null;
  })()`, false);
  record('自动保存快照保留三项教育信息',
    autosave && autosave.degreeType === 'selfStudy' && autosave.secondDegree === '经济学' && autosave.minor === '英语',
    JSON.stringify(autosave));

  const otherClicked = await clickManuscript('教育信息隔离稿');
  const other = await evaluate(`(function () {
    return {
      degree: document.querySelector('.education-degree-type') ? document.querySelector('.education-degree-type').value : '',
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  const backClicked = await clickManuscript('教育信息测试');
  const back = await evaluate(`(function () {
    return {
      degree: document.querySelector('.education-degree-type') ? document.querySelector('.education-degree-type').value : '',
      second: document.querySelector('.education-second-degree') ? document.querySelector('.education-second-degree').value : '',
      minor: document.querySelector('.education-minor') ? document.querySelector('.education-minor').value : '',
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')
    };
  })()`, false);
  record('切换稿件不串教育信息，切回后恢复',
    otherClicked && other.degree === '' && other.preview.indexOf('双学位：') === -1 &&
      backClicked && back.degree === 'selfStudy' && back.second === '经济学' && back.minor === '英语' &&
      back.preview.indexOf('双学位：经济学 · 辅修：英语') !== -1,
    JSON.stringify({ other: other.degree, back: back }));

  await evaluate(`(function () {
    var second = document.querySelector('.education-second-degree');
    second.value = '市场营销';
    second.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(900);
  const undone = await evaluate(`document.querySelector('.education-second-degree').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(900);
  const redone = await evaluate(`document.querySelector('.education-second-degree').value`, false);
  record('撤销/重做恢复双学位字段',
    undone === '经济学' && redone === '市场营销',
    JSON.stringify({ undone, redone }));

  await evaluate(`(function () {
    var second = document.querySelector('.education-second-degree');
    second.value = '金融学';
    second.dispatchEvent(new Event('input', { bubbles: true }));
    var select = document.querySelector('.education-degree-type');
    select.value = 'regular';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);

  await setLanguage('en');
  await scrollEducationIntoView();
  await sleep(900);
  const english = await evaluate(`(function () {
    var labels = Array.from(document.querySelectorAll('#education-container label')).map(function (label) {
      return label.textContent.trim();
    });
    var options = Array.from(document.querySelectorAll('.education-degree-type option')).map(function (option) {
      return option.textContent.trim();
    });
    return {
      labels: labels,
      options: options,
      value: document.querySelector('.education-degree-type').value,
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')
    };
  })()`, false);
  record('英文界面标签与简历输出正确',
    english.labels.indexOf('Study mode') !== -1 && english.labels.indexOf('Double degree') !== -1 &&
      english.labels.indexOf('Minor') !== -1 && english.options.indexOf('Full-time') !== -1 &&
      english.value === 'regular' && english.preview.indexOf('计算机科学与技术 (Full-time)') !== -1 &&
      english.preview.indexOf('Double degree: 金融学 · Minor: 英语') !== -1,
    JSON.stringify({ labels: english.labels, options: english.options, preview: english.preview.slice(0, 180) }));
  await sleep(1500);
  await screenshot('02-英文教育信息.png');

  await setLanguage('zh');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1200, deviceScaleFactor: 1, mobile: true });
  await sleep(700);
  await scrollEducationIntoView();
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var grid = document.querySelector('.education-degree-grid');
    var form = document.getElementById('form-panel');
    return {
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      overflow: form ? form.scrollWidth - form.clientWidth : 999,
      degree: document.querySelector('.education-degree-type') ? document.querySelector('.education-degree-type').value : ''
    };
  })()`, false);
  record('390px 下三列变单列且无横向溢出',
    mobile.cols === 1 && mobile.overflow <= 1 && mobile.degree === 'regular',
    JSON.stringify(mobile));
  await sleep(400);
  await screenshot('03-移动端教育信息.png');

  record('整个流程 0 个 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} education degree tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
