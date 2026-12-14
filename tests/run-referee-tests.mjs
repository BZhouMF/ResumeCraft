// D13 推荐人回归：可选的可重复条目，默认不输出，可整块隐藏，中英文与 14 套模板一致。
// 运行：node tests/run-referee-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-referee-')));
const shotDir = join(projectRoot, 'test-img', '推荐人');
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

async function setRefereeField(selector, value) {
  await evaluate(`(function () {
    var input = document.querySelector(${JSON.stringify(selector)});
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

async function refereeText() {
  return evaluate(`(function () {
    return Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="referees"]'))
      .map(function (el) { return el.textContent; }).join('')
      .replace(/\\s+/g, '');
  })()`, false);
}

async function fillFullReferee() {
  await setRefereeField('.referee-name', '周敏');
  await setRefereeField('.referee-title', '技术总监');
  await setRefereeField('.referee-organization', '成都云栈科技有限公司');
  await setRefereeField('.referee-relationship', '前直属上级');
  await setRefereeField('.referee-phone', '13800001234');
  await setRefereeField('.referee-email', 'zhoumin@example.com');
  await setRefereeField('.referee-note', '工作日 19:00 后可电话联系');
  await sleep(950);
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

  await createBlank('推荐人测试');

  const initial = await evaluate(`(function () {
    return {
      card: Boolean(document.querySelector('#form-panel #add-referee')),
      prototypeGone: !document.getElementById('referee-prototype'),
      addButton: Boolean(document.getElementById('add-referee')),
      displayToggle: Boolean(document.getElementById('display-section-referees')),
      count: document.querySelectorAll('#form-panel .referee-item').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('表单出现推荐人卡片且默认不输出',
    initial.card && initial.prototypeGone && initial.addButton && initial.displayToggle &&
      initial.count === 0 && initial.preview.indexOf('推荐人') === -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('add-referee').click(); true`, false);
  await sleep(650);
  const added = await evaluate(`(function () {
    var item = document.querySelector('#referee-container .referee-item');
    var grid = item ? item.querySelector('.grid') : null;
    return {
      count: document.querySelectorAll('#referee-container .referee-item').length,
      kind: item ? item.getAttribute('data-entry-kind') : '',
      labels: item ? Array.from(item.querySelectorAll('label')).map(function (label) { return label.textContent.trim(); }) : [],
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      hasTools: Boolean(item && item.querySelector('.entry-tools'))
    };
  })()`, false);
  record('点击添加后出现三列推荐人条目',
    added.count === 1 && added.kind === 'referees' && added.cols === 3 && added.hasTools &&
      added.labels.join(',') === '姓名,职位,单位,与本人关系,电话,邮箱,备注（可选）',
    JSON.stringify(added));

  await setField('fullname', '林知远');
  await setField('job-intention', '前端开发工程师');
  await fillFullReferee();
  const filledText = await refereeText();
  record('推荐人完整信息输出为姓名、职务关系与联系方式',
    filledText.indexOf('推荐人') !== -1 && filledText.indexOf('周敏') !== -1 &&
      filledText.indexOf('技术总监·成都云栈科技有限公司·前直属上级') !== -1 &&
      filledText.indexOf('电话：13800001234·邮箱：zhoumin@example.com') !== -1 &&
      filledText.indexOf('备注：工作日19:00后可电话联系') !== -1,
    filledText);
  await sleep(2200);
  await evaluate(`document.querySelector('#referee-container .referee-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('01-表单与预览.png');

  await setRefereeField('.referee-organization', '');
  await setRefereeField('.referee-phone', '');
  await setRefereeField('.referee-email', '');
  await setRefereeField('.referee-note', '');
  await sleep(750);
  const partialText = await refereeText();
  record('推荐人可选字段留空时不留空分隔符',
    partialText.indexOf('周敏') !== -1 && partialText.indexOf('技术总监·前直属上级') !== -1 &&
      partialText.indexOf('电话：') === -1 && partialText.indexOf('邮箱：') === -1 &&
      partialText.indexOf('备注：') === -1 && partialText.indexOf('·电话') === -1,
    partialText);

  await fillFullReferee();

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
  const exportedReferees = (activeDraft && activeDraft.data && activeDraft.data.referees) || [];
  record('导出 JSON 保留推荐人全部字段',
    exportedReferees.length === 1 && exportedReferees[0].name === '周敏' &&
      exportedReferees[0].title === '技术总监' &&
      exportedReferees[0].organization === '成都云栈科技有限公司' &&
      exportedReferees[0].relationship === '前直属上级' &&
      exportedReferees[0].phone === '13800001234' &&
      exportedReferees[0].email === 'zhoumin@example.com' &&
      exportedReferees[0].note === '工作日 19:00 后可电话联系',
    JSON.stringify(exportedReferees));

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
    return active && active.data ? active.data.referees : null;
  })()`, false);
  record('自动保存快照保留推荐人',
    Array.isArray(autosave) && autosave.length === 1 && autosave[0].name === '周敏' &&
      autosave[0].organization === '成都云栈科技有限公司',
    JSON.stringify(autosave));
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);

  await createBlank('推荐人隔离稿');
  const other = await evaluate(`(function () {
    return {
      count: document.querySelectorAll('#referee-container .referee-item').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  const backClicked = await clickManuscript('推荐人测试');
  const back = await evaluate(`(function () {
    return {
      name: document.querySelector('#referee-container .referee-name') ? document.querySelector('#referee-container .referee-name').value : '',
      count: document.querySelectorAll('#referee-container .referee-item').length,
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('切换稿件不串推荐人，切回后恢复',
    other.count === 0 && other.preview.indexOf('推荐人') === -1 &&
      backClicked && back.count === 1 && back.name === '周敏' && back.preview.indexOf('周敏') !== -1,
    JSON.stringify({ other, back }));

  await setRefereeField('.referee-name', '周敏（更新）');
  await sleep(800);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(900);
  const undone = await evaluate(`document.querySelector('#referee-container .referee-name').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(900);
  const redone = await evaluate(`document.querySelector('#referee-container .referee-name').value`, false);
  record('撤销/重做保留推荐人字段',
    undone === '周敏' && redone === '周敏（更新）',
    JSON.stringify({ undone, redone }));
  await setRefereeField('.referee-name', '周敏');
  await sleep(500);

  const hiddenEntry = await evaluate(`(function () {
    var item = document.querySelector('#referee-container .referee-item');
    var button = item.querySelector('.entry-visibility');
    if (!button) return false;
    button.click();
    return true;
  })()`, false);
  await sleep(900);
  const hiddenText = await refereeText();
  record('单条推荐人可用条目工具条隐藏',
    hiddenEntry && hiddenText.indexOf('周敏') === -1,
    hiddenText);
  await evaluate(`(function () {
    var item = document.querySelector('#referee-container .referee-item');
    item.querySelector('.entry-visibility').click();
    return true;
  })()`, false);
  await sleep(900);
  const shownText = await refereeText();
  record('推荐人取消隐藏后恢复输出', shownText.indexOf('周敏') !== -1, shownText);

  await evaluate(`(function () {
    var panel = document.getElementById('display-popover');
    if (panel.classList.contains('hidden')) document.getElementById('display-settings-btn').click();
    document.getElementById('form-scroll').scrollTop = 0;
    return !panel.classList.contains('hidden');
  })()`, false);
  await sleep(300);
  await evaluate(`(function () {
    var box = document.getElementById('display-section-referees');
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  const hiddenSection = await evaluate(`(function () {
    return {
      checked: document.getElementById('display-section-referees').checked,
      summary: document.getElementById('display-summary').textContent.trim(),
      text: Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="referees"]'))
        .map(function (el) { return el.textContent; }).join('')
    };
  })()`, false);
  record('关闭投递显示后整块推荐人隐藏',
    hiddenSection.checked === false && hiddenSection.text.indexOf('推荐人') === -1 &&
      hiddenSection.summary === '已隐藏 1 项',
    JSON.stringify(hiddenSection));
  await sleep(1900);
  await screenshot('04-隐藏推荐人.png');

  await evaluate(`(function () {
    var box = document.getElementById('display-section-referees');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  const shownSection = await refereeText();
  record('重新打开投递显示后推荐人恢复', shownSection.indexOf('周敏') !== -1, shownSection);

  await evaluate(`document.getElementById('display-intl-btn').click(); true`, false);
  await sleep(900);
  const intl = await evaluate(`(function () {
    return {
      refs: document.getElementById('display-section-referees').checked,
      avatar: document.getElementById('display-avatar').checked,
      preview: Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="referees"]'))
        .map(function (el) { return el.textContent; }).join('')
    };
  })()`, false);
  record('国际投递预设同时隐藏推荐人',
    intl.refs === false && intl.avatar === false && intl.preview.indexOf('周敏') === -1,
    JSON.stringify(intl));
  await evaluate(`(function () {
    var box = document.getElementById('display-section-referees');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  await evaluate(`(function () {
    ['display-avatar', 'display-age', 'display-political', 'display-civil-service'].forEach(function (id) {
      var box = document.getElementById(id);
      if (box && !box.checked) {
        box.checked = true;
        box.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });
    return true;
  })()`, false);
  await sleep(900);

  await setLanguage('en');
  const english = await evaluate(`(function () {
    var item = document.querySelector('#referee-container .referee-item');
    var labels = item ? Array.from(item.querySelectorAll('label')).map(function (label) { return label.textContent.trim(); }) : [];
    var section = Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="referees"]'))
      .map(function (el) { return el.textContent; }).join('').replace(/\\s+/g, '');
    return {
      labels: labels,
      namePlaceholder: document.querySelector('#referee-container .referee-name').getAttribute('placeholder'),
      section: section
    };
  })()`, false);
  record('英文界面翻译推荐人表单与预览',
    english.labels.join(',') === 'Name,Role,Organization,Relationship,Phone,Email,Note (optional)' &&
      english.namePlaceholder === 'e.g. Zhang Wei' &&
      english.section.indexOf('References') !== -1 && english.section.indexOf('Phone:13800001234') !== -1 &&
      english.section.indexOf('Email:zhoumin@example.com') !== -1,
    JSON.stringify(english));
  await sleep(2200);
  await evaluate(`document.querySelector('#referee-container .referee-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('02-英文推荐人.png');

  await setLanguage('zh');
  await sleep(800);
  const templateLayouts = await evaluate(`(async function () {
    var data = {
      fullname: '林知远',
      jobIntention: '前端开发工程师',
      phone: '13800000000',
      email: 'lin@example.com',
      referees: [{
        name: '周敏', title: '技术总监', organization: '成都云栈科技有限公司',
        relationship: '前直属上级', phone: '13800001234',
        email: 'zhoumin@example.com', note: '工作日 19:00 后可电话联系'
      }]
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      out.push({
        id: id,
        pages: result.pages.length,
        warnings: (result.warnings || []).length,
        hasRefs: text.indexOf('推荐人') !== -1 && text.indexOf('周敏') !== -1
      });
    }
    return out;
  })()`, true);
  record('14 套模板均 1 页并输出推荐人',
    templateLayouts.length === 14 && templateLayouts.every(function (item) {
      return item.pages === 1 && item.warnings === 0 && item.hasRefs;
    }),
    JSON.stringify(templateLayouts.filter(function (item) { return item.pages !== 1 || item.warnings !== 0 || !item.hasRefs; })));

  const templateHidden = await evaluate(`(async function () {
    var data = {
      fullname: '林知远',
      jobIntention: '前端开发工程师',
      phone: '13800000000',
      referees: [{ name: '周敏', title: '技术总监', organization: '成都云栈科技有限公司' }],
      display: { sections: { referees: false } }
    };
    var out = [];
    for (var id = 1; id <= 14; id += 1) {
      var result = await window.ResumeLayout.renderResume({ templateId: String(id), lang: 'zh', data: data });
      var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
      out.push({ id: id, hasRefs: text.indexOf('推荐人') !== -1 || text.indexOf('周敏') !== -1 });
    }
    return out;
  })()`, true);
  record('关闭投递显示时 14 套模板都不输出推荐人',
    templateHidden.length === 14 && templateHidden.every(function (item) { return item.hasRefs === false; }),
    JSON.stringify(templateHidden.filter(function (item) { return item.hasRefs; })));

  const oldDraft = await evaluate(`(async function () {
    var result = await window.ResumeLayout.renderResume({
      templateId: '1',
      lang: 'zh',
      data: { fullname: '旧稿', phone: '13800000000', jobIntention: '前端开发工程师' }
    });
    var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
    return { pages: result.pages.length, warnings: (result.warnings || []).length, hasRefs: text.indexOf('推荐人') !== -1 };
  })()`, true);
  record('旧稿缺少推荐人字段时不输出空板块',
    oldDraft.pages === 1 && oldDraft.warnings === 0 && oldDraft.hasRefs === false,
    JSON.stringify(oldDraft));

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  await evaluate(`document.querySelector('#referee-container .referee-item').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(300);
  const mobile = await evaluate(`(function () {
    var item = document.querySelector('#referee-container .referee-item');
    var grid = item ? item.querySelector('.grid') : null;
    var fields = item ? Array.from(item.querySelectorAll('.grid > div')).slice(0, 3) : [];
    var rects = fields.map(function (field) { return field.getBoundingClientRect(); });
    return {
      cols: grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length : 0,
      stacked: rects.length === 3 && rects[0].bottom <= rects[1].top + 1 && rects[1].bottom <= rects[2].top + 1,
      width: rects.length ? Math.round(rects[0].width) : 0,
      scrollWidth: document.documentElement.scrollWidth
    };
  })()`, false);
  record('390px 推荐人表单改为单列且不横向溢出',
    mobile.cols === 1 && mobile.stacked && mobile.width > 200 && mobile.scrollWidth <= 390,
    JSON.stringify(mobile));
  await screenshot('03-移动端推荐人.png');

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
