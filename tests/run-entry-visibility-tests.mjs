// D16 条目显示/隐藏回归：每条重复经历可单独标记“不投递”，不删除原始内容。
// 运行：node tests/run-entry-visibility-tests.mjs
// 覆盖：11 类卡片开关、隐藏/恢复、预览与板块、导出、自动保存、撤销重做、
//       排序跟随、重复校验/字数/量化/JD 跳过、全隐藏、英文、390px、隐藏条目定位提示。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-entry-visibility-')));
const shotDir = join(projectRoot, 'test-img', '条目隐藏');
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

async function addEducation(school, start, end) {
  await evaluate(`(function () {
    document.getElementById('add-education').click();
    var items = document.querySelectorAll('#education-container .education-item');
    var item = items[items.length - 1];
    item.querySelector('.education-school').value = ${JSON.stringify(school)};
    item.querySelector('.education-start').value = ${JSON.stringify(start)};
    item.querySelector('.education-end').value = ${JSON.stringify(end)};
    item.querySelectorAll('input').forEach(function(input) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(550);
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

  await createBlank('条目隐藏测试');

  // 11 类可重复卡片都应有一个显示/隐藏开关。
  await evaluate(`(function () {
    ['add-education', 'add-experience', 'add-project', 'add-campus', 'add-research-grant',
      'add-paper', 'add-patent', 'add-copyright', 'add-qualification', 'add-language', 'add-training']
      .forEach(function (id) { var button = document.getElementById(id); if (button) button.click(); });
    return true;
  })()`, false);
  await sleep(1000);
  const allKinds = await evaluate(`(function () {
    var cards = Array.from(document.querySelectorAll('#form-panel .entry-card'));
    return {
      cards: cards.length,
      switches: cards.filter(function (card) { return Boolean(card.querySelector('.entry-visibility')); }).length,
      badges: document.querySelectorAll('#form-panel .entry-hidden-badge').length,
      pressed: cards.every(function (card) {
        var button = card.querySelector('.entry-visibility');
        return button && button.getAttribute('aria-pressed') === 'false';
      }),
      labels: cards.map(function (card) {
        var button = card.querySelector('.entry-visibility');
        return button ? button.textContent.trim() : '';
      }),
      widths: cards.map(function (card) {
        var button = card.querySelector('.entry-visibility');
        return button ? Math.round(button.getBoundingClientRect().width) : 0;
      }),
      rightGaps: cards.map(function (card) {
        var button = card.querySelector('.entry-visibility');
        return button ? Math.round(card.getBoundingClientRect().right - button.getBoundingClientRect().right) : 999;
      })
    };
  })()`, false);
  record('11 类经历卡片都有等宽文字隐藏开关且默认可见',
    allKinds.cards === 11 && allKinds.switches === 11 && allKinds.badges === 0 && allKinds.pressed &&
      allKinds.labels.every(function (label) { return label === '隐藏'; }) &&
      allKinds.widths.every(function (width) { return width === 60; }) &&
      allKinds.rightGaps.every(function (gap) { return gap >= 0 && gap <= 30; }),
    JSON.stringify(allKinds));

  // 11 张空卡片不进入数据；直接新建一份可读的教育经历做视觉与逻辑验证。
  await createBlank('条目隐藏视觉稿');
  await evaluate(`(function () {
    var fullname = document.getElementById('fullname');
    fullname.value = '林知远';
    fullname.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await addEducation('甲大学', '2018-09', '2022-06');
  await addEducation('乙大学', '2022-09', '2025-06');
  await waitUntil(`document.getElementById('preview-canvas').textContent.indexOf('乙大学') !== -1`, 8000);

  const before = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    return {
      count: items.length,
      preview: document.getElementById('preview-canvas').textContent,
      page: document.querySelector('#preview-canvas [data-page-num]') ?
        document.querySelector('#preview-canvas [data-page-num]').getAttribute('data-page-num') : ''
    };
  })()`, false);
  record('隐藏前两条教育经历都在预览中',
    before.count === 2 && before.preview.indexOf('甲大学') !== -1 && before.preview.indexOf('乙大学') !== -1,
    JSON.stringify({ count: before.count }));

  await evaluate(`document.querySelectorAll('#education-container .entry-visibility')[0].click(); true`, false);
  await sleep(850);
  const hidden = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    var card = items[0];
    var badge = card.querySelector('.entry-hidden-badge');
    var button = card.querySelector('.entry-visibility');
    var canvas = document.getElementById('preview-canvas').textContent;
    var educationTitle = document.querySelector('#preview-canvas [data-resume-section="education"]');
    return {
      count: items.length,
      hiddenClass: card.classList.contains('is-entry-hidden'),
      badge: badge ? badge.textContent.trim() : '',
      pressed: button.getAttribute('aria-pressed'),
      label: button.textContent.trim(),
      width: Math.round(button.getBoundingClientRect().width),
      cardRight: Math.round(card.getBoundingClientRect().right),
      buttonRight: Math.round(button.getBoundingClientRect().right),
      badgeBeforeButton: badge ? badge.nextElementSibling === button : false,
      title: button.title,
      previewA: canvas.indexOf('甲大学') !== -1,
      previewB: canvas.indexOf('乙大学') !== -1,
      education: Boolean(educationTitle)
    };
  })()`, false);
  record('隐藏第一条后表单保留、按钮等宽且靠右、预览只剩第二条',
    hidden.count === 2 && hidden.hiddenClass && hidden.badge === '不投递' &&
      hidden.pressed === 'true' && hidden.label === '取消隐藏' && hidden.width === 60 &&
      hidden.badgeBeforeButton && hidden.cardRight - hidden.buttonRight >= 0 && hidden.cardRight - hidden.buttonRight <= 30 &&
      hidden.title.indexOf('取消隐藏') !== -1 &&
      !hidden.previewA && hidden.previewB && hidden.education,
    JSON.stringify(hidden));
  await screenshot('01-隐藏单条教育经历.png');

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
  const exportedEducation = activeDraft && activeDraft.data && activeDraft.data.education;
  record('导出 JSON 保留两条记录并只给隐藏条写 hidden:true',
    Boolean(exportedEducation && exportedEducation.length === 2) &&
      exportedEducation[0].school === '甲大学' && exportedEducation[0].hidden === true &&
      exportedEducation[1].school === '乙大学' && !Object.prototype.hasOwnProperty.call(exportedEducation[1], 'hidden'),
    JSON.stringify(exportedEducation));

  // 撤销/重做：隐藏动作进入历史，恢复表单和预览。
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(850);
  const undone = await evaluate(`(function () {
    var card = document.querySelectorAll('#education-container .education-item')[0];
    return {
      hidden: card.classList.contains('is-entry-hidden'),
      preview: document.getElementById('preview-canvas').textContent.indexOf('甲大学') !== -1,
      badge: document.querySelectorAll('#form-panel .entry-hidden-badge').length
    };
  })()`, false);
  record('撤销后条目恢复可见且预览重新包含',
    !undone.hidden && undone.preview && undone.badge === 0, JSON.stringify(undone));

  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(850);
  const redone = await evaluate(`document.querySelectorAll('#education-container .education-item')[0].classList.contains('is-entry-hidden')`, false);
  record('重做后隐藏状态恢复', redone === true, String(redone));

  // 排序：隐藏条目仍参与排序，移动后隐藏状态跟随原条目。
  await evaluate(`document.querySelectorAll('#education-container .entry-move-down')[0].click(); true`, false);
  await sleep(800);
  const sorted = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    return {
      schools: Array.from(items).map(function (item) { return item.querySelector('.education-school').value; }),
      hidden: Array.from(items).map(function (item) { return item.classList.contains('is-entry-hidden'); }),
      preview: document.getElementById('preview-canvas').textContent
    };
  })()`, false);
  record('隐藏条目可继续排序，状态跟随条目而不是序号',
    sorted.schools.join(',') === '乙大学,甲大学' && sorted.hidden.join(',') === 'false,true' &&
      sorted.preview.indexOf('乙大学') !== -1 && sorted.preview.indexOf('甲大学') === -1,
    JSON.stringify(sorted));

  // 自动保存快照包含 hidden:true，供刷新/切换恢复。
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (!toggle.checked) toggle.click();
    return true;
  })()`, false);
  await sleep(450);
  await waitUntil(`localStorage.getItem('resumecraft.workspace.v2') !== null`, 5000);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(250);
  const saved = await evaluate(`(function () {
    try {
      var parsed = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
      var item = (parsed.manuscripts || []).filter(function (m) { return m.name === '条目隐藏视觉稿'; })[0];
      if (!item) return null;
      return {
        count: (item.data.education || []).length,
        hidden: (item.data.education || []).filter(function (entry) { return entry.hidden === true; }).length
      };
    } catch (error) { return { error: String(error) }; }
  })()`, false);
  record('自动保存快照保留隐藏标记', saved && saved.count === 2 && saved.hidden === 1, JSON.stringify(saved));

  // 切到另一份稿件再切回：隐藏状态属于原稿，不会串到别的稿件。
  await evaluate(`(function () {
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var target = items.filter(function (item) {
      return item.querySelector('.manuscript-name').textContent.trim() === '条目隐藏测试';
    })[0];
    if (target) target.click();
    return Boolean(target);
  })()`, false);
  await sleep(1200);
  const otherManuscript = await evaluate(`(function () {
    return {
      name: document.getElementById('editor-manuscript-name').textContent.trim(),
      hidden: document.querySelectorAll('#form-panel .is-entry-hidden').length,
      cards: document.querySelectorAll('#form-panel .entry-card').length
    };
  })()`, false);
  await evaluate(`(function () {
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var target = items.filter(function (item) {
      return item.querySelector('.manuscript-name').textContent.trim() === '条目隐藏视觉稿';
    })[0];
    if (target) target.click();
    return Boolean(target);
  })()`, false);
  await sleep(1200);
  const backToHidden = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    return {
      name: document.getElementById('editor-manuscript-name').textContent.trim(),
      count: items.length,
      hidden: Array.from(items).filter(function (item) { return item.classList.contains('is-entry-hidden'); }).length,
      badge: document.querySelectorAll('#form-panel .entry-hidden-badge').length
    };
  })()`, false);
  record('切换稿件不串隐藏状态，切回后仍保留',
    otherManuscript.name === '条目隐藏测试' && otherManuscript.hidden === 0 &&
      backToHidden.name === '条目隐藏视觉稿' && backToHidden.count === 2 &&
      backToHidden.hidden === 1 && backToHidden.badge === 1,
    JSON.stringify({ otherManuscript, backToHidden }));

  // 语言能力专项：10 条里隐藏 6 条后应回到紧凑列表，而不是继续撑高模板。
  const languageLayout = await evaluate(`(async function () {
    var languages = [];
    var names = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
    for (var i = 1; i <= 10; i += 1) {
      languages.push({ name: '语种' + names[i - 1], level: '流利', hidden: i <= 6 });
    }
    var result = await window.ResumeLayout.renderResume({
      templateId: '6',
      lang: 'zh',
      data: { fullname: '语言隐藏测试', languages: languages }
    });
    var text = result.pages.map(function (page) { return page.textContent; }).join('\\n');
    return {
      pages: result.pages.length,
      visible: ['七', '八', '九', '十'].every(function (n) { return text.indexOf('语种' + n) !== -1; }),
      hidden: ['一', '二', '三', '四', '五', '六'].some(function (n) { return text.indexOf('语种' + n) !== -1; }),
      section: text.indexOf('语言能力') !== -1
    };
  })()`, true);
  record('语言能力隐藏 6 条后只渲染 4 条且保持单页',
    languageLayout.pages === 1 && languageLayout.visible && !languageLayout.hidden && languageLayout.section,
    JSON.stringify(languageLayout));

  // 纯数据层：字数、量化、JD 与长文提示都跳过隐藏条目。
  const filters = await evaluate(`(function () {
    var hiddenEducation = { school: '甲大学', courses: new Array(121).join('课'), hidden: true };
    var visibleEducation = { school: '乙大学', courses: '数据结构' };
    var hiddenProject = { name: '隐藏项目', description: '这是一个没有任何数字的隐藏项目描述', hidden: true };
    var visibleProject = { name: '可见项目', description: '把接口耗时降低 40%' };
    var data = { education: [hiddenEducation, visibleEducation], projects: [hiddenProject, visibleProject], skills: 'Python' };
    var visibleOnly = { education: [visibleEducation], projects: [visibleProject], skills: 'Python' };
    var stats = window.ResumeTextStats.countResume(data);
    var visibleStats = window.ResumeTextStats.countResume(visibleOnly);
    var warnings = window.ResumeTextStats.longTextWarnings(data);
    var quantify = window.ResumeQuantify.analyze(data);
    var jd = window.ResumeJdMatch.analyze('需要 Python 和 课程', data, [{ label: 'Python' }, { label: '课' }]);
    return {
      total: stats.total,
      visibleTotal: visibleStats.total,
      warningKinds: warnings.map(function (item) { return item.kind; }),
      quantifyTotal: quantify.total,
      jdScore: jd.score,
      jdCovered: jd.covered.map(function (item) { return item.label; })
    };
  })()`, false);
  record('字数/长文/量化/JD 全部忽略隐藏条目',
    filters.total === filters.visibleTotal && filters.total > 0 && filters.warningKinds.indexOf('education') === -1 &&
      filters.quantifyTotal === 1 && filters.jdScore === 50 &&
      filters.jdCovered.join(',') === 'Python',
    JSON.stringify(filters));

  // 全部隐藏：教育板块标题也不应输出。
  await evaluate(`(function () {
    document.querySelectorAll('#education-container .education-item').forEach(function (item) {
      if (!item.classList.contains('is-entry-hidden')) item.querySelector('.entry-visibility').click();
    });
    return true;
  })()`, false);
  await sleep(850);
  const allHidden = await evaluate(`(function () {
    var canvas = document.getElementById('preview-canvas').textContent;
    return {
      educationTitle: canvas.indexOf('教育经历') !== -1,
      names: canvas.indexOf('甲大学') !== -1 || canvas.indexOf('乙大学') !== -1,
      badge: document.querySelectorAll('#form-panel .entry-hidden-badge').length
    };
  })()`, false);
  record('全部隐藏时教育板块和标题一起消失，表单仍保留两条',
    !allHidden.educationTitle && !allHidden.names && allHidden.badge === 2, JSON.stringify(allHidden));

  // 恢复第一条，用于后续英文/移动端截图。
  await evaluate(`document.querySelectorAll('#education-container .entry-visibility')[0].click(); true`, false);
  await sleep(700);

  const focusHint = await evaluate(`(function () {
    var card = document.querySelector('#education-container .education-item.is-entry-hidden');
    var pageBefore = document.querySelector('#preview-canvas [data-page-num]') ?
      document.querySelector('#preview-canvas [data-page-num]').getAttribute('data-page-num') : '';
    var field = card.querySelector('.education-school');
    field.focus();
    field.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    return new Promise(function (resolve) {
      setTimeout(function () {
        var pageAfter = document.querySelector('#preview-canvas [data-page-num]') ?
          document.querySelector('#preview-canvas [data-page-num]').getAttribute('data-page-num') : '';
        resolve({
          pageBefore: pageBefore,
          pageAfter: pageAfter,
          toast: document.getElementById('toast').textContent,
          hint: card.getAttribute('data-hidden-hint'),
          active: document.activeElement ? document.activeElement.className : ''
        });
      }, 250);
    });
  })()`, true);
  record('聚焦隐藏条目提示取消隐藏，不跳到板块标题',
    focusHint.pageBefore === focusHint.pageAfter && focusHint.toast.indexOf('取消隐藏') !== -1,
    JSON.stringify(focusHint));

  // 英文界面：按钮 title 和徽标文案跟随语言。
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(600);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
  const english = await evaluate(`(function () {
    var card = document.querySelector('#education-container .education-item.is-entry-hidden');
    return {
      label: card.querySelector('.entry-visibility').textContent.trim(),
      title: card.querySelector('.entry-visibility').title,
      badge: card.querySelector('.entry-hidden-badge').textContent.trim()
    };
  })()`, false);
  record('英文界面同步隐藏按钮和徽标',
    english.label === 'Unhide' && english.title.indexOf('Unhide this entry') !== -1 && english.badge === 'Not submitted',
    JSON.stringify(english));
  await screenshot('02-英文隐藏状态.png');

  // 切回中文后测最宽的「取消隐藏」按钮，再进入 390px。
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(600);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('#education-container .education-item.is-entry-hidden');
    var button = card.querySelector('.entry-visibility');
    var badge = card.querySelector('.entry-hidden-badge');
    var rect = button.getBoundingClientRect();
    var badgeRect = badge.getBoundingClientRect();
    return {
      label: button.textContent.trim(),
      width: Math.round(rect.width),
      left: Math.round(rect.left),
      right: Math.round(rect.right),
      cardRight: Math.round(card.getBoundingClientRect().right),
      badgeRight: Math.round(badgeRect.right),
      scrollWidth: document.documentElement.scrollWidth,
      badge: Boolean(badge)
    };
  })()`, false);
  record('390px 取消隐藏按钮等宽靠右且和徽标不横向溢出',
    mobile.label === '取消隐藏' && mobile.width === 60 &&
      mobile.cardRight - mobile.right >= 0 && mobile.cardRight - mobile.right <= 30 &&
      mobile.badgeRight < mobile.right && mobile.left >= 0 && mobile.right <= 390 &&
      mobile.badgeRight <= 390 && mobile.scrollWidth <= 390 && mobile.badge,
    JSON.stringify(mobile));
  await evaluate(`document.getElementById('education-container').scrollIntoView({ block: 'start' }); true`, false);
  await sleep(300);
  await screenshot('03-移动端隐藏状态.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await screenshot('04-恢复中文表单与预览.png');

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
