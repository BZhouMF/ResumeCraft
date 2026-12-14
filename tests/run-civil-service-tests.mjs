// D18 体制内基本信息回归：籍贯、出生年月、民族为可选字段，合并为联系方式区的一行。
// 运行：node tests/run-civil-service-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-civil-service-')));
const shotDir = join(projectRoot, 'test-img', '体制内信息');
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

async function setLanguage(lang) {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="${lang}"]').click(); true`, false);
  await sleep(600);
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

  await createBlank('体制内信息测试');

  const initial = await evaluate(`(function () {
    var grid = document.querySelector('#civil-service-grid');
    return {
      fields: ['native-place', 'birth-date', 'ethnicity'].every(function (id) {
        return Boolean(document.getElementById(id));
      }),
      labels: Array.from(document.querySelectorAll('#civil-service-grid .job-preference-field > span')).map(function (span) {
        return span.textContent.trim();
      }),
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      civilToggle: Boolean(document.getElementById('display-civil-service')),
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('表单出现三项体制内信息且默认不输出',
    initial.fields && initial.labels.join(',') === '籍贯,出生年月,民族' &&
      initial.cols === 3 && initial.civilToggle && initial.preview.indexOf('籍贯') === -1,
    JSON.stringify(initial));

  const picker = await evaluate(`(function () {
    var input = document.getElementById('birth-date');
    input.click();
    var popover = document.getElementById('date-popover');
    return {
      readonly: input.readOnly,
      visible: !popover.classList.contains('hidden'),
      hasYear: document.getElementById('date-popover-year').options.length > 20,
      hasMonth: document.getElementById('date-popover-month').options.length === 13,
      presentHidden: document.getElementById('date-popover-present').classList.contains('hidden')
    };
  })()`, false);
  await evaluate(`(function () {
    document.getElementById('date-popover-year').value = '1998';
    document.getElementById('date-popover-month').value = '05';
    document.getElementById('date-popover-apply').click();
    return true;
  })()`, false);
  await sleep(350);
  const birthValue = await evaluate(`document.getElementById('birth-date').value`, false);
  record('出生年月使用只读年月选择器且不显示至今',
    picker.readonly && picker.visible && picker.hasYear && picker.hasMonth && picker.presentHidden &&
      birthValue === '1998-05',
    JSON.stringify({ picker, birthValue }));

  await setField('fullname', '林知远');
  await setField('job-intention', '前端开发工程师');
  await setField('native-place', '四川成都');
  await setField('ethnicity', '汉族');
  await sleep(950);

  const filled = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return {
      contact: contact ? contact.textContent.replace(/\\s+/g, '') : '',
      pages: document.querySelectorAll('#preview-canvas [data-page-num]').length,
      warnings: document.querySelectorAll('#preview-canvas .resume-warning').length
    };
  })()`, false);
  record('三项填写后合并为一行体制内信息',
    filled.contact.indexOf('籍贯：四川成都·出生年月：1998-05·民族：汉族') !== -1 &&
      filled.pages === 1 && filled.warnings === 0,
    JSON.stringify(filled));
  await sleep(2400);
  await screenshot('01-表单与预览.png');

  await setField('birth-date', '');
  await setField('ethnicity', '');
  await sleep(700);
  const partial = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return contact ? contact.textContent.replace(/\\s+/g, '') : '';
  })()`, false);
  record('只填籍贯时不留空分隔符',
    partial.indexOf('籍贯：四川成都') !== -1 && partial.indexOf('籍贯：四川成都·') === -1,
    partial);

  await setField('native-place', '');
  await sleep(700);
  const empty = await evaluate(`document.getElementById('preview-canvas').textContent`, false);
  record('三项全空时预览不输出体制内信息', empty.indexOf('籍贯：') === -1, empty.slice(0, 80));

  await setField('native-place', '四川成都');
  await setField('birth-date', '1998-05');
  await setField('ethnicity', '汉族');
  await sleep(750);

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
  const exportedData = activeDraft && activeDraft.data ? activeDraft.data : {};
  record('导出 JSON 保留三项体制内信息',
    exportedData.nativePlace === '四川成都' && exportedData.birthDate === '1998-05' && exportedData.ethnicity === '汉族',
    JSON.stringify({ nativePlace: exportedData.nativePlace, birthDate: exportedData.birthDate, ethnicity: exportedData.ethnicity }));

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
    return active && active.data ? {
      nativePlace: active.data.nativePlace,
      birthDate: active.data.birthDate,
      ethnicity: active.data.ethnicity
    } : null;
  })()`, false);
  record('自动保存快照保留三项体制内信息',
    autosave && autosave.nativePlace === '四川成都' && autosave.birthDate === '1998-05' && autosave.ethnicity === '汉族',
    JSON.stringify(autosave));
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);

  await createBlank('体制内信息隔离稿');
  const other = await evaluate(`(function () {
    return {
      native: document.getElementById('native-place').value,
      birth: document.getElementById('birth-date').value,
      ethnicity: document.getElementById('ethnicity').value,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  const backClicked = await clickManuscript('体制内信息测试');
  const back = await evaluate(`(function () {
    return {
      native: document.getElementById('native-place').value,
      birth: document.getElementById('birth-date').value,
      ethnicity: document.getElementById('ethnicity').value,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('切换稿件不串体制内信息，切回后恢复',
    other.native === '' && other.birth === '' && other.ethnicity === '' && other.preview.indexOf('籍贯：') === -1 &&
      backClicked && back.native === '四川成都' && back.birth === '1998-05' && back.ethnicity === '汉族' &&
      back.preview.indexOf('籍贯：四川成都') !== -1,
    JSON.stringify({ other, back }));

  await setField('native-place', '重庆');
  await sleep(800);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(900);
  const undoneNative = await evaluate(`document.getElementById('native-place').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(900);
  const redoneNative = await evaluate(`document.getElementById('native-place').value`, false);
  record('撤销/重做保留体制内信息字段',
    undoneNative === '四川成都' && redoneNative === '重庆',
    JSON.stringify({ undoneNative, redoneNative }));
  await setField('native-place', '四川成都');
  await sleep(500);

  await evaluate(`(function () {
    var panel = document.getElementById('display-popover');
    if (panel.classList.contains('hidden')) document.getElementById('display-settings-btn').click();
    document.getElementById('form-scroll').scrollTop = 0;
    return !panel.classList.contains('hidden');
  })()`, false);
  await sleep(300);
  await evaluate(`(function () {
    var box = document.getElementById('display-civil-service');
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  const hidden = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return {
      checked: document.getElementById('display-civil-service').checked,
      summary: document.getElementById('display-summary').textContent.trim(),
      contact: contact ? contact.textContent.replace(/\\s+/g, '') : ''
    };
  })()`, false);
  record('关闭投递显示后预览隐藏整行',
    hidden.checked === false && hidden.contact.indexOf('籍贯：') === -1 && hidden.summary === '已隐藏 1 项',
    JSON.stringify(hidden));
  await sleep(400);
  await screenshot('04-隐藏体制内信息.png');

  await evaluate(`(function () {
    var box = document.getElementById('display-civil-service');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  const shown = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return contact ? contact.textContent.replace(/\\s+/g, '') : '';
  })()`, false);
  record('重新打开投递显示后整行恢复',
    shown.indexOf('籍贯：四川成都·出生年月：1998-05·民族：汉族') !== -1,
    shown);

  await setLanguage('en');
  await setField('native-place', 'Sichuan, Chengdu');
  await setField('ethnicity', 'Han');
  await sleep(900);
  const english = await evaluate(`(function () {
    return {
      labels: Array.from(document.querySelectorAll('#civil-service-grid .job-preference-field > span')).map(function (span) {
        return span.textContent.trim();
      }),
      placeholder: document.getElementById('native-place').getAttribute('placeholder'),
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, '')
    };
  })()`, false);
  record('英文界面翻译表单并输出 Native place',
    english.labels.join(',') === 'Native place,Date of birth,Ethnicity' &&
      english.placeholder === 'e.g. Sichuan, Chengdu' &&
      english.preview.indexOf('Nativeplace:Sichuan,Chengdu·Dateofbirth:1998-05·Ethnicity:Han') !== -1,
    JSON.stringify(english));
  await sleep(2200);
  await screenshot('02-英文体制内信息.png');

  await setLanguage('zh');
  await setField('native-place', '四川成都');
  await setField('ethnicity', '汉族');
  await sleep(800);
  const templateLayouts = await evaluate(`(async function () {
    var data = {
      fullname: '林知远',
      jobIntention: '前端开发工程师',
      phone: '13800000000',
      email: 'lin@example.com',
      nativePlace: '四川成都',
      birthDate: '1998-05',
      ethnicity: '汉族'
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      out.push({
        id: id,
        pages: result.pages.length,
        warnings: (result.warnings || []).length,
        hasCivil: text.indexOf('籍贯：四川成都 · 出生年月：1998-05 · 民族：汉族') !== -1
      });
    }
    return out;
  })()`, true);
  record('14 套模板均 1 页并输出体制内信息',
    templateLayouts.length === 14 && templateLayouts.every(function (item) {
      return item.pages === 1 && item.warnings === 0 && item.hasCivil;
    }),
    JSON.stringify(templateLayouts.filter(function (item) { return item.pages !== 1 || item.warnings !== 0 || !item.hasCivil; })));

  const templateHidden = await evaluate(`(async function () {
    var data = {
      fullname: '林知远',
      jobIntention: '前端开发工程师',
      phone: '13800000000',
      nativePlace: '四川成都',
      birthDate: '1998-05',
      ethnicity: '汉族',
      display: { civilService: false }
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      out.push({ id: id, hasCivil: text.indexOf('籍贯：') !== -1 });
    }
    return out;
  })()`, true);
  record('关闭投递显示时 14 套模板都不输出该行',
    templateHidden.length === 14 && templateHidden.every(function (item) { return item.hasCivil === false; }),
    JSON.stringify(templateHidden.filter(function (item) { return item.hasCivil; })));

  const oldDraft = await evaluate(`(async function () {
    var result = await window.ResumeLayout.renderResume({
      templateId: '1',
      lang: 'zh',
      data: { fullname: '旧稿', phone: '13800000000', jobIntention: '前端开发工程师' }
    });
    var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
    return { pages: result.pages.length, warnings: (result.warnings || []).length, hasCivil: text.indexOf('籍贯：') !== -1 };
  })()`, true);
  record('旧稿缺少三项字段时不输出空行',
    oldDraft.pages === 1 && oldDraft.warnings === 0 && oldDraft.hasCivil === false,
    JSON.stringify(oldDraft));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  await evaluate(`document.getElementById('native-place').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(300);
  const mobile = await evaluate(`(function () {
    var grid = document.querySelector('#civil-service-grid');
    var fields = Array.from(document.querySelectorAll('#civil-service-grid .job-preference-field'));
    var rects = fields.map(function (field) { return field.getBoundingClientRect(); });
    return {
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      stacked: rects.length === 3 && rects[0].bottom <= rects[1].top + 1 && rects[1].bottom <= rects[2].top + 1,
      width: Math.round(rects[0].width),
      scrollWidth: document.documentElement.scrollWidth
    };
  })()`, false);
  record('390px 体制内信息改为单列且不横向溢出',
    mobile.cols === 1 && mobile.stacked && mobile.width > 200 && mobile.scrollWidth <= 390,
    JSON.stringify(mobile));
  await screenshot('03-移动端体制内信息.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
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
