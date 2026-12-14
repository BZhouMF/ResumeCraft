// D15 端到端回归：经历 / 校园 / 科研条目内的相关链接
// 运行：node tests/run-entry-link-tests.mjs
// 覆盖：表单回填与折叠摘要、预览 link 块、添加/移除、自动保存、导出、
//       撤销/重做、切稿隔离、条目隐藏、14 套模板、协议安全、英文与 390px。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-entry-link-')));
const shotDir = join(projectRoot, 'test-img', '条目链接');
const port = 30000 + Math.floor(Math.random() * 20000);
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
    school: '浙江大学', major: '计算机科学与技术', start: '2018-09', end: '2022-06'
  }],
  experience: [{
    company: '澄明科技', position: '产品经理', start: '2022-07', end: '至今',
    description: '负责企业协作产品，服务 10 万用户。',
    links: [
      { label: '产品主页', url: 'https://example.com/work' },
      { label: 'GitHub', url: 'https://github.com/example/work' }
    ]
  }],
  campus: [{
    name: '开源社团', role: '负责人', start: '2019-09', end: '2022-06',
    description: '组织校园开源活动，累计参与 300 人次。',
    links: [{ label: '社团主页', url: 'https://example.com/club' }]
  }],
  research: [{
    kind: 'grant', name: '青年基金', role: '主持人', organization: '某基金委',
    start: '2023-01', end: '2025-12', description: '研究企业知识库的检索增强。',
    links: [
      { label: '基金页面', url: 'https://example.com/grant' },
      { url: 'https://example.com/paper' }
    ]
  }],
  skills: 'Figma, SQL',
  honors: '一等奖学金',
  certificates: 'CET-6',
  selfIntro: '关注复杂业务的产品化落地。'
};
const draft = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'd15-main',
  manuscripts: [{
    id: 'd15-main',
    name: '条目链接测试',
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
    id: 'd15-other',
    name: '链接隔离稿',
    templateId: '1',
    data: {
      fullname: '对照稿', jobIntention: '测试',
      education: [], experience: [], campus: [], research: [],
      skills: '', honors: '', certificates: '', selfIntro: ''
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
const draftPath = join(profileDir, 'd15-workspace.json');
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

async function focusExperienceLinks() {
  await evaluate(`(function () {
    var scroller = document.getElementById('form-scroll');
    var item = document.querySelector('.experience-item');
    if (!scroller || !item) return false;
    var top = item.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop;
    scroller.scrollTop = Math.max(0, top - 100);
    return true;
  })()`, false);
  await sleep(600);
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

async function setLanguage(lang) {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="${lang}"]').click(); true`, false);
  await sleep(700);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(350);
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

  // 打开自动保存，后续验证快照
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (!toggle.checked) toggle.click();
    return true;
  })()`, false);
  await sleep(900);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(400);

  const imported = await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    var campus = document.querySelector('.campus-item');
    var research = document.querySelector('.research-item');
    var preview = document.getElementById('preview-canvas');
    return {
      rows: document.querySelectorAll('.entry-link-row').length,
      expRows: exp ? exp.querySelectorAll('.entry-link-row').length : 0,
      campusRows: campus ? campus.querySelectorAll('.entry-link-row').length : 0,
      researchRows: research ? research.querySelectorAll('.entry-link-row').length : 0,
      open: document.querySelectorAll('.entry-links-toggle[aria-expanded="true"]').length,
      summaries: Array.from(document.querySelectorAll('.entry-links-summary')).map(function (el) { return el.textContent.trim(); }),
      linkBlocks: preview.querySelectorAll('.resume-block[data-resume-type="link"]').length,
      anchors: Array.from(preview.querySelectorAll('.resume-block[data-resume-type="link"] a')).map(function (a) {
        return { text: a.textContent.trim(), href: a.getAttribute('href') };
      })
    };
  })()`, false);
  record('三类条目回填 5 条链接且折叠区自动展开',
    imported.rows === 5 && imported.expRows === 2 && imported.campusRows === 1 &&
      imported.researchRows === 2 && imported.open === 3,
    JSON.stringify({ rows: imported.rows, exp: imported.expRows, campus: imported.campusRows, research: imported.researchRows, open: imported.open }));
  record('摘要按条目显示已填条数',
    imported.summaries.indexOf('已填 2 条') !== -1 && imported.summaries.indexOf('已填 1 条') !== -1,
    imported.summaries.join(' | '));
  record('预览生成 5 个链接块并显示标签与地址',
    imported.linkBlocks === 5 && imported.anchors.length === 5 &&
      imported.anchors.some((a) => a.text === '产品主页 · https://example.com/work') &&
      imported.anchors.some((a) => a.text === 'https://example.com/paper'),
    JSON.stringify({ blocks: imported.linkBlocks, anchors: imported.anchors.length }));

  await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    var toggle = exp.querySelector('.entry-links-toggle');
    if (toggle.getAttribute('aria-expanded') !== 'true') toggle.click();
    exp.querySelector('.entry-add-link').click();
    var row = exp.querySelector('.entry-link-row:last-child');
    row.querySelector('.entry-link-label').value = '发布说明';
    row.querySelector('.entry-link-url').value = 'https://example.com/release';
    row.querySelector('.entry-link-label').dispatchEvent(new Event('input', { bubbles: true }));
    row.querySelector('.entry-link-url').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(1100);
  const added = await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    var preview = document.getElementById('preview-canvas');
    return {
      rows: exp.querySelectorAll('.entry-link-row').length,
      summary: exp.querySelector('.entry-links-summary').textContent.trim(),
      anchors: preview.querySelectorAll('.resume-block[data-resume-type="link"] a').length,
      hasLabel: preview.textContent.indexOf('发布说明') !== -1
    };
  })()`, false);
  record('新增链接后摘要与预览同步',
    added.rows === 3 && added.summary === '已填 3 条' && added.anchors === 6 && added.hasLabel,
    JSON.stringify(added));

  await waitUntil(`(function () {
    var payload = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    var active = (payload.manuscripts || []).filter(function (item) { return item.id === payload.activeId; })[0];
    return Boolean(active && active.data && active.data.experience[0] && active.data.experience[0].links.length === 3 &&
      active.data.campus[0] && active.data.campus[0].links.length === 1 &&
      active.data.research[0] && active.data.research[0].links.length === 2);
  })()`, 8000).catch(() => false);
  const snapshot = await evaluate(`(function () {
    var payload = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    var active = (payload.manuscripts || []).filter(function (item) { return item.id === payload.activeId; })[0];
    return active && active.data ? {
      exp: active.data.experience[0].links.length,
      campus: active.data.campus[0].links.length,
      research: active.data.research[0].links.length,
      last: active.data.experience[0].links[2].url
    } : null;
  })()`, false);
  record('自动保存快照保留三类 links',
    snapshot && snapshot.exp === 3 && snapshot.campus === 1 && snapshot.research === 2 &&
      snapshot.last === 'https://example.com/release',
    JSON.stringify(snapshot));

  const folded = await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    var toggle = exp.querySelector('.entry-links-toggle');
    var fields = exp.querySelector('.entry-links-fields');
    toggle.click();
    var closed = fields.classList.contains('hidden') && toggle.getAttribute('aria-expanded') === 'false';
    toggle.click();
    var opened = !fields.classList.contains('hidden') && toggle.getAttribute('aria-expanded') === 'true';
    return { closed: closed, opened: opened, rows: exp.querySelectorAll('.entry-link-row').length };
  })()`, false);
  record('折叠只改表单可见性，不丢链接行', folded.closed && folded.opened && folded.rows === 3, JSON.stringify(folded));

  const exportedText = await evaluate(`(function () {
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
  try { exportedDraft = JSON.parse(exportedText || '{}'); } catch {}
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const activeDraft = (exportedDraft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const exportedLinks = activeDraft && activeDraft.data ? {
    exp: (activeDraft.data.experience[0].links || []).length,
    campus: (activeDraft.data.campus[0].links || []).length,
    research: (activeDraft.data.research[0].links || []).length,
    last: activeDraft.data.experience[0].links[2]
  } : null;
  record('导出 JSON 保留三类条目 links 与标签',
    exportedLinks && exportedLinks.exp === 3 && exportedLinks.campus === 1 && exportedLinks.research === 2 &&
      exportedLinks.last.label === '发布说明' && exportedLinks.last.url === 'https://example.com/release',
    JSON.stringify(exportedLinks));

  // 撤销/重做：改链接名称再撤销
  await evaluate(`(function () {
    var label = document.querySelector('.experience-item .entry-link-label');
    label.value = '产品介绍';
    label.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(900);
  await evaluate(`document.getElementById('undo-btn').click(); true`, false);
  await sleep(900);
  const undone = await evaluate(`document.querySelector('.experience-item .entry-link-label').value`, false);
  await evaluate(`document.getElementById('redo-btn').click(); true`, false);
  await sleep(900);
  const redone = await evaluate(`document.querySelector('.experience-item .entry-link-label').value`, false);
  record('撤销/重做恢复链接名称',
    undone === '产品主页' && redone === '产品介绍',
    JSON.stringify({ undone: undone, redone: redone }));

  const otherClicked = await clickManuscript('链接隔离稿');
  const other = await evaluate(`({
    rows: document.querySelectorAll('.entry-link-row').length,
    links: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length
  })`, false);
  const backClicked = await clickManuscript('条目链接测试');
  const back = await evaluate(`({
    rows: document.querySelectorAll('.entry-link-row').length,
    links: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length,
    first: document.querySelector('.experience-item .entry-link-label').value
  })`, false);
  record('切换稿件不串链接，切回后恢复',
    otherClicked && other.rows === 0 && other.links === 0 &&
      backClicked && back.rows === 6 && back.links === 6 && back.first === '产品介绍',
    JSON.stringify({ other: other, back: back }));

  const hidden = await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    var button = exp.querySelector('.entry-visibility');
    button.click();
    return true;
  })()`, false);
  await sleep(1000);
  const hiddenState = await evaluate(`({
    hidden: document.querySelector('.experience-item').classList.contains('is-entry-hidden'),
    links: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length
  })`, false);
  await evaluate(`document.querySelector('.experience-item .entry-visibility').click(); true`, false);
  await sleep(1000);
  const shownState = await evaluate(`({
    hidden: document.querySelector('.experience-item').classList.contains('is-entry-hidden'),
    links: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length
  })`, false);
  record('隐藏条目后预览链接一起隐藏，恢复后回来',
    hidden && hiddenState.hidden && hiddenState.links === 3 &&
      shownState.hidden === false && shownState.links === 6,
    JSON.stringify({ hidden: hiddenState, shown: shownState }));

  await evaluate(`(function () {
    window.__d15Base = ${JSON.stringify(mainData)};
    window.__d15Compact = {
      fullname: '链接渲染',
      jobIntention: '测试',
      phone: '13800138000',
      email: 'links@example.com',
      experience: [{
        company: '澄明科技', position: '产品经理', start: '2022-07', end: '至今',
        description: '负责企业协作产品的需求与交付。',
        links: [{ label: '产品主页', url: 'https://example.com/work' }]
      }],
      campus: [{
        name: '开源社团', role: '负责人', start: '2019-09', end: '2022-06',
        description: '组织校园开源活动。',
        links: [{ label: '社团主页', url: 'https://example.com/club' }]
      }],
      research: [{
        kind: 'grant', name: '青年基金', role: '主持人', organization: '某基金委',
        start: '2023-01', end: '2025-12', description: '研究知识库检索增强。',
        links: [{ label: '基金页面', url: 'https://example.com/grant' }]
      }]
    };
    window.__d15Render = function (templateId, data) {
      return window.ResumeLayout.renderResume({
        data: data || window.__d15Compact,
        templateId: templateId,
        lang: 'zh'
      }).then(function (rendered) {
        var page = rendered.pages[0];
        return {
          pages: rendered.pages.length,
          warnings: rendered.warnings.length,
          text: rendered.pages.map(function (item) { return item.textContent.replace(/\\s+/g, ' ').trim(); }).join(' '),
          links: page ? page.querySelectorAll('.resume-block[data-resume-type="link"]').length : 0,
          anchors: page ? Array.from(page.querySelectorAll('.resume-block[data-resume-type="link"] a')).map(function (a) {
            return { href: a.getAttribute('href'), text: a.textContent.trim() };
          }) : []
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
        return window.__d15Render(id).then(function (result) { out[id] = result; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const missing = Object.keys(allTemplates).filter((id) => {
    const text = allTemplates[id].text;
    return text.indexOf('产品主页') === -1 || text.indexOf('社团主页') === -1 ||
      text.indexOf('基金页面') === -1;
  });
  const overflow = Object.keys(allTemplates).filter((id) =>
    allTemplates[id].pages !== 1 || allTemplates[id].warnings !== 0 || allTemplates[id].links !== 3);
  record('14 套模板渲染三类链接且单页 / 0 警告',
    missing.length === 0 && overflow.length === 0,
    JSON.stringify({ missing: missing, overflow: overflow.map((id) => `${id}:${allTemplates[id].pages}p/${allTemplates[id].warnings}w/${allTemplates[id].links}l`) }));

  const normalized = await evaluate(`(function () {
    var data = window.ResumeLayout.normalizeResumeData({
      fullname: '格式测试',
      experience: [{ company: 'A', links: ['https://example.com/old'] }],
      campus: [{ name: 'B', links: [{ href: 'https://example.com/campus' }] }],
      research: [{ name: 'C', links: [{ label: '页', url: 'https://example.com/research' }] }]
    });
    return {
      exp: data.experience[0].links[0],
      campus: data.campus[0].links[0],
      research: data.research[0].links[0]
    };
  })()`, false);
  record('旧字符串 / href / label+url 链接都能规范化',
    normalized.exp.url === 'https://example.com/old' && normalized.exp.label === '' &&
      normalized.campus.url === 'https://example.com/campus' &&
      normalized.research.label === '页' && normalized.research.url === 'https://example.com/research',
    JSON.stringify(normalized));

  const unsafe = await evaluate(`(function () {
    var data = JSON.parse(JSON.stringify(window.__d15Compact));
    data.experience[0].links.push({ label: '危险链接', url: 'javascript:alert(1)' });
    return window.__d15Render('1', data).then(function (result) {
      return {
        anchors: result.anchors.length,
        hrefs: result.anchors.map(function (a) { return a.href; }),
        text: result.text
      };
    });
  })()`, true);
  record('不安全协议只显示文字，不生成可点击链接',
    unsafe.anchors === 3 && unsafe.hrefs.indexOf('javascript:alert(1)') === -1 &&
      unsafe.text.indexOf('危险链接') !== -1,
    JSON.stringify(unsafe.anchors));

  await setLanguage('en');
  const english = await evaluate(`(function () {
    var exp = document.querySelector('.experience-item');
    return {
      toggle: exp.querySelector('.entry-links-toggle').textContent.replace(/\\s+/g, ' ').trim(),
      summary: exp.querySelector('.entry-links-summary').textContent.trim(),
      add: exp.querySelector('.entry-add-link').textContent.replace(/\\s+/g, ' ').trim(),
      labelAria: exp.querySelector('.entry-link-label').getAttribute('aria-label'),
      urlAria: exp.querySelector('.entry-link-url').getAttribute('aria-label'),
      labels: Array.from(document.querySelectorAll('#experience-container label')).map(function (el) { return el.textContent.trim(); })
    };
  })()`, false);
  record('英文面板显示 Links / 条数与占位标签',
    english.toggle.indexOf('Links (optional)') !== -1 && english.summary === '3 added' &&
      english.add.indexOf('Add link') !== -1 && english.labelAria === 'Link label' &&
      english.urlAria === 'Link URL',
    JSON.stringify(english));
  await focusExperienceLinks();
  await screenshot('02-英文相关链接.png');
  await setLanguage('zh');

  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 1200, deviceScaleFactor: 1, mobile: true });
  await sleep(700);
  const mobile = await evaluate(`(function () {
    var form = document.getElementById('form-panel');
    var exp = document.querySelector('.experience-item');
    var fields = exp.querySelector('.entry-links-fields');
    return {
      overflow: form ? form.scrollWidth - form.clientWidth : 999,
      toggleVisible: Boolean(exp.querySelector('.entry-links-toggle').offsetParent),
      fieldsVisible: !fields.classList.contains('hidden'),
      rowWidth: exp.querySelector('.entry-link-row') ? exp.querySelector('.entry-link-row').getBoundingClientRect().width : 0
    };
  })()`, false);
  record('390px 相关链接不横向溢出',
    mobile.overflow <= 1 && mobile.toggleVisible && mobile.fieldsVisible && mobile.rowWidth > 0,
    JSON.stringify(mobile));

  await focusExperienceLinks();
  await screenshot('03-移动端相关链接.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(500);
  await focusExperienceLinks();
  await screenshot('01-表单与预览.png');

  record('整个流程 0 个 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} entry link tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
