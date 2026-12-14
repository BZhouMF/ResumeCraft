// D14 自定义栏目回归：标题 + 多行文本、所有标准栏目之后输出，
// 覆盖表单增删/排序/隐藏、导出、快照、切稿、撤销、英文、390px 与 14 套模板。
// 运行：node tests/run-custom-section-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-custom-section-')));
const shotDir = join(projectRoot, 'test-img', '自定义栏目');
const port = 20000 + Math.floor(Math.random() * 40000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
mkdirSync(shotDir, { recursive: true });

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
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await sleep(250);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
}

async function createBlank(name) {
  await evaluate(`(async function () {
    var trigger = document.getElementById('app-shell').classList.contains('hidden')
      ? document.getElementById('welcome-create-btn')
      : document.getElementById('new-manuscript-btn');
    trigger.click();
    await new Promise(function (resolve) { setTimeout(resolve, 220); });
    var name = document.getElementById('manuscript-name-input');
    name.value = ${JSON.stringify(name)};
    name.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);
}

async function setField(id, value) {
  await evaluate(`(function () {
    var input = document.getElementById(${JSON.stringify(id)});
    if (!input) return false;
    input.value = ${JSON.stringify(value)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
}

async function setCustomField(index, selector, value) {
  return evaluate(`(function () {
    var input = document.querySelectorAll('#custom-section-container .custom-section-item')[${index}];
    var field = input ? input.querySelector(${JSON.stringify(selector)}) : null;
    if (!field) return false;
    field.value = ${JSON.stringify(value)};
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
}

async function setLanguage(lang) {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="${lang}"]').click(); true`, false);
  await sleep(650);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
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
  await sleep(1100);
  return clicked;
}

async function customSectionText() {
  return evaluate(`(function () {
    return Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="customSections"]'))
      .map(function (el) { return el.textContent; }).join('\\n')
      .replace(/\\s+/g, ' ');
  })()`, false);
}

async function customTitles() {
  return evaluate(`(function () {
    return Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="customSections"][data-resume-type="section"]'))
      .map(function (el) { return el.textContent.trim(); });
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
  await sleep(900);
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);

  await createBlank('自定义栏目测试');

  const initial = await evaluate(`(function () {
    return {
      card: Boolean(document.querySelector('#form-panel #add-custom-section')),
      prototypeGone: !document.getElementById('custom-section-prototype'),
      count: document.querySelectorAll('#custom-section-container .custom-section-item').length,
      displayToggles: document.querySelectorAll('[id^="display-section-"]').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('表单出现自定义栏目卡片且默认不输出',
    initial.card && initial.prototypeGone && initial.count === 0 && initial.preview.indexOf('自定义栏目') === -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('add-custom-section').click(); true`, false);
  await sleep(650);
  const added = await evaluate(`(function () {
    var item = document.querySelector('#custom-section-container .custom-section-item');
    var grid = item ? item.querySelector('.grid') : null;
    var title = item ? item.querySelector('.custom-section-title') : null;
    var content = item ? item.querySelector('.custom-section-content') : null;
    var titleBox = title ? title.getBoundingClientRect() : null;
    var contentBox = content ? content.getBoundingClientRect() : null;
    var visibility = item ? item.querySelector('.entry-visibility') : null;
    return {
      count: document.querySelectorAll('#custom-section-container .custom-section-item').length,
      kind: item ? item.getAttribute('data-entry-kind') : '',
      labels: item ? Array.from(item.querySelectorAll('label')).map(function (label) { return label.textContent.trim(); }) : [],
      fields: item ? Array.from(item.querySelectorAll('input, textarea')).map(function (field) { return field.className; }) : [],
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      sideBySide: Boolean(titleBox && contentBox && Math.abs(titleBox.top - contentBox.top) <= 4 &&
        contentBox.left >= titleBox.right - 1 && titleBox.width > 100 && contentBox.width > 100),
      tools: Boolean(item && item.querySelector('.entry-tools')),
      hideText: visibility ? visibility.textContent.trim() : ''
    };
  })()`, false);
  record('点击添加后出现带工具条的自定义栏目条目',
    added.count === 1 && added.kind === 'customSections' && added.cols === 2 && added.sideBySide && added.tools &&
      added.labels.join(',') === '栏目标题,栏目内容' && added.hideText === '隐藏',
    JSON.stringify(added));

  await setCustomField(0, '.custom-section-title', '行业资质');
  await setCustomField(0, '.custom-section-content', '注册安全工程师（2023）\n一级建造师（2022）\n- 安全生产管理培训 12 学时');
  await setField('self-intro', '善于推动跨团队协作，能把复杂问题拆成可执行计划。');
  await sleep(1100);

  const rendered = await evaluate(`(function () {
    var blocks = Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="customSections"]'));
    var allSections = Array.from(document.querySelectorAll('#preview-canvas [data-resume-section]'))
      .map(function (el) { return el.getAttribute('data-resume-section'); });
    return {
      text: blocks.map(function (el) { return el.textContent; }).join('\\n').replace(/\\s+/g, ' '),
      titles: Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="customSections"][data-resume-type="section"]'))
        .map(function (el) { return el.textContent.trim(); }),
      paragraphs: document.querySelectorAll('#preview-canvas [data-resume-section="customSections"][data-resume-type="paragraph"]').length,
      bullets: document.querySelectorAll('#preview-canvas [data-resume-section="customSections"][data-resume-type="bullet"]').length,
      selfBeforeCustom: allSections.indexOf('selfIntro') !== -1 &&
        allSections.indexOf('selfIntro') < allSections.lastIndexOf('customSections')
    };
  })()`, false);
  record('自定义栏目排在标准栏目之后并按行输出',
    rendered.text.indexOf('行业资质') !== -1 &&
      rendered.text.indexOf('注册安全工程师（2023）') !== -1 &&
      rendered.text.indexOf('一级建造师（2022）') !== -1 &&
      rendered.text.indexOf('安全生产管理培训 12 学时') !== -1 &&
      rendered.titles.join(',') === '行业资质' &&
      rendered.paragraphs === 2 && rendered.bullets === 1 && rendered.selfBeforeCustom,
    JSON.stringify(rendered));

  await evaluate(`document.querySelector('#custom-section-container .custom-section-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(450);
  await screenshot('01-表单与预览.png');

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
  let draft = {};
  try { draft = JSON.parse(exported || '{}'); } catch {}
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const activeDraft = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const exportedSections = (activeDraft && activeDraft.data && activeDraft.data.customSections) || [];
  record('导出 JSON 保留自定义栏目标题与多行内容',
    exportedSections.length === 1 &&
      exportedSections[0].title === '行业资质' &&
      exportedSections[0].content === '注册安全工程师（2023）\n一级建造师（2022）\n- 安全生产管理培训 12 学时',
    JSON.stringify(exportedSections));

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
    return active && active.data ? active.data.customSections : null;
  })()`, false);
  record('自动保存快照保留自定义栏目',
    Array.isArray(autosave) && autosave.length === 1 &&
      autosave[0].title === '行业资质' &&
      autosave[0].content.indexOf('一级建造师') !== -1,
    JSON.stringify(autosave));
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);

  await createBlank('自定义栏目隔离稿');
  const other = await evaluate(`(function () {
    return {
      count: document.querySelectorAll('#custom-section-container .custom-section-item').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  const backClicked = await clickManuscript('自定义栏目测试');
  const back = await evaluate(`(function () {
    var item = document.querySelector('#custom-section-container .custom-section-item');
    return {
      title: item ? item.querySelector('.custom-section-title').value : '',
      content: item ? item.querySelector('.custom-section-content').value : '',
      count: document.querySelectorAll('#custom-section-container .custom-section-item').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('切换稿件不串自定义栏目，切回后恢复',
    other.count === 0 && other.preview.indexOf('行业资质') === -1 &&
      backClicked && back.count === 1 && back.title === '行业资质' &&
      back.content.indexOf('一级建造师') !== -1 && back.preview.indexOf('行业资质') !== -1,
    JSON.stringify({ other: { count: other.count }, back }));

  await setCustomField(0, '.custom-section-title', '行业资质（更新）');
  await sleep(950);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(950);
  const undone = await evaluate(`document.querySelector('#custom-section-container .custom-section-title').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(950);
  const redone = await evaluate(`document.querySelector('#custom-section-container .custom-section-title').value`, false);
  record('撤销/重做保留自定义栏目字段',
    undone === '行业资质' && redone === '行业资质（更新）',
    JSON.stringify({ undone, redone }));

  await evaluate(`document.getElementById('add-custom-section').click(); true`, false);
  await sleep(500);
  await setCustomField(1, '.custom-section-title', '教学成果');
  await setCustomField(1, '.custom-section-content', '指导学生获省级竞赛一等奖（2025）');
  await sleep(900);
  await evaluate(`document.querySelectorAll('#custom-section-container .custom-section-item')[1].querySelector('.entry-move-up').click(); true`, false);
  await sleep(950);
  const orderedTitles = await customTitles();
  record('自定义栏目可用条目工具条调整先后顺序',
    orderedTitles.join(',') === '教学成果,行业资质（更新）',
    JSON.stringify(orderedTitles));

  await evaluate(`document.querySelector('#custom-section-container .custom-section-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(450);
  await screenshot('02-两条栏目与排序.png');

  const hidden = await evaluate(`(function () {
    var item = document.querySelector('#custom-section-container .custom-section-item');
    var button = item.querySelector('.entry-visibility');
    button.click();
    return {
      text: button.textContent.trim(),
      pressed: button.getAttribute('aria-pressed')
    };
  })()`, false);
  await sleep(950);
  const hiddenText = await customSectionText();
  record('单条自定义栏目可隐藏，隐藏后不进入预览',
    hidden.text === '取消隐藏' && hidden.pressed === 'true' &&
      hiddenText.indexOf('教学成果') === -1 && hiddenText.indexOf('行业资质（更新）') !== -1,
    JSON.stringify({ hidden, hiddenText }));

  await evaluate(`document.querySelector('#custom-section-container .custom-section-item .entry-visibility').click(); true`, false);
  await sleep(950);
  const shownText = await customSectionText();
  record('取消隐藏后自定义栏目恢复输出',
    shownText.indexOf('教学成果') !== -1 && shownText.indexOf('行业资质（更新）') !== -1,
    shownText);

  await setLanguage('en');
  const english = await evaluate(`(function () {
    var item = document.querySelector('#custom-section-container .custom-section-item');
    var heading = Array.from(document.querySelectorAll('#form-panel h2'))
      .map(function (el) { return el.textContent.trim(); })
      .filter(function (text) { return text.indexOf('Custom sections') !== -1; })[0] || '';
    return {
      heading: heading,
      add: document.getElementById('add-custom-section').textContent.trim(),
      labels: item ? Array.from(item.querySelectorAll('label')).map(function (label) { return label.textContent.trim(); }) : [],
      hideText: item ? item.querySelector('.entry-visibility').textContent.trim() : ''
    };
  })()`, false);
  record('英文界面显示 Custom sections / Section title / Section content',
    english.heading === 'Custom sections (optional)' && english.add === 'Add custom section' &&
      english.labels.join(',') === 'Section title,Section content' &&
      (english.hideText === 'Hide' || english.hideText === 'Unhide'),
    JSON.stringify(english));
  await sleep(1800);
  await screenshot('03-英文自定义栏目.png');

  await setLanguage('zh');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(600);
  await evaluate(`document.querySelector('#custom-section-container .custom-section-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  const mobile = await evaluate(`(function () {
    var item = document.querySelector('#custom-section-container .custom-section-item');
    var grid = item ? item.querySelector('.grid') : null;
    return {
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      scrollWidth: document.documentElement.scrollWidth,
      width: item ? Math.round(item.getBoundingClientRect().width) : 0
    };
  })()`, false);
  record('390px 自定义栏目表单单列且不横向溢出',
    mobile.cols === 1 && mobile.scrollWidth <= 390 && mobile.width > 250,
    JSON.stringify(mobile));
  await screenshot('04-移动端自定义栏目.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(350);

  const templateResults = await evaluate(`(async function () {
    var data = {
      fullname: '自定义栏目测试',
      jobIntention: '产品经理',
      selfIntro: '善于跨团队协作。',
      customSections: [
        { title: '行业资质', content: '注册安全工程师（2023）\\n一级建造师（2022）' }
      ]
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      var mainSections = [];
      result.pages.forEach(function (page) {
        var mainSlot = page.querySelector('[data-slot="main"]');
        if (!mainSlot) return;
        Array.from(mainSlot.querySelectorAll('[data-resume-section]')).forEach(function (el) {
          mainSections.push(el.getAttribute('data-resume-section'));
        });
      });
      var lastMainSection = mainSections[mainSections.length - 1];
      out.push({
        id: id,
        pages: result.pages.length,
        hasTitle: text.indexOf('行业资质') !== -1,
        hasLine1: text.indexOf('注册安全工程师（2023）') !== -1,
        hasLine2: text.indexOf('一级建造师（2022）') !== -1,
        ordered: mainSections.indexOf('customSections') !== -1 && lastMainSection === 'customSections'
      });
    }
    return out;
  })()`, true);
  record('14 套模板都在标准栏目之后输出自定义栏目',
    templateResults.length === 14 && templateResults.every(function (item) {
      return item.hasTitle && item.hasLine1 && item.hasLine2 && item.ordered;
    }),
    JSON.stringify(templateResults.filter(function (item) {
      return !(item.hasTitle && item.hasLine1 && item.hasLine2 && item.ordered);
    })));

  const edgeCases = await evaluate(`(async function () {
    var hidden = await window.ResumeLayout.renderResume({
      templateId: '1',
      lang: 'zh',
      data: {
        fullname: '隐藏稿',
        customSections: [{ title: '不应出现', content: '隐藏内容', hidden: true }]
      }
    });
    var hiddenText = hidden.pages.map(function (page) { return page.textContent; }).join('\\n');
    var fallback = await window.ResumeLayout.renderResume({
      templateId: '1',
      lang: 'en',
      data: {
        fullname: 'English',
        customSections: [{ content: 'Registered Safety Engineer (2023)' }]
      }
    });
    var fallbackText = fallback.pages.map(function (page) { return page.textContent; }).join('\\n');
    var empty = await window.ResumeLayout.renderResume({
      templateId: '1',
      lang: 'zh',
      data: {
        fullname: '空稿',
        customSections: [{ title: '空栏目', content: '' }]
      }
    });
    var emptyText = empty.pages.map(function (page) { return page.textContent; }).join('\\n');
    return {
      hidden: hiddenText,
      fallback: fallbackText,
      empty: emptyText
    };
  })()`, true);
  record('隐藏或空内容不输出，空标题使用 Custom Section 兜底',
    edgeCases.hidden.indexOf('不应出现') === -1 && edgeCases.hidden.indexOf('隐藏内容') === -1 &&
      edgeCases.fallback.indexOf('Custom Section') !== -1 &&
      edgeCases.fallback.indexOf('Registered Safety Engineer (2023)') !== -1 &&
      edgeCases.empty.indexOf('空栏目') === -1,
    JSON.stringify(edgeCases));

  record('运行期间无 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));
} catch (error) {
  console.error(error);
  results.push({ name: '测试执行异常', ok: false });
} finally {
  try { socket && socket.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
}

const passed = results.filter((item) => item.ok).length;
console.log(`\n${passed}/${results.length} passed`);
if (passed !== results.length) process.exitCode = 1;
