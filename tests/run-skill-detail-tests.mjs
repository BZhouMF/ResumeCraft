// D2 端到端回归：技能分类、熟练度、详情表单、排序、持久化与 14 套模板
// 运行：node tests/run-skill-detail-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-skill-detail-tests-')));
const shotDir = join(projectRoot, 'test-img', '技能详情');
const port = 10000 + Math.floor(Math.random() * 50000);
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
  fullname: '技能详情测试', age: '', politicalStatus: '', phone: '13800138000', email: 'skill@example.com', jobIntention: '前端开发',
  address: '', website: '', avatar: null,
  education: [{ school: '测试大学', major: '计算机科学与技术', start: '2020-09', end: '2024-06' }],
  experience: [{ company: '测试公司', position: '前端实习生', start: '2023-07', end: '2023-12', description: '参与组件库开发，交付 3 个通用组件。' }],
  projects: [{ name: '课程表应用', role: '独立开发', start: '2023-03', end: '2023-06', description: '用 Vue 3 实现课程导入与周视图，服务 200 名同学。' }],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [], languages: [],
  skills: 'Vue, React, TypeScript, Node.js',
  skillDetails: [
    { name: 'Vue', category: '前端', level: 'proficient' },
    { name: 'React', category: '前端', level: 'familiar' },
    { name: 'TypeScript', category: '语言', level: 'proficient' },
    { name: 'Node.js', category: '后端', level: 'basic' }
  ],
  honors: '', certificates: '', selfIntro: '关注前端工程化与用户体验。'
}, overrides);

const detailedData = baseData();
const manySkillData = Object.assign({}, detailedData, {
  skills: 'Vue, React, TypeScript, JavaScript, HTML/CSS, Vite, Webpack, Node.js, Git, Tailwind, ECharts, Vitest',
  skillDetails: [
    { name: 'Vue', category: '前端', level: 'expert' },
    { name: 'React', category: '前端', level: 'familiar' },
    { name: 'TypeScript', category: '语言', level: 'proficient' },
    { name: 'JavaScript', category: '语言', level: 'proficient' },
    { name: 'HTML/CSS', category: '前端', level: 'expert' },
    { name: 'Vite', category: '工具', level: 'proficient' },
    { name: 'Webpack', category: '工具', level: 'familiar' },
    { name: 'Node.js', category: '后端', level: 'basic' },
    { name: 'Git', category: '工具', level: 'proficient' },
    { name: 'Tailwind', category: '前端', level: 'familiar' },
    { name: 'ECharts', category: '可视化', level: 'basic' },
    { name: 'Vitest', category: '测试', level: 'familiar' }
  ]
});
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'skill-1',
  manuscripts: [
    {
      id: 'skill-1', name: '技能详情测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: detailedData
    },
    {
      id: 'skill-2', name: '技能详情对照稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData({
        fullname: '技能详情对照',
        skills: 'Vue, React',
        skillDetails: undefined
      })
    }
  ]
};
const fixturePath = join(profileDir, 'skill-detail-fixture.json');
writeFileSync(fixturePath, JSON.stringify(fixture));

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--allow-file-access-from-files',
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

async function skillState() {
  return evaluate(`(function () {
    var section = document.querySelector('[data-resume-section="skills"]');
    var items = Array.from(document.querySelectorAll('.skill-item'));
    var preview = document.querySelector('#preview-canvas');
    return {
      hasSection: Boolean(section),
      sectionText: section ? section.textContent.replace(/\\s+/g, ' ').trim() : '',
      previewText: preview ? preview.textContent.replace(/\\s+/g, ' ').trim() : '',
      count: items.length,
      detailsOpen: items.filter(function (item) {
        var panel = item.querySelector('.skill-detail');
        return panel && !panel.classList.contains('hidden');
      }).length,
      values: items.map(function (item) {
        var name = item.querySelector('.skill-input');
        var category = item.querySelector('.skill-category');
        var level = item.querySelector('.skill-level');
        var toggle = item.querySelector('.skill-detail-toggle');
        return {
          name: name ? name.value : '',
          category: category ? category.value : '',
          level: level ? level.value : '',
          toggleExpanded: toggle ? toggle.getAttribute('aria-expanded') : null,
          toggleText: toggle ? toggle.textContent.replace(/\\s+/g, ' ').trim() : ''
        };
      }),
      formText: items.map(function (item) { return item.textContent.replace(/\\s+/g, ' ').trim(); }).join(' | ')
    };
  })()`, false);
}

async function exportDraft() {
  return evaluate(`(function () {
    return new Promise(function (resolve) {
      if (!window.__skillExportHooked) {
        window.__skillExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__skillCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__skillCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__skillCapturedDraft || Date.now() - started > 8000) { resolve(window.__skillCapturedDraft); return; }
        setTimeout(check, 60);
      })();
    });
  })()`, true);
}

async function switchTo(name) {
  return evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('.manuscript-item')).filter(function (el) {
      return el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (!item) return false;
    item.click();
    return true;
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

  const initial = await skillState();
  record('导入技能详情稿后渲染分类与熟练度，详情默认收起',
    initial.hasSection && initial.count === 4 && initial.detailsOpen === 0 &&
    initial.previewText.indexOf('前端 · Vue · 熟练') !== -1 &&
    initial.previewText.indexOf('语言 · TypeScript · 熟练') !== -1 &&
    initial.previewText.indexOf('后端 · Node.js · 了解') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('01-技能详情表单.png');

  await evaluate(`document.querySelectorAll('.skill-item')[0].querySelector('.skill-detail-toggle').click(); true`, false);
  await sleep(300);
  const expanded = await skillState();
  record('点击「详情」展开分类与熟练度，并回填原有值',
    expanded.count === 4 && expanded.detailsOpen === 1 &&
    expanded.values[0].category === '前端' && expanded.values[0].level === 'proficient' &&
    expanded.values[0].toggleExpanded === 'true',
    JSON.stringify(expanded));
  await screenshot('02-技能详情展开.png');

  await evaluate(`(function () {
    var item = document.querySelectorAll('.skill-item')[0];
    var category = item.querySelector('.skill-category');
    var level = item.querySelector('.skill-level');
    category.value = '前端开发';
    category.dispatchEvent(new Event('input', { bubbles: true }));
    level.value = 'expert';
    level.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const edited = await skillState();
  record('修改分类与熟练度后预览同步更新',
    edited.values[0].category === '前端开发' && edited.values[0].level === 'expert' &&
    edited.previewText.indexOf('前端开发 · Vue · 精通') !== -1,
    JSON.stringify(edited));
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('03-技能详情预览.png');

  await evaluate(`document.getElementById('add-skill').click(); true`, false);
  await sleep(300);
  await evaluate(`(function () {
    var items = document.querySelectorAll('.skill-item');
    var item = items[items.length - 1];
    var name = item.querySelector('.skill-input');
    var category = item.querySelector('.skill-category');
    var level = item.querySelector('.skill-level');
    name.value = 'Python';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    category.value = '后端';
    category.dispatchEvent(new Event('input', { bubbles: true }));
    level.value = 'proficient';
    level.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const added = await skillState();
  record('添加技能并填写分类熟练度后预览出现新条目',
    added.count === 5 && added.values[4].name === 'Python' &&
    added.values[4].category === '后端' && added.values[4].level === 'proficient' &&
    added.previewText.indexOf('后端 · Python · 熟练') !== -1,
    JSON.stringify(added));

  const draftText = await exportDraft();
  const draft = JSON.parse(draftText || '{}');
  const exported = (draft.manuscripts || []).filter((item) => item.name === '技能详情测试稿')[0];
  record('技能详情与旧 skills 字符串一起写入导出 JSON',
    Boolean(exported) && Array.isArray(exported.data.skillDetails) &&
    exported.data.skillDetails.length === 5 &&
    exported.data.skillDetails[4].name === 'Python' &&
    exported.data.skillDetails[4].category === '后端' &&
    exported.data.skillDetails[4].level === 'proficient' &&
    exported.data.skills.indexOf('Python') !== -1,
    JSON.stringify(exported && { skills: exported.data.skills, skillDetails: exported.data.skillDetails }));

  await evaluate(`document.querySelectorAll('.skill-item')[0].querySelector('.chip-move-down').click(); true`, false);
  await sleep(700);
  const moved = await skillState();
  record('排序时技能详情跟随条目移动',
    moved.values[0].name === 'React' && moved.values[0].category === '前端' &&
    moved.values[1].name === 'Vue' && moved.values[1].category === '前端开发' &&
    moved.previewText.indexOf('前端 · React · 掌握') < moved.previewText.indexOf('前端开发 · Vue · 精通'),
    JSON.stringify(moved));

  await switchTo('技能详情对照稿');
  await sleep(900);
  const simple = await skillState();
  record('旧稿没有 skillDetails 时继续按简单技能字符串渲染',
    simple.count === 2 && simple.values.every(function (item) { return !item.category && !item.level; }) &&
    simple.previewText.indexOf('Vue') !== -1 && simple.previewText.indexOf('熟练') === -1,
    JSON.stringify(simple));

  await switchTo('技能详情测试稿');
  await sleep(900);
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await skillState();
  record('英文界面技能详情表单与熟练度标签同步翻译',
    english.values[0].toggleText === 'Details' &&
    english.formText.indexOf('Details') !== -1 &&
    english.previewText.indexOf('Vue') !== -1 &&
    english.previewText.indexOf('Proficient') !== -1,
    JSON.stringify(english));
  await evaluate(`document.getElementById('skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('04-英文技能详情.png');

  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('.skill-item');
    var detail = card ? card.querySelector('.skill-detail') : null;
    var rect = card ? card.getBoundingClientRect() : null;
    var form = document.getElementById('form-panel');
    return {
      scrollWidth: document.documentElement.scrollWidth,
      cardLeft: rect ? Math.round(rect.left) : null,
      cardRight: rect ? Math.round(rect.right) : null,
      formScrollWidth: form ? form.scrollWidth : null,
      formClientWidth: form ? form.clientWidth : null,
      detailWidth: detail ? Math.round(detail.getBoundingClientRect().width) : null
    };
  })()`, false);
  await evaluate(`document.querySelector('.skill-detail-toggle').click(); true`, false);
  await sleep(350);
  const mobileDetail = await evaluate(`(function () {
    var card = document.querySelector('.skill-item');
    var detail = card ? card.querySelector('.skill-detail') : null;
    var rect = detail ? detail.getBoundingClientRect() : null;
    var form = document.getElementById('form-panel');
    return {
      scrollWidth: document.documentElement.scrollWidth,
      detailLeft: rect ? Math.round(rect.left) : null,
      detailRight: rect ? Math.round(rect.right) : null,
      detailWidth: rect ? Math.round(rect.width) : null,
      formScrollWidth: form ? form.scrollWidth : null,
      formClientWidth: form ? form.clientWidth : null
    };
  })()`, false);
  record('390px 窄屏技能详情不横向溢出',
    mobile.scrollWidth <= 390 && mobile.cardLeft >= 0 && mobile.cardRight <= 390 &&
    (!mobile.formScrollWidth || mobile.formScrollWidth <= mobile.formClientWidth + 1) &&
    mobileDetail.detailWidth > 0 && mobileDetail.detailLeft >= 0 && mobileDetail.detailRight <= 390 &&
    mobileDetail.formScrollWidth <= mobileDetail.formClientWidth + 1,
    JSON.stringify({ mobile, mobileDetail }));
  await evaluate(`document.getElementById('skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  await screenshot('05-移动端技能详情.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);

  const templatePageAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(detailedData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('带分类熟练度的技能在 14 套模板均保持单页且无排版警告',
    templatePageAudit.length === 14 && templatePageAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(templatePageAudit));

  const manySkillAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(manySkillData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('12 条带详情技能在 14 套模板均保持单页且无排版警告',
    manySkillAudit.length === 14 && manySkillAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(manySkillAudit));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} skill detail tests`);
  process.exit(results.every((item) => item.ok) ? 0 : 1);
} catch (error) {
  console.error(error.stack || error.message);
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
} finally {
  await sleep(100);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
