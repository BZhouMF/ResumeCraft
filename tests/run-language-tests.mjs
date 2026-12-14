// D9 端到端回归：语言能力板块的数据、表单、预览、栏目顺序、持久化与中英文/窄屏
// 运行：node tests/run-language-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-language-tests-')));
const shotDir = join(projectRoot, 'test-img', '语言能力');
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
  fullname: '语言能力测试', age: '', politicalStatus: '', phone: '13800138000', email: 'lang@example.com', jobIntention: '前端开发',
  address: '', website: '', avatar: null,
  education: [{ school: '测试大学', major: '计算机科学与技术', start: '2020-09', end: '2024-06' }],
  experience: [{ company: '测试公司', position: '前端实习生', start: '2023-07', end: '2023-12', description: '参与组件库开发，交付 3 个通用组件。' }],
  projects: [{ name: '课程表应用', role: '独立开发', start: '2023-03', end: '2023-06', description: '用 Vue 3 实现课程导入与周视图，服务 200 名同学。' }],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [],
  languages: [
    { name: '英语', level: 'CET-6', certificate: '580' },
    { name: '日语', level: 'N2', certificate: '120' }
  ],
  skills: 'JavaScript, Vue', honors: '', certificates: '', selfIntro: '关注前端工程化与用户体验。'
}, overrides);
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'lang-1',
  manuscripts: [
    {
      id: 'lang-1', name: '语言能力测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData()
    },
    {
      id: 'lang-2', name: '语言能力对照稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData({ fullname: '语言能力对照', languages: [], skills: '' })
    },
    {
      id: 'lang-3', name: '多语言能力测试稿', templateId: '6',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: baseData({
        fullname: '多语言能力测试',
        languages: [
          { name: '英语', level: 'CET-6', certificate: '580' },
          { name: '日语', level: 'N2', certificate: '120' },
          { name: '法语', level: 'B2', certificate: 'DELF B2' },
          { name: '德语', level: 'B1', certificate: 'Goethe B1' },
          { name: '西班牙语', level: 'A2', certificate: 'DELE A2' },
          { name: '韩语', level: 'TOPIK 4', certificate: 'TOPIK 4' },
          { name: '俄语', level: 'B1', certificate: 'TORFL-1' },
          { name: '意大利语', level: 'A2', certificate: 'CILS A2' },
          { name: '葡萄牙语', level: 'A1', certificate: 'CAPLE A1' },
          { name: '粤语', level: '母语', certificate: '' }
        ]
      })
    }
  ]
};
const fixturePath = join(profileDir, 'language-fixture.json');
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

async function languageState() {
  return evaluate(`(function () {
    var section = document.querySelector('[data-resume-section="languages"]');
    var items = Array.from(document.querySelectorAll('.language-item'));
    var active = document.activeElement;
    return {
      hasSection: Boolean(section),
      sectionText: section ? section.textContent.replace(/\\s+/g, ' ').trim() : '',
      previewText: document.querySelector('#preview-canvas') ? document.querySelector('#preview-canvas').textContent.replace(/\\s+/g, ' ').trim() : '',
      formCount: items.length,
      values: items.map(function (item) {
        return {
          name: item.querySelector('.language-name') ? item.querySelector('.language-name').value : '',
          level: item.querySelector('.language-level') ? item.querySelector('.language-level').value : '',
          certificate: item.querySelector('.language-certificate') ? item.querySelector('.language-certificate').value : ''
        };
      }),
      formText: items.map(function (item) { return item.textContent.replace(/\\s+/g, ' ').trim(); }).join(' | '),
      focused: active && active.className ? String(active.className) : '',
      orderKeys: Array.from(document.querySelectorAll('#order-list .order-item')).map(function (el) {
        return el.getAttribute('data-order-key');
      }),
      mainSections: Array.from(document.querySelectorAll('#preview-canvas [data-slot="main"] [data-resume-section]')).map(function (el) {
        return el.getAttribute('data-resume-section');
      })
    };
  })()`, false);
}

async function exportDraft() {
  return evaluate(`(function () {
    return new Promise(function (resolve) {
      if (!window.__langExportHooked) {
        window.__langExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__langCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__langCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__langCapturedDraft || Date.now() - started > 8000) { resolve(window.__langCapturedDraft); return; }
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
    Object.keys(window.ResumeTemplates || {}).forEach(function (id) {
      var layout = window.ResumeTemplates[id].layout || {};
      if ((layout.main || []).indexOf('languages') === -1) missing.push(id);
    });
    return { total: Object.keys(window.ResumeTemplates || {}).length, missing: missing };
  })()`, false);
  record('14 套模板都在主栏声明语言能力板块',
    templateAudit.total === 14 && templateAudit.missing.length === 0,
    JSON.stringify(templateAudit));

  const initial = await languageState();
  record('导入含语言稿后表单和预览恢复两条语言',
    initial.hasSection && initial.formCount === 2 &&
    initial.previewText.indexOf('语言能力') !== -1 &&
    initial.previewText.indexOf('英语') !== -1 && initial.previewText.indexOf('CET-6') !== -1 &&
    initial.previewText.indexOf('580') !== -1 && initial.previewText.indexOf('日语') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('language-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(700);
  await screenshot('01-语言能力表单.png');

  await evaluate(`document.getElementById('add-language').click(); true`, false);
  await sleep(300);
  const added = await languageState();
  record('「添加语言」创建空白条目且不立即输出到预览',
    added.formCount === 3 && added.values[2].name === '' &&
    added.previewText.indexOf('法语') === -1, JSON.stringify(added));

  await evaluate(`(function () {
    var items = document.querySelectorAll('.language-item');
    var item = items[items.length - 1];
    item.querySelector('.language-name').value = '法语';
    item.querySelector('.language-level').value = 'B2';
    item.querySelector('.language-certificate').value = 'DELF B2';
    item.querySelector('.language-certificate').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const filled = await languageState();
  record('填写语言、等级和证书后预览同步新增一条',
    filled.formCount === 3 && filled.previewText.indexOf('法语') !== -1 &&
    filled.previewText.indexOf('B2') !== -1 && filled.previewText.indexOf('DELF B2') !== -1,
    JSON.stringify(filled));

  await evaluate(`document.getElementById('add-language').click(); true`, false);
  await sleep(250);
  const draftText = await exportDraft();
  const draft = JSON.parse(draftText || '{}');
  const exported = (draft.manuscripts || []).filter((item) => item.name === '语言能力测试稿')[0];
  record('空白语言条目不会写入导出 JSON',
    Boolean(exported) && Array.isArray(exported.data.languages) &&
    exported.data.languages.length === 3 &&
    exported.data.languages[2].name === '法语' &&
    exported.data.languages[2].level === 'B2',
    JSON.stringify(exported && exported.data.languages));

  await evaluate(`document.getElementById('order-settings-btn').click(); true`, false);
  await sleep(180);
  const orderOpen = await languageState();
  record('栏目顺序面板包含「语言能力」',
    orderOpen.orderKeys.indexOf('languages') !== -1, orderOpen.orderKeys.join(','));

  await evaluate(`(function () {
    var list = document.getElementById('order-list');
    var from = list.querySelector('[data-order-key="languages"]');
    var to = list.querySelector('[data-order-key="education"]');
    if (!from || !to) return false;
    var dt = new DataTransfer();
    from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    var rect = to.getBoundingClientRect();
    to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    from.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return true;
  })()`, false);
  await sleep(700);
  const reordered = await languageState();
  record('把语言能力拖到首位后预览主栏同步换序',
    reordered.mainSections[0] === 'languages', reordered.mainSections.join(','));
  const orderDraft = JSON.parse(await exportDraft() || '{}');
  const orderEntry = (orderDraft.manuscripts || []).filter((item) => item.name === '语言能力测试稿')[0];
  record('栏目顺序和语言数据一起写入导出 JSON',
    Boolean(orderEntry) && orderEntry.data.sectionOrder[0] === 'languages' &&
    orderEntry.data.sectionOrder.length === 15,
    JSON.stringify(orderEntry && orderEntry.data.sectionOrder));

  await evaluate(`document.querySelector('#order-popover [data-close="order-popover"]') ? document.querySelector('#order-popover [data-close="order-popover"]').click() : document.getElementById('order-settings-btn').click(); true`, false);
  await sleep(150);

  await switchTo('语言能力对照稿');
  await sleep(900);
  const other = await languageState();
  await switchTo('语言能力测试稿');
  await sleep(900);
  const back = await languageState();
  record('没有语言数据的稿件不显示空板块，切回后恢复',
    !other.hasSection && other.formCount === 0 &&
    back.hasSection && back.formCount === 3 && back.previewText.indexOf('法语') !== -1,
    JSON.stringify({ other, back }));

  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await languageState();
  record('英文界面语言板块与表单标签同步翻译',
    english.previewText.indexOf('Languages') !== -1 &&
    english.formText.indexOf('Language') !== -1,
    JSON.stringify(english));
  await evaluate(`document.getElementById('language-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('03-英文语言能力.png');

  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);

  await evaluate(`(function () {
    var first = document.querySelector('.language-name');
    if (first) {
      first.blur();
      first.focus();
      first.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    }
    return true;
  })()`, false);
  await sleep(350);
  const focused = await evaluate(`(function () {
    var active = document.activeElement;
    var blocks = Array.from(document.querySelectorAll('[data-resume-section="languages"]'));
    return {
      class: active && active.className ? String(active.className) : '',
      flash: blocks.some(function (block) { return block.classList.contains('preview-locate-flash'); }),
      formFlash: document.querySelectorAll('#form-panel .form-locate-flash').length,
      groups: blocks.map(function (block) {
        return {
          id: block.getAttribute('data-resume-block'),
          group: block.getAttribute('data-resume-group'),
          flash: block.classList.contains('preview-locate-flash')
        };
      })
    };
  })()`, false);
  record('聚焦语言字段时预览板块高亮定位',
    focused.class.indexOf('language-name') !== -1 && focused.flash,
    JSON.stringify(focused));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('.language-item');
    var rect = card ? card.getBoundingClientRect() : null;
    return {
      scrollWidth: document.documentElement.scrollWidth,
      cardLeft: rect ? Math.round(rect.left) : null,
      cardRight: rect ? Math.round(rect.right) : null,
      cardHeight: rect ? Math.round(rect.height) : null
    };
  })()`, false);
  record('390px 窄屏语言卡片不横向溢出',
    mobile.scrollWidth <= 390 && mobile.cardLeft >= 0 && mobile.cardRight <= 390,
    JSON.stringify(mobile));
  await evaluate(`document.getElementById('language-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  await screenshot('04-移动端语言能力.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('02-语言能力预览.png');

  await switchTo('多语言能力测试稿');
  await sleep(900);
  await evaluate(`document.getElementById('language-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('05-多语言紧凑.png');

  const templatePageAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(fixture.manuscripts[2].data)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('10 条语言在 14 套模板均保持单页且无排版警告',
    templatePageAudit.length === 14 && templatePageAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(templatePageAudit));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} language tests`);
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
