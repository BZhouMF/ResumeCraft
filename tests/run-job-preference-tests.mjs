// D12 求职期望回归：期望城市、期望薪资、到岗时间为可选字段，合并为联系方式区的一行。
// 运行：node tests/run-job-preference-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-job-preference-')));
const shotDir = join(projectRoot, 'test-img', '求职期望');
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

  await createBlank('求职期望测试');

  const initial = await evaluate(`(function () {
    var grid = document.querySelector('#job-preference-grid');
    return {
      fields: ['expected-city', 'expected-salary', 'available-from'].every(function (id) {
        return Boolean(document.getElementById(id));
      }),
      labels: Array.from(document.querySelectorAll('#job-preference-grid .job-preference-field > span')).map(function (span) {
        return span.textContent.trim();
      }),
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('表单出现三项求职期望且默认不输出',
    initial.fields && initial.labels.join(',') === '期望城市,期望薪资,到岗时间' &&
      initial.cols === 3 && initial.preview.indexOf('求职期望') === -1,
    JSON.stringify(initial));

  await setField('fullname', '林知远');
  await setField('job-intention', '前端开发工程师');
  await setField('expected-city', '成都');
  await setField('expected-salary', '15-20K');
  await setField('available-from', '一个月内');
  await sleep(950);

  const filled = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return {
      contact: contact ? contact.textContent.replace(/\\s+/g, '') : '',
      pages: document.querySelectorAll('#preview-canvas [data-page-num]').length,
      warnings: document.querySelectorAll('#preview-canvas .resume-warning').length
    };
  })()`, false);
  record('三项填写后合并为一行求职期望',
    filled.contact.indexOf('求职期望：成都·15-20K·一个月内') !== -1 &&
      filled.pages === 1 && filled.warnings === 0,
    JSON.stringify(filled));
  await sleep(2400);
  await screenshot('01-表单与预览.png');

  await setField('expected-salary', '');
  await setField('available-from', '');
  await sleep(700);
  const partial = await evaluate(`(function () {
    var contact = document.querySelector('#preview-canvas [data-resume-section="contact"]');
    return contact ? contact.textContent.replace(/\\s+/g, '') : '';
  })()`, false);
  record('只填城市时不留空分隔符',
    partial.indexOf('求职期望：成都') !== -1 && partial.indexOf('求职期望：成都·') === -1,
    partial);

  await setField('expected-city', '');
  await sleep(700);
  const empty = await evaluate(`document.getElementById('preview-canvas').textContent`, false);
  record('三项全空时预览不输出求职期望', empty.indexOf('求职期望') === -1, empty.slice(0, 80));

  await setField('expected-city', '成都');
  await setField('expected-salary', '15-20K');
  await setField('available-from', '一个月内');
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
  record('导出 JSON 保留三项求职期望',
    exportedData.expectedCity === '成都' && exportedData.expectedSalary === '15-20K' && exportedData.availableFrom === '一个月内',
    JSON.stringify({ expectedCity: exportedData.expectedCity, expectedSalary: exportedData.expectedSalary, availableFrom: exportedData.availableFrom }));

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
      expectedCity: active.data.expectedCity,
      expectedSalary: active.data.expectedSalary,
      availableFrom: active.data.availableFrom
    } : null;
  })()`, false);
  record('自动保存快照保留三项求职期望',
    autosave && autosave.expectedCity === '成都' && autosave.expectedSalary === '15-20K' && autosave.availableFrom === '一个月内',
    JSON.stringify(autosave));

  await createBlank('求职期望隔离稿');
  const other = await evaluate(`(function () {
    return {
      city: document.getElementById('expected-city').value,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  const backClicked = await clickManuscript('求职期望测试');
  const back = await evaluate(`(function () {
    return {
      city: document.getElementById('expected-city').value,
      salary: document.getElementById('expected-salary').value,
      available: document.getElementById('available-from').value,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('切换稿件不串求职期望，切回后恢复',
    other.city === '' && other.preview.indexOf('求职期望') === -1 && backClicked &&
      back.city === '成都' && back.salary === '15-20K' && back.available === '一个月内' &&
      back.preview.indexOf('求职期望') !== -1,
    JSON.stringify({ other, back }));

  await setField('expected-city', '重庆');
  await sleep(800);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(900);
  const undoneCity = await evaluate(`document.getElementById('expected-city').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(900);
  const redoneCity = await evaluate(`document.getElementById('expected-city').value`, false);
  record('撤销/重做保留求职期望字段',
    undoneCity === '成都' && redoneCity === '重庆',
    JSON.stringify({ undoneCity, redoneCity }));

  await setLanguage('en');
  await setField('expected-city', 'Chengdu');
  await setField('expected-salary', '15-20K');
  await setField('available-from', 'within one month');
  await sleep(900);
  const english = await evaluate(`(function () {
    return {
      label: document.querySelector('#job-preference-grid .job-preference-field > span').textContent.trim(),
      placeholder: document.getElementById('expected-city').getAttribute('placeholder'),
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, '')
    };
  })()`, false);
  record('英文界面翻译表单并输出 Job preference',
    english.label === 'Preferred city' && english.placeholder === 'e.g. Chengdu' &&
      english.preview.indexOf('Jobpreference:Chengdu·15-20K·withinonemonth') !== -1,
    JSON.stringify(english));
  await screenshot('02-英文求职期望.png');

  await setLanguage('zh');
  await setField('expected-city', '成都');
  await setField('expected-salary', '15-20K');
  await setField('available-from', '一个月内');
  await sleep(800);
  const templateLayouts = await evaluate(`(async function () {
    var data = {
      fullname: '林知远',
      jobIntention: '前端开发工程师',
      phone: '13800000000',
      email: 'lin@example.com',
      address: '成都',
      expectedCity: '成都',
      expectedSalary: '15-20K',
      availableFrom: '一个月内'
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      out.push({
        id: id,
        pages: result.pages.length,
        warnings: (result.warnings || []).length,
        hasPreference: text.indexOf('求职期望：成都 · 15-20K · 一个月内') !== -1
      });
    }
    return out;
  })()`, true);
  record('14 套模板均 1 页并输出求职期望',
    templateLayouts.length === 14 && templateLayouts.every(function (item) {
      return item.pages === 1 && item.warnings === 0 && item.hasPreference;
    }),
    JSON.stringify(templateLayouts.filter(function (item) { return item.pages !== 1 || item.warnings !== 0 || !item.hasPreference; })));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  await evaluate(`document.getElementById('expected-city').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(300);
  const mobile = await evaluate(`(function () {
    var grid = document.querySelector('#job-preference-grid');
    var fields = Array.from(document.querySelectorAll('#job-preference-grid .job-preference-field'));
    var rects = fields.map(function (field) { return field.getBoundingClientRect(); });
    return {
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      stacked: rects.length === 3 && rects[0].bottom <= rects[1].top + 1 && rects[1].bottom <= rects[2].top + 1,
      width: Math.round(rects[0].width),
      scrollWidth: document.documentElement.scrollWidth
    };
  })()`, false);
  record('390px 求职期望改为单列且不横向溢出',
    mobile.cols === 1 && mobile.stacked && mobile.width > 200 && mobile.scrollWidth <= 390,
    JSON.stringify(mobile));
  await screenshot('03-移动端求职期望.png');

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
