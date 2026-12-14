// D11 端到端回归：证书发证机构、编号、年份、详情表单、排序、持久化与 14 套模板
// 运行：node tests/run-certificate-detail-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-certificate-detail-tests-')));
const shotDir = join(projectRoot, 'test-img', '证书详情');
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
  fullname: '证书详情测试', age: '', politicalStatus: '', phone: '13800138000', email: 'cert@example.com', jobIntention: '前端开发',
  address: '', website: '', avatar: null,
  education: [{ school: '测试大学', major: '计算机科学与技术', start: '2020-09', end: '2024-06' }],
  experience: [{ company: '测试公司', position: '前端实习生', start: '2023-07', end: '2023-12', description: '参与组件库开发，交付 3 个通用组件。' }],
  projects: [{ name: '课程表应用', role: '独立开发', start: '2023-03', end: '2023-06', description: '用 Vue 3 实现课程导入与周视图，服务 200 名同学。' }],
  campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [], languages: [],
  skills: 'Vue, React', skillDetails: [],
  honors: '',
  certificates: 'CET-6\n普通话二级甲等\n教师资格证\nPMP',
  certificateDetails: [
    { name: 'CET-6', issuer: '教育部考试中心', number: 'CET6-2023-001', year: '2023' },
    { name: '普通话二级甲等', issuer: '国家语言文字工作委员会', number: 'PSC-2022-778', year: '2022' },
    { name: '教师资格证', issuer: '教育部', number: '2021-JS-339', year: '2021' },
    { name: 'PMP', issuer: 'PMI', number: 'PMP-2020-5566', year: '2020' }
  ],
  selfIntro: '关注前端工程化与用户体验。'
}, overrides);

const detailedData = baseData();
const manyNames = [
  'CET-6', '普通话二级甲等', '教师资格证', 'PMP', '软考中级', '计算机二级',
  'Adobe认证', 'Google Analytics', 'AWS Cloud', 'Scrum Master', '心理咨询师', '急救员证'
];
const manyCertificateData = Object.assign({}, detailedData, {
  education: [],
  experience: [],
  projects: [],
  skills: '',
  skillDetails: [],
  certificates: manyNames.join('\n'),
  certificateDetails: manyNames.map((name, index) => ({
    name: name,
    issuer: index % 2 ? '测试发证机构' : '国家职业资格中心',
    number: 'CERT-' + (2024 - index) + '-' + String(index + 1).padStart(3, '0'),
    year: String(2024 - index)
  })),
  selfIntro: ''
});
const legacyData = baseData({
  fullname: '证书详情对照',
  certificates: 'CET-6\nPMP',
  certificateDetails: undefined
});
const fixture = {
  format: 'resumecraft-workspace',
  version: 2,
  activeId: 'cert-1',
  manuscripts: [
    {
      id: 'cert-1', name: '证书详情测试稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: detailedData
    },
    {
      id: 'cert-2', name: '证书详情对照稿', templateId: '1',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: legacyData
    },
    {
      id: 'cert-3', name: '十二条证书记录稿', templateId: '6',
      createdAt: now, updatedAt: now, pageCount: 1, pinned: false,
      data: manyCertificateData
    }
  ]
};
const fixturePath = join(profileDir, 'certificate-detail-fixture.json');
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

async function certificateState() {
  return evaluate(`(function () {
    var section = document.querySelector('[data-resume-section="certificates"]');
    var items = Array.from(document.querySelectorAll('.cert-item'));
    var preview = document.querySelector('#preview-canvas');
    return {
      hasSection: Boolean(section),
      sectionText: section ? section.textContent.replace(/\\s+/g, ' ').trim() : '',
      previewText: preview ? preview.textContent.replace(/\\s+/g, ' ').trim() : '',
      count: items.length,
      detailsOpen: items.filter(function (item) {
        var panel = item.querySelector('.cert-detail');
        return panel && !panel.classList.contains('hidden');
      }).length,
      values: items.map(function (item) {
        var name = item.querySelector('.cert-input');
        var issuer = item.querySelector('.cert-issuer');
        var number = item.querySelector('.cert-number');
        var year = item.querySelector('.cert-year');
        var toggle = item.querySelector('.cert-detail-toggle');
        return {
          name: name ? name.value : '',
          issuer: issuer ? issuer.value : '',
          number: number ? number.value : '',
          year: year ? year.value : '',
          detailLabels: Array.from(item.querySelectorAll('.cert-detail-label')).map(function (label) { return label.textContent.trim(); }),
          issuerPlaceholder: issuer ? issuer.placeholder : '',
          numberPlaceholder: number ? number.placeholder : '',
          yearPlaceholder: year ? year.placeholder : '',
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
      if (!window.__certExportHooked) {
        window.__certExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__certCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__certCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__certCapturedDraft || Date.now() - started > 8000) { resolve(window.__certCapturedDraft); return; }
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

  const initial = await certificateState();
  record('导入证书详情稿后渲染机构与年份，详情默认收起且编号不上简历',
    initial.hasSection && initial.count === 4 && initial.detailsOpen === 0 &&
    initial.previewText.indexOf('CET-6 · 教育部考试中心 · 2023') !== -1 &&
    initial.previewText.indexOf('普通话二级甲等 · 国家语言文字工作委员会 · 2022') !== -1 &&
    initial.previewText.indexOf('CET6-2023-001') === -1,
    JSON.stringify(initial));

  await evaluate(`document.getElementById('certificates-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(500);
  await screenshot('01-证书详情表单.png');

  await evaluate(`document.querySelectorAll('.cert-item')[0].querySelector('.cert-detail-toggle').click(); true`, false);
  await sleep(300);
  const expanded = await certificateState();
  record('点击「详情」展开机构、编号与年份，并回填原有值',
    expanded.count === 4 && expanded.detailsOpen === 1 &&
    expanded.values[0].issuer === '教育部考试中心' &&
    expanded.values[0].number === 'CET6-2023-001' &&
    expanded.values[0].year === '2023' &&
    expanded.values[0].detailLabels.join('|') === '发证机构|证书编号（选填）|发证年份' &&
    expanded.values[0].toggleExpanded === 'true',
    JSON.stringify(expanded));
  await screenshot('02-证书详情展开.png');

  await evaluate(`(function () {
    var item = document.querySelectorAll('.cert-item')[0];
    var issuer = item.querySelector('.cert-issuer');
    issuer.value = '教育部考试中心（NEEA）';
    issuer.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(400);
  await evaluate(`document.querySelectorAll('.cert-item')[0].querySelector('.cert-year').click(); true`, false);
  await sleep(300);
  const picker = await evaluate(`(function () {
    var popover = document.getElementById('date-popover');
    var month = document.getElementById('date-popover-month');
    var title = document.getElementById('date-popover-title');
    var input = document.querySelectorAll('.cert-item')[0].querySelector('.cert-year');
    return {
      visible: popover && !popover.classList.contains('hidden'),
      yearOnly: document.getElementById('date-popover-fields').classList.contains('is-year-only'),
      monthHidden: month ? month.classList.contains('hidden') : null,
      title: title ? title.textContent.trim() : '',
      readOnly: input ? input.readOnly : null,
      value: input ? input.value : ''
    };
  })()`, false);
  record('证书年份复用年月浮层，只显示年份',
    picker.visible && picker.yearOnly && picker.monthHidden === true &&
    picker.title === '选择年份' && picker.readOnly === true && picker.value === '2023',
    JSON.stringify(picker));

  await evaluate(`(function () {
    var year = document.getElementById('date-popover-year');
    year.value = '2024';
    year.dispatchEvent(new Event('change', { bubbles: true }));
    document.getElementById('date-popover-apply').click();
    return true;
  })()`, false);
  await sleep(700);
  const edited = await certificateState();
  record('修改机构与年份后预览同步更新',
    edited.values[0].issuer === '教育部考试中心（NEEA）' &&
    edited.values[0].year === '2024' &&
    edited.previewText.indexOf('CET-6 · 教育部考试中心（NEEA） · 2024') !== -1,
    JSON.stringify(edited));
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('03-证书详情预览.png');

  await evaluate(`document.getElementById('add-cert').click(); true`, false);
  await sleep(300);
  await evaluate(`(function () {
    var items = document.querySelectorAll('.cert-item');
    var item = items[items.length - 1];
    var name = item.querySelector('.cert-input');
    var issuer = item.querySelector('.cert-issuer');
    var number = item.querySelector('.cert-number');
    var year = item.querySelector('.cert-year');
    name.value = 'AWS Certified Cloud Practitioner';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    issuer.value = 'Amazon Web Services';
    issuer.dispatchEvent(new Event('input', { bubbles: true }));
    number.value = 'AWS-2025-7788';
    number.dispatchEvent(new Event('input', { bubbles: true }));
    year.value = '2025';
    year.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(700);
  const added = await certificateState();
  record('添加证书并填写详情后预览出现新条目',
    added.count === 5 && added.values[4].name === 'AWS Certified Cloud Practitioner' &&
    added.values[4].issuer === 'Amazon Web Services' && added.values[4].year === '2025' &&
    added.previewText.indexOf('AWS Certified Cloud Practitioner · Amazon Web Services · 2025') !== -1,
    JSON.stringify(added));

  const draftText = await exportDraft();
  const draft = JSON.parse(draftText || '{}');
  const exported = (draft.manuscripts || []).filter((item) => item.name === '证书详情测试稿')[0];
  record('证书详情与旧 certificates 字符串一起写入导出 JSON',
    Boolean(exported) && Array.isArray(exported.data.certificateDetails) &&
    exported.data.certificateDetails.length === 5 &&
    exported.data.certificateDetails[0].issuer === '教育部考试中心（NEEA）' &&
    exported.data.certificateDetails[0].year === '2024' &&
    exported.data.certificateDetails[4].name === 'AWS Certified Cloud Practitioner' &&
    exported.data.certificates.indexOf('AWS Certified Cloud Practitioner') !== -1,
    JSON.stringify(exported && { certificates: exported.data.certificates, certificateDetails: exported.data.certificateDetails }));

  await evaluate(`document.querySelectorAll('.cert-item')[0].querySelector('.chip-move-down').click(); true`, false);
  await sleep(700);
  const moved = await certificateState();
  record('排序时证书详情跟随条目移动',
    moved.values[0].name === '普通话二级甲等' && moved.values[0].issuer === '国家语言文字工作委员会' &&
    moved.values[1].name === 'CET-6' && moved.values[1].issuer === '教育部考试中心（NEEA）' &&
    moved.previewText.indexOf('普通话二级甲等 · 国家语言文字工作委员会 · 2022') <
      moved.previewText.indexOf('CET-6 · 教育部考试中心（NEEA） · 2024'),
    JSON.stringify(moved));

  await switchTo('证书详情对照稿');
  await sleep(900);
  const simple = await certificateState();
  record('旧稿没有 certificateDetails 时继续按简单证书字符串渲染',
    simple.count === 2 && simple.values.every(function (item) { return !item.issuer && !item.number && !item.year; }) &&
    simple.previewText.indexOf('CET-6') !== -1 && simple.previewText.indexOf('教育部考试中心') === -1,
    JSON.stringify(simple));

  await switchTo('证书详情测试稿');
  await sleep(900);
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await certificateState();
  record('英文界面证书详情表单同步翻译',
    english.values[0].toggleText === 'Details' &&
    english.values[0].detailLabels.join('|') === 'Issuing authority|Certificate no. (optional)|Year issued' &&
    english.values[0].issuerPlaceholder === 'Issuing authority, e.g. Ministry of Education' &&
    english.values[0].numberPlaceholder === 'Certificate no. (optional)' &&
    english.values[0].yearPlaceholder === 'Click to choose a year (optional)',
    JSON.stringify(english));
  await evaluate(`document.getElementById('certificates-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(400);
  await screenshot('04-英文证书详情.png');

  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(500);
  const mobile = await evaluate(`(function () {
    var card = document.querySelector('.cert-item');
    var detail = card ? card.querySelector('.cert-detail') : null;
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
  await evaluate(`document.querySelector('.cert-detail-toggle').click(); true`, false);
  await sleep(350);
  const mobileDetail = await evaluate(`(function () {
    var card = document.querySelector('.cert-item');
    var detail = card ? card.querySelector('.cert-detail') : null;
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
  record('390px 窄屏证书详情不横向溢出',
    mobile.scrollWidth <= 390 && mobile.cardLeft >= 0 && mobile.cardRight <= 390 &&
    (!mobile.formScrollWidth || mobile.formScrollWidth <= mobile.formClientWidth + 1) &&
    mobileDetail.detailWidth > 0 && mobileDetail.detailLeft >= 0 && mobileDetail.detailRight <= 390 &&
    mobileDetail.formScrollWidth <= mobileDetail.formClientWidth + 1,
    JSON.stringify({ mobile, mobileDetail }));
  await evaluate(`document.getElementById('certificates-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  await screenshot('05-移动端证书详情.png');

  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);

  const templatePageAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(detailedData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      var html = render.pages.map(function (page) { return page.outerHTML || page.textContent || ''; }).join('');
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length, hasNumber: html.indexOf('CET6-2023-001') !== -1 });
    }
    return results;
  })()`, true);
  record('带机构与年份的证书在 14 套模板均保持单页且无排版警告',
    templatePageAudit.length === 14 && templatePageAudit.every(function (item) { return item.pages === 1 && item.warnings === 0 && item.hasNumber === false; }),
    JSON.stringify(templatePageAudit));

  const manyCertificateAudit = await evaluate(`(async function () {
    var data = ${JSON.stringify(manyCertificateData)};
    var list = window.templateRegistry || [];
    var results = [];
    for (var i = 0; i < list.length; i++) {
      var render = await window.ResumeLayout.renderResume({ data: data, templateId: list[i].id });
      results.push({ id: list[i].id, pages: render.pages.length, warnings: (render.warnings || []).length });
    }
    return results;
  })()`, true);
  record('12 条带详情证书在 14 套模板均保持单页且无排版警告',
    manyCertificateAudit.length === 14 && manyCertificateAudit.every(function (item) { return item.pages === 1 && item.warnings === 0; }),
    JSON.stringify(manyCertificateAudit));

  await switchTo('十二条证书记录稿');
  await sleep(1400);
  const manyApp = await evaluate(`(function () {
    var preview = document.getElementById('preview-canvas');
    return {
      certRows: document.querySelectorAll('.cert-item').length,
      pages: preview ? preview.querySelectorAll('.resume-page').length : 0,
      text: preview ? preview.textContent.replace(/\\s+/g, ' ').trim() : ''
    };
  })()`, false);
  record('工作台打开 12 条证书稿仍保持单页',
    manyApp.certRows === 12 && manyApp.pages === 1 && manyApp.text.indexOf('急救员证 · 测试发证机构 · 2013') !== -1,
    JSON.stringify(manyApp));
  await evaluate(`document.getElementById('preview-canvas').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(450);
  await screenshot('06-十二条证书单页.png');

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  socket.close();
  chrome.kill();
  console.log(`\n${results.filter((item) => item.ok).length}/${results.length} certificate detail tests`);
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
