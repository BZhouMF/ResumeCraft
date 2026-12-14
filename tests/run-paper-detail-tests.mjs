// D7 端到端回归：论文引用格式、期刊分区、影响因子、通讯作者、学术主页、
// 旧稿回退、导出 JSON、英文界面、390px 窄屏与 14 套模板单页压力
// 运行：node tests/run-paper-detail-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-paper-detail-tests-')));
const shotDir = join(projectRoot, 'test-img', '论文详情');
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
  fullname: '论文详情测试', age: '', politicalStatus: '', phone: '13800138000', email: 'paper@example.com', jobIntention: '算法研究员',
  address: '', website: '', academicHomepage: 'https://scholar.google.com/citations?user=resumecraft', avatar: null,
  education: [{ school: '测试大学', major: '计算机科学与技术', start: '2020-09', end: '2024-06' }],
  experience: [],
  projects: [],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [], languages: [],
  skills: '', skillDetails: [],
  honors: '',
  certificates: '',
  certificateDetails: [],
  selfIntro: ''
}, overrides);

const detailedPapers = [
  {
    title: '面向多模态医学影像的弱监督分割方法',
    journal: 'Medical Image Analysis',
    date: '2024-06',
    authorOrder: '第1作者',
    indexType: 'SCI',
    doi: 'https://doi.org/10.1016/j.media.2024.103001',
    citation: 'Zhang Y, Li X, Wang Q. Weakly supervised segmentation for multimodal medical imaging. Medical Image Analysis, 2024, 95: 103001.',
    partition: '中科院1区',
    impactFactor: '10.7',
    corresponding: true
  },
  {
    title: '基于图神经网络的跨域推荐模型',
    journal: 'Knowledge-Based Systems',
    date: '2023-11',
    authorOrder: '第2作者',
    indexType: 'SCI',
    doi: '',
    citation: 'Li X, Zhang Y. Cross-domain recommendation with graph neural networks. Knowledge-Based Systems, 2023, 280: 111002.',
    partition: 'JCR Q1',
    impactFactor: '8.8',
    corresponding: false
  },
  {
    title: '面向边缘设备的轻量级目标检测',
    journal: '计算机学报',
    date: '2023-05',
    authorOrder: '通讯作者',
    indexType: '核心',
    doi: '',
    citation: '',
    partition: '北大核心',
    impactFactor: '',
    corresponding: true
  },
  {
    title: 'A Lightweight Scheduler for Edge Computing',
    journal: 'IEEE Internet of Things Journal',
    date: '2022-12',
    authorOrder: '第3作者',
    indexType: 'SCI',
    doi: 'https://doi.org/10.1109/JIOT.2022.320001',
    citation: '',
    partition: '',
    impactFactor: '7.2',
    corresponding: false
  }
];

const detailedData = baseData({ papers: detailedPapers });

const legacyData = baseData({
  fullname: '旧稿论文对照',
  academicHomepage: '',
  papers: [{
    title: '旧稿论文标题',
    journal: '旧稿期刊',
    date: '2020-01',
    authorOrder: '第2作者',
    indexType: 'EI',
    doi: ''
  }]
});

const manyTitles = [
  '医学影像弱监督分割',
  '图神经网络推荐',
  '边缘计算任务调度',
  '多模态检索',
  '低资源语音识别',
  '联邦学习隐私保护',
  '时序异常检测',
  '知识图谱补全'
];
const manyPaperData = baseData({
  education: [],
  skills: '',
  papers: manyTitles.map((title, index) => ({
    title: title,
    journal: 'Test Journal ' + (index + 1),
    date: '2024-0' + ((index % 9) + 1),
    authorOrder: index === 0 ? '第1作者' : '第' + (index + 2) + '作者',
    indexType: index < 4 ? 'SCI' : 'EI',
    doi: '',
    citation: 'Author A, Author B. ' + title + '. Test Journal, 2024, ' + (10 + index) + ': 100-' + (110 + index) + '.',
    partition: index < 2 ? '中科院1区' : 'JCR Q2',
    impactFactor: String(8 - index * 0.4 > 0 ? (8 - index * 0.4).toFixed(1) : 1),
    corresponding: index === 0
  }))
});

const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'paper-1',
  manuscripts: [
    {
      id: 'paper-1', name: '论文详情测试稿', templateId: '11',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: detailedData
    },
    {
      id: 'paper-2', name: '旧稿论文对照稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: legacyData
    },
    {
      id: 'paper-3', name: '八篇论文压力稿', templateId: '11',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: manyPaperData
    }
  ]
};
const fixturePath = join(profileDir, 'paper-detail-fixture.json');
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

async function paperState() {
  return evaluate(`(function () {
    var section = document.querySelector('[data-resume-section="papers"]');
    var items = Array.from(document.querySelectorAll('.paper-item'));
    var preview = document.querySelector('#preview-canvas');
    var academic = document.getElementById('academic-homepage');
    var academicWrap = academic ? academic.closest('div') : null;
    var academicLabel = academicWrap ? academicWrap.querySelector('label') : null;
    function valueOf(item, selector) {
      var input = item.querySelector(selector);
      return input ? String(input.value || '') : '';
    }
    function labelOf(item, selector) {
      var input = item.querySelector(selector);
      var wrap = input ? input.closest('div') : null;
      var label = wrap ? wrap.querySelector('label') : null;
      return label ? label.textContent.replace(/\\s+/g, ' ').trim() : '';
    }
    return {
      hasSection: Boolean(section),
      sectionText: section ? section.textContent.replace(/\\s+/g, ' ').trim() : '',
      correspondingCount: preview ? (preview.textContent.match(/通讯作者/g) || []).length : 0,
      previewText: preview ? preview.textContent.replace(/\\s+/g, ' ').trim() : '',
      count: items.length,
      academicHomepage: academic ? academic.value : '',
      academicLabel: academicLabel ? academicLabel.textContent.replace(/\\s+/g, ' ').trim() : '',
      academicPlaceholder: academic ? academic.placeholder : '',
      values: items.map(function (item) {
        var corresponding = item.querySelector('.paper-corresponding');
        return {
          title: valueOf(item, '.paper-title'),
          journal: valueOf(item, '.paper-journal'),
          date: valueOf(item, '.paper-date'),
          authorOrder: valueOf(item, '.paper-author-order'),
          indexType: valueOf(item, '.paper-index-type'),
          doi: valueOf(item, '.paper-doi'),
          citation: valueOf(item, '.paper-citation'),
          partition: valueOf(item, '.paper-partition'),
          impactFactor: valueOf(item, '.paper-impact-factor'),
          corresponding: Boolean(corresponding && corresponding.checked),
          labels: {
            citation: labelOf(item, '.paper-citation'),
            partition: labelOf(item, '.paper-partition'),
            impactFactor: labelOf(item, '.paper-impact-factor')
          }
        };
      }),
      formText: items.map(function (item) { return item.textContent.replace(/\\s+/g, ' ').trim(); }).join(' | ')
    };
  })()`, false);
}

async function exportDraft() {
  return evaluate(`(function () {
    return new Promise(function (resolve) {
      if (!window.__paperExportHooked) {
        window.__paperExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__paperCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__paperCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__paperCapturedDraft || Date.now() - started > 8000) { resolve(window.__paperCapturedDraft); return; }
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

  const initial = await paperState();
  record('导入论文详情稿后渲染标题、引用格式、分区、影响因子与通讯作者',
    initial.hasSection && initial.count === 4 && initial.academicHomepage === 'https://scholar.google.com/citations?user=resumecraft' &&
    initial.correspondingCount === 2 &&
    initial.previewText.indexOf('引用：Zhang Y') !== -1 &&
    initial.previewText.indexOf('中科院1区') !== -1 &&
    initial.previewText.indexOf('IF 10.7') !== -1 &&
    initial.previewText.indexOf('通讯作者') !== -1 &&
    initial.previewText.indexOf('学术主页') !== -1 &&
    initial.previewText.indexOf('scholar.google.com') !== -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('paper-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('01-论文详情表单.png');

  await evaluate(`(function () {
    var item = document.querySelectorAll('.paper-item')[0];
    var citation = item.querySelector('.paper-citation');
    var partition = item.querySelector('.paper-partition');
    var impact = item.querySelector('.paper-impact-factor');
    var academic = document.getElementById('academic-homepage');
    citation.value = 'Li X, Zhang Y. Updated citation for multimodal segmentation. Medical Image Analysis, 2024, 96: 104002.';
    citation.dispatchEvent(new Event('input', { bubbles: true }));
    partition.value = '中科院2区';
    partition.dispatchEvent(new Event('input', { bubbles: true }));
    impact.value = '9.4';
    impact.dispatchEvent(new Event('input', { bubbles: true }));
    academic.value = 'https://scholar.google.com/citations?user=updated';
    academic.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const edited = await paperState();
  record('修改引用格式、分区、影响因子和学术主页后预览同步更新',
    edited.values[0].citation.indexOf('Updated citation') !== -1 &&
    edited.values[0].partition === '中科院2区' &&
    edited.values[0].impactFactor === '9.4' &&
    edited.academicHomepage === 'https://scholar.google.com/citations?user=updated' &&
    edited.previewText.indexOf('引用：Li X') !== -1 &&
    edited.previewText.indexOf('中科院2区') !== -1 &&
    edited.previewText.indexOf('IF 9.4') !== -1 &&
    edited.previewText.indexOf('scholar.google.com/citations?user=updated') !== -1,
    JSON.stringify(edited));
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('02-论文详情预览.png');

  await evaluate(`document.getElementById('add-paper').click(); true`, false);
  await sleep(300);
  await evaluate(`(function () {
    var items = document.querySelectorAll('.paper-item');
    var item = items[items.length - 1];
    var title = item.querySelector('.paper-title');
    var journal = item.querySelector('.paper-journal');
    var date = item.querySelector('.paper-date');
    var author = item.querySelector('.paper-author-order');
    var indexType = item.querySelector('.paper-index-type');
    var citation = item.querySelector('.paper-citation');
    var partition = item.querySelector('.paper-partition');
    var impact = item.querySelector('.paper-impact-factor');
    var corresponding = item.querySelector('.paper-corresponding');
    title.value = 'A New Benchmark for Low-Resource Speech';
    title.dispatchEvent(new Event('input', { bubbles: true }));
    journal.value = 'Speech Communication';
    journal.dispatchEvent(new Event('input', { bubbles: true }));
    date.value = '2025-03';
    date.dispatchEvent(new Event('input', { bubbles: true }));
    author.value = '第1作者';
    author.dispatchEvent(new Event('input', { bubbles: true }));
    indexType.value = 'SCI';
    indexType.dispatchEvent(new Event('change', { bubbles: true }));
    citation.value = 'Zhang Y. A new benchmark for low-resource speech. Speech Communication, 2025, 168: 103-112.';
    citation.dispatchEvent(new Event('input', { bubbles: true }));
    partition.value = 'JCR Q2';
    partition.dispatchEvent(new Event('input', { bubbles: true }));
    impact.value = '4.6';
    impact.dispatchEvent(new Event('input', { bubbles: true }));
    corresponding.click();
    return true;
  })()`, false);
  await sleep(700);
  const added = await paperState();
  record('添加论文并填写新增字段后预览出现新条目',
    added.count === 5 && added.values[4].title === 'A New Benchmark for Low-Resource Speech' &&
    added.values[4].corresponding === true &&
    added.previewText.indexOf('A New Benchmark for Low-Resource Speech') !== -1 &&
    added.previewText.indexOf('IF 4.6') !== -1,
    JSON.stringify(added));

  const draftText = await exportDraft();
  const draft = JSON.parse(draftText || '{}');
  const exported = (draft.manuscripts || []).filter((item) => item.name === '论文详情测试稿')[0];
  record('论文详情与学术主页写入导出 JSON',
    Boolean(exported) && Array.isArray(exported.data.papers) &&
    exported.data.papers.length === 5 &&
    exported.data.papers[0].citation.indexOf('Updated citation') !== -1 &&
    exported.data.papers[0].partition === '中科院2区' &&
    exported.data.papers[0].impactFactor === '9.4' &&
    exported.data.papers[0].corresponding === true &&
    exported.data.academicHomepage === 'https://scholar.google.com/citations?user=updated' &&
    exported.data.papers[4].corresponding === true,
    JSON.stringify(exported && { papers: exported.data.papers, academicHomepage: exported.data.academicHomepage }));

  await switchTo('旧稿论文对照稿');
  await sleep(900);
  const legacy = await paperState();
  record('旧稿没有新字段时继续按原有论文信息渲染',
    legacy.count === 1 && legacy.values[0].title === '旧稿论文标题' &&
    legacy.correspondingCount === 0 &&
    legacy.values.every(function (item) { return !item.citation && !item.partition && !item.impactFactor && item.corresponding === false; }) &&
    legacy.previewText.indexOf('旧稿论文标题') !== -1 &&
    legacy.previewText.indexOf('引用：') === -1 &&
    legacy.previewText.indexOf('通讯作者') === -1 &&
    legacy.previewText.indexOf('学术主页') === -1,
    JSON.stringify(legacy));

  await switchTo('论文详情测试稿');
  await sleep(900);
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await paperState();
  record('英文界面论文新增字段与学术主页同步翻译',
    english.values[0].labels.citation === 'Citation' &&
    english.values[0].labels.partition === 'Journal quartile' &&
    english.values[0].labels.impactFactor === 'Impact factor' &&
    english.academicLabel === 'Academic homepage' &&
    english.academicPlaceholder === 'e.g. https://scholar.google.com/citations?user=...' &&
    english.previewText.indexOf('Citation: Li X') !== -1 &&
    english.previewText.indexOf('Corresponding author') !== -1,
    JSON.stringify(english));
  await evaluate(`document.getElementById('paper-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('03-英文论文详情.png');

  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('.paper-item');
    var citation = card ? card.querySelector('.paper-citation') : null;
    var rect = card ? card.getBoundingClientRect() : null;
    var citationRect = citation ? citation.getBoundingClientRect() : null;
    var academic = document.getElementById('academic-homepage');
    var academicRect = academic ? academic.getBoundingClientRect() : null;
    var form = document.getElementById('form-panel');
    return {
      scrollWidth: document.documentElement.scrollWidth,
      cardLeft: rect ? Math.round(rect.left) : null,
      cardRight: rect ? Math.round(rect.right) : null,
      citationLeft: citationRect ? Math.round(citationRect.left) : null,
      citationRight: citationRect ? Math.round(citationRect.right) : null,
      academicLeft: academicRect ? Math.round(academicRect.left) : null,
      academicRight: academicRect ? Math.round(academicRect.right) : null,
      formScrollWidth: form ? form.scrollWidth : null,
      formClientWidth: form ? form.clientWidth : null
    };
  })()`, false);
  record('390px 窄屏论文新增字段与学术主页不横向溢出',
    mobile.scrollWidth <= 390 && mobile.cardLeft >= 0 && mobile.cardRight <= 390 &&
    mobile.citationLeft >= 0 && mobile.citationRight <= 390 &&
    mobile.academicLeft >= 0 && mobile.academicRight <= 390 &&
    (!mobile.formScrollWidth || mobile.formScrollWidth <= mobile.formClientWidth + 1),
    JSON.stringify(mobile));
  await evaluate(`document.getElementById('paper-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  await screenshot('04-移动端论文详情.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);

  const templatePageAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(detailedData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      var html = render.pages.map(function (page) { return page.outerHTML || page.textContent || ''; }).join('');
      results.push({
        id: list[i].id,
        pages: render.pages.length,
        warnings: (render.warnings || []).length,
        hasCitation: html.indexOf('引用：') !== -1,
        hasMeta: html.indexOf('中科院1区') !== -1,
        hasHomepage: html.indexOf('scholar.google.com') !== -1
      });
    }
    return results;
  })()`, true);
  record('带引用格式、分区与学术主页的 4 篇论文在 14 套模板均保持单页且无排版警告',
    templatePageAudit.length === 14 && templatePageAudit.every(function (item) {
      return item.pages === 1 && item.warnings === 0 && item.hasCitation && item.hasMeta && item.hasHomepage;
    }),
    JSON.stringify(templatePageAudit));

  const manyPaperAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(manyPaperData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('8 篇带引用格式的论文在 14 套模板均保持单页且无排版警告',
    manyPaperAudit.length === 14 && manyPaperAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(manyPaperAudit));

  await switchTo('八篇论文压力稿');
  await sleep(1400);
  const manyApp = await evaluate(`(function () {
    var preview = document.getElementById('preview-canvas');
    return {
      paperRows: document.querySelectorAll('.paper-item').length,
      pages: preview ? preview.querySelectorAll('.resume-page').length : 0,
      text: preview ? preview.textContent.replace(/\\s+/g, ' ').trim() : ''
    };
  })()`, false);
  record('工作台打开 8 篇论文稿仍保持单页',
    manyApp.paperRows === 8 && manyApp.pages === 1 && manyApp.text.indexOf('医学影像弱监督分割') !== -1,
    JSON.stringify(manyApp));
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(450);
  await screenshot('05-八篇论文单页.png');

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} paper detail tests`);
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
