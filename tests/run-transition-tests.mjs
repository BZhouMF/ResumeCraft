// D8 端到端回归：转行支持的数据、表单、预览、栏目顺序、投递显示与中英文/窄屏
// 运行：node tests/run-transition-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-transition-tests-')));
const shotDir = join(projectRoot, 'test-img', '转行支持');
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
const displayDefault = {
  avatar: true,
  age: true,
  politicalStatus: true,
  sections: { qualifications: true, academic: true, research: true, transition: true, campus: true, honors: true, selfIntro: true }
};
const baseData = (overrides = {}) => Object.assign({
  display: displayDefault,
  sectionOrder: [],
  style: { accent: null, fontScale: 1 },
  pagePlan: { mode: 'auto', fitScale: null },
  features: { skillStyle: '', dateStyle: '', experienceLayout: '' },
  fullname: '转行支持测试', age: '', politicalStatus: '', phone: '13800138000', email: 'transition@example.com', jobIntention: '数据分析师',
  address: '', website: '', avatar: null,
  education: [{ school: '测试大学', major: '市场营销', start: '2017-09', end: '2021-06' }],
  experience: [{ company: '零售公司', position: '运营专员', start: '2021-07', end: '2024-03', description: '负责门店运营与周报，推动 3 项流程优化。' }],
  projects: [{ name: '销售数据分析', role: '独立完成', start: '2023-09', end: '2023-12', description: '用 Excel 与 SQL 分析 12 个月销售数据，输出选品建议。' }],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  languages: [{ name: '英语', level: 'CET-6', certificate: '560' }],
  transitionSkills: ['跨团队沟通', '数据分析', '项目推进', '业务拆解'],
  trainings: [
    { name: '数据分析实战训练营', provider: 'Coursera', start: '2024-04', end: '2024-08', description: '完成 6 个真实数据集分析，结业项目获评优秀。' },
    { name: 'SQL 进阶课程', provider: '某在线平台', start: '2024-09', end: '2024-10', description: '掌握窗口函数与查询优化。' }
  ],
  careerGap: '2024 年因家庭原因休息半年，期间完成数据分析培训并持续做开源项目。',
  skills: 'Excel, SQL', honors: '', certificates: '', selfIntro: '擅长把业务问题拆成可分析的问题。'
}, overrides);
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'transition-1',
  manuscripts: [
    {
      id: 'transition-1', name: '转行支持测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData()
    },
    {
      id: 'transition-2', name: '无转行内容稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData({
        fullname: '无转行内容',
        transitionSkills: [],
        trainings: [],
        careerGap: ''
      })
    },
    {
      id: 'transition-3', name: '转行模板扫描稿', templateId: '6',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData({ fullname: '转行模板扫描' })
    }
  ]
};
const fixturePath = join(profileDir, 'transition-fixture.json');
writeFileSync(fixturePath, JSON.stringify(fixture));

// 14 套模板单页审计使用更紧凑的转行样例：完整样例用于表单与预览，
// 模板 6 本身内容密度高，避免把「转行信息能否单页」误判成整份履历长度问题。
const compactData = baseData({
  fullname: '转行模板扫描',
  transitionSkills: ['跨团队沟通', '数据分析', '项目推进'],
  trainings: [{ name: '数据分析实战训练营', provider: 'Coursera', start: '2024-04', end: '2024-08', description: '完成 6 个数据集分析。' }],
  careerGap: '2024 年休息半年，完成数据分析培训。'
});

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

async function transitionState() {
  return evaluate(`(function () {
    var section = document.querySelector('[data-resume-section="transition"]');
    var skillItems = Array.from(document.querySelectorAll('.transition-skill-item'));
    var trainings = Array.from(document.querySelectorAll('.training-item'));
    var active = document.activeElement;
    return {
      hasSection: Boolean(section),
      sectionText: section ? section.textContent.replace(/\\s+/g, ' ').trim() : '',
      previewText: document.querySelector('#preview-canvas') ? document.querySelector('#preview-canvas').textContent.replace(/\\s+/g, ' ').trim() : '',
      skillCount: skillItems.length,
      skillValues: skillItems.map(function (item) {
        var input = item.querySelector('.transition-skill-input');
        return input ? input.value : '';
      }),
      trainingCount: trainings.length,
      trainingValues: trainings.map(function (item) {
        function value(selector) {
          var el = item.querySelector(selector);
          return el ? el.value : '';
        }
        return {
          name: value('.training-name'),
          provider: value('.training-provider'),
          start: value('.training-start'),
          end: value('.training-end'),
          description: value('.training-description')
        };
      }),
      careerGap: document.getElementById('career-gap') ? document.getElementById('career-gap').value : '',
      formText: document.querySelector('#form-panel') ? document.querySelector('#form-panel').textContent.replace(/\\s+/g, ' ').trim() : '',
      focused: active && active.className ? String(active.className) : '',
      orderKeys: Array.from(document.querySelectorAll('#order-list .order-item')).map(function (el) {
        return el.getAttribute('data-order-key');
      }),
      mainSections: Array.from(document.querySelectorAll('#preview-canvas [data-slot="main"] [data-resume-section]')).map(function (el) {
        return el.getAttribute('data-resume-section');
      }),
      displaySummary: document.getElementById('display-summary') ? document.getElementById('display-summary').textContent.trim() : ''
    };
  })()`, false);
}

async function exportDraft() {
  return evaluate(`(function () {
    return new Promise(function (resolve) {
      if (!window.__transitionExportHooked) {
        window.__transitionExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__transitionCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__transitionCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__transitionCapturedDraft || Date.now() - started > 8000) { resolve(window.__transitionCapturedDraft); return; }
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

  const templateAudit = await evaluate(`(function () {
    var missing = [];
    var wrongOrder = [];
    Object.keys(window.ResumeTemplates || {}).forEach(function (id) {
      var layout = window.ResumeTemplates[id].layout || {};
      var main = layout.main || [];
      if (main.indexOf('transition') === -1) missing.push(id);
      else if (main.indexOf('transition') < main.indexOf('languages')) wrongOrder.push(id);
    });
    return { total: Object.keys(window.ResumeTemplates || {}).length, missing: missing, wrongOrder: wrongOrder };
  })()`, false);
  record('14 套模板都在语言能力之后声明转行补充板块',
    templateAudit.total === 14 && templateAudit.missing.length === 0 && templateAudit.wrongOrder.length === 0,
    JSON.stringify(templateAudit));

  const initial = await transitionState();
  record('导入转行稿后表单恢复 4 项技能、2 段培训和空窗说明',
    initial.hasSection && initial.skillCount === 4 && initial.trainingCount === 2 &&
    initial.trainingValues[0].name === '数据分析实战训练营' &&
    initial.trainingValues[1].provider === '某在线平台' &&
    initial.careerGap.indexOf('家庭原因') !== -1 &&
    initial.sectionText.indexOf('可迁移技能') === -1 &&
    initial.previewText.indexOf('转行补充') !== -1 &&
    initial.previewText.indexOf('跨团队沟通') !== -1 &&
    initial.previewText.indexOf('数据分析实战训练营') !== -1 &&
    initial.previewText.indexOf('职业空窗说明') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('transition-skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(700);
  await screenshot('01-转行支持表单与预览.png');

  await evaluate(`document.getElementById('add-transition-skill').click(); true`, false);
  await sleep(300);
  const addedSkill = await transitionState();
  record('「添加可迁移技能」创建空白 chip 且不立即输出到预览',
    addedSkill.skillCount === 5 && addedSkill.skillValues[4] === '' &&
    addedSkill.previewText.indexOf('数据可视化') === -1, JSON.stringify(addedSkill));

  await evaluate(`(function () {
    var items = document.querySelectorAll('.transition-skill-item');
    var item = items[items.length - 1];
    var input = item.querySelector('.transition-skill-input');
    input.value = '数据可视化';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const filledSkill = await transitionState();
  record('填写可迁移技能后预览同步更新',
    filledSkill.skillCount === 5 && filledSkill.previewText.indexOf('数据可视化') !== -1,
    JSON.stringify(filledSkill));

  await evaluate(`document.getElementById('add-training').click(); true`, false);
  await sleep(300);
  const addedTraining = await transitionState();
  record('「添加培训经历」创建空白条目且不立即输出到预览',
    addedTraining.trainingCount === 3 && addedTraining.trainingValues[2].name === '' &&
    addedTraining.previewText.indexOf('商业分析证书课') === -1, JSON.stringify(addedTraining));

  await evaluate(`(function () {
    var items = document.querySelectorAll('.training-item');
    var item = items[items.length - 1];
    var values = {
      '.training-name': '商业分析证书课',
      '.training-provider': '某大学继续教育学院',
      '.training-start': '2025-01',
      '.training-end': '2025-04',
      '.training-description': '完成 4 个商业案例，结业展示获得小组第一。'
    };
    Object.keys(values).forEach(function (selector) {
      var input = item.querySelector(selector);
      if (!input) return;
      input.value = values[selector];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(800);
  const filledTraining = await transitionState();
  record('填写培训名称、机构、时间与内容后预览同步更新',
    filledTraining.trainingCount === 3 &&
    filledTraining.trainingValues[2].start === '2025-01' &&
    filledTraining.previewText.indexOf('商业分析证书课') !== -1 &&
    filledTraining.previewText.indexOf('某大学继续教育学院') !== -1 &&
    filledTraining.previewText.indexOf('2025-01') !== -1,
    JSON.stringify(filledTraining));

  await evaluate(`document.getElementById('transition-skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('02-填写后转行支持.png');

  const draftText = await exportDraft();
  const draft = JSON.parse(draftText || '{}');
  const exported = (draft.manuscripts || []).filter((item) => item.name === '转行支持测试稿')[0];
  record('转行数据完整写入导出 JSON',
    Boolean(exported) &&
    Array.isArray(exported.data.transitionSkills) && exported.data.transitionSkills.length === 5 &&
    exported.data.transitionSkills[4] === '数据可视化' &&
    Array.isArray(exported.data.trainings) && exported.data.trainings.length === 3 &&
    exported.data.trainings[2].name === '商业分析证书课' &&
    exported.data.careerGap.indexOf('家庭原因') !== -1 &&
    Array.isArray(exported.data.sectionOrder),
    JSON.stringify(exported && {
      transitionSkills: exported.data.transitionSkills,
      trainings: exported.data.trainings,
      careerGap: exported.data.careerGap,
      sectionOrder: exported.data.sectionOrder
    }));

  await evaluate(`document.getElementById('order-settings-btn').click(); true`, false);
  await sleep(180);
  const orderOpen = await transitionState();
  record('栏目顺序面板包含「转行补充」且总数为 14',
    orderOpen.orderKeys.indexOf('transition') !== -1 && orderOpen.orderKeys.length === 14,
    orderOpen.orderKeys.join(','));

  await evaluate(`(function () {
    var list = document.getElementById('order-list');
    var from = list.querySelector('[data-order-key="transition"]');
    var to = list.querySelector('[data-order-key="education"]');
    if (!from || !to) return false;
    var dt = new DataTransfer();
    from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    var rect = to.getBoundingClientRect();
    to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    from.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return true;
  })()`, false);
  await sleep(800);
  const reordered = await transitionState();
  record('把转行补充拖到首位后预览主栏同步换序',
    reordered.mainSections[0] === 'transition', reordered.mainSections.join(','));
  const orderDraft = JSON.parse(await exportDraft() || '{}');
  const orderEntry = (orderDraft.manuscripts || []).filter((item) => item.name === '转行支持测试稿')[0];
  record('自定义栏目顺序写入导出 JSON',
    Boolean(orderEntry) && orderEntry.data.sectionOrder.length === 14 &&
    orderEntry.data.sectionOrder[0] === 'transition',
    JSON.stringify(orderEntry && orderEntry.data.sectionOrder));
  await evaluate(`document.querySelector('#order-popover [data-close="order-popover"]') ? document.querySelector('#order-popover [data-close="order-popover"]').click() : document.getElementById('order-settings-btn').click(); true`, false);
  await sleep(150);

  await evaluate(`(function () {
    var box = document.getElementById('display-section-transition');
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  const hidden = await transitionState();
  record('关闭转行补充后预览移除整个板块且摘要累计',
    !hidden.hasSection && hidden.displaySummary === '已隐藏 1 项', JSON.stringify(hidden));

  await evaluate(`(function () {
    var box = document.getElementById('display-section-transition');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(800);
  const shown = await transitionState();
  record('重新打开转行补充后板块恢复',
    shown.hasSection && shown.previewText.indexOf('商业分析证书课') !== -1,
    JSON.stringify({ hasSection: shown.hasSection }));

  await switchTo('无转行内容稿');
  await sleep(900);
  const other = await transitionState();
  await switchTo('转行支持测试稿');
  await sleep(900);
  const back = await transitionState();
  record('没有转行内容的稿件不显示空板块，切回后恢复',
    !other.hasSection && other.skillCount === 0 && other.trainingCount === 0 &&
    back.hasSection && back.skillCount === 5 && back.previewText.indexOf('商业分析证书课') !== -1,
    JSON.stringify({ other, back }));

  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await transitionState();
  record('英文界面转行补充与表单标签同步翻译',
    english.sectionText === 'Career Transition' &&
    english.previewText.indexOf('Career Transition') !== -1 &&
    english.previewText.indexOf('Career break') !== -1 &&
    english.formText.indexOf('Transferable skills') !== -1 &&
    english.formText.indexOf('Training') !== -1,
    JSON.stringify(english));
  await evaluate(`document.getElementById('transition-skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('03-英文转行支持.png');

  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);

  await evaluate(`(function () {
    var input = document.querySelector('.transition-skill-input');
    if (input) {
      input.blur();
      input.focus();
      input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    }
    return true;
  })()`, false);
  await sleep(350);
  const focused = await evaluate(`(function () {
    var active = document.activeElement;
    var blocks = Array.from(document.querySelectorAll('[data-resume-section="transition"]'));
    return {
      class: active && active.className ? String(active.className) : '',
      flash: blocks.some(function (block) { return block.classList.contains('preview-locate-flash'); }),
      groups: blocks.map(function (block) {
        return { id: block.getAttribute('data-resume-block'), group: block.getAttribute('data-resume-group') };
      })
    };
  })()`, false);
  record('聚焦可迁移技能字段时预览板块高亮定位',
    focused.class.indexOf('transition-skill-input') !== -1 && focused.flash,
    JSON.stringify(focused));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('.training-item');
    var rect = card ? card.getBoundingClientRect() : null;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      cardLeft: rect ? Math.round(rect.left) : null,
      cardRight: rect ? Math.round(rect.right) : null,
      cardHeight: rect ? Math.round(rect.height) : null
    };
  })()`, false);
  record('390px 窄屏培训条目与转行卡片不横向溢出',
    mobile.scrollWidth <= 390 && mobile.cardLeft >= 0 && mobile.cardRight <= 390,
    JSON.stringify(mobile));
  await evaluate(`document.getElementById('training-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  await screenshot('04-移动端转行支持.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);

  const templatePageAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(compactData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('转行样例在 14 套模板均保持单页且无排版警告',
    templatePageAudit.length === 14 && templatePageAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(templatePageAudit));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} transition tests`);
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
