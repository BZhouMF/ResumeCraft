// C10-A 端到端回归：模板功能差异化（技能样式 / 日期格式 / 经历版式）
// 运行：node tests/run-template-variants-tests.mjs
// 覆盖：只有声明支持的模板才出现对应选项与渲染差异、未声明模板忽略选项、
//       技能胶囊/单行/双列、日期点分/年月、经历时间线、页数不变、样式进稿件数据、中英文案。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-variant-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到测试稿：${fixturePath}`);
  process.exit(1);
}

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
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(800);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1800);

  await evaluate(`window.__vRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__vRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__vWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__vRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 9000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__vSwitchTo = function (keyword) {
    return new Promise(function (res) {
      var items = Array.from(document.querySelectorAll('.manuscript-item'));
      var item = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.indexOf(keyword) !== -1; })[0];
      if (!item) { res(false); return; }
      window.__vRenderCount = 0;
      item.click();
      window.__vWait().then(function () { res(true); });
    });
  };
  window.__vExport = function () {
    return new Promise(function (res) {
      if (!window.__vExportHooked) {
        window.__vExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__vDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__vDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__vDraft || Date.now() - started > 8000) { res(window.__vDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__vBase = {
    fullname: '变体测试', jobIntention: '前端开发工程师', phone: '13800138000', email: 'v@example.com',
    education: [{ school: '浙江大学', major: '计算机', degree: '本科', start: '2016-09', end: '2020-06' }],
    experience: [
      { company: '甲公司', position: '前端', start: '2020-07', end: '2022-09', description: '负责业务开发。' },
      { company: '乙公司', position: '高级前端', start: '2022-10', end: '至今', description: '负责架构。' }
    ],
    skills: 'JavaScript, TypeScript, Vue, React, Node.js, Vite',
    honors: '一等奖学金', certificates: 'CET-6', selfIntro: '测试用自评。'
  };
  window.__vRun = function (templateId, features) {
    var host = document.getElementById('__vhost') || (function () {
      var h = document.createElement('div');
      h.id = '__vhost';
      h.style.cssText = 'position:fixed;left:0;top:-40000px;width:800px;';
      document.body.appendChild(h);
      return h;
    })();
    host.innerHTML = '';
    var data = JSON.parse(JSON.stringify(window.__vBase));
    data.features = features || {};
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
      rendered.pages.forEach(function (page) { host.appendChild(page); });
      var page = host.querySelector('.resume-page');
      var chips = page.querySelector('[data-resume-type="chips"]');
      var entries = Array.from(page.querySelectorAll('[data-resume-section="experience"][data-resume-type="entry"]'))
        .map(function (el) { return el.textContent.replace(/\\s+/g, ' ').trim(); });
      return {
        pages: rendered.pages.length,
        chipStyle: chips ? chips.getAttribute('data-chip-style') || '' : '',
        chipText: chips ? chips.textContent.replace(/\\s+/g, ' ').trim() : '',
        chipCount: chips ? chips.querySelectorAll('span').length : 0,
        hasGrid: Boolean(chips && chips.querySelector('div[style*="grid-template-columns"]')),
        timelineDots: Array.from(page.querySelectorAll('[data-resume-section="experience"] span'))
          .filter(function (span) { return (span.getAttribute('style') || '').indexOf('border-radius:50%') !== -1; }).length,
        entries: entries
      };
    });
  };
  window.__vVariantRows = function () {
    return Array.from(document.querySelectorAll('#variant-rows .variant-row')).map(function (row) {
      return {
        name: row.querySelector('.variant-name').textContent.trim(),
        options: Array.from(row.querySelectorAll('.seg-btn')).map(function (btn) { return btn.textContent.trim(); }),
        active: (row.querySelector('.seg-btn.is-active') || {}).textContent
      };
    });
  };
  true`, false);

  // 1. 能力声明
  const declared = await evaluate(`({
    t1: (window.ResumeTemplates['1'].features || {}).variants || null,
    t2: window.ResumeTemplates['2'].features.variants,
    t6: window.ResumeTemplates['6'].features.variants,
    t11: window.ResumeTemplates['11'].features.variants,
    t12: window.ResumeTemplates['12'].features.variants,
    t13: window.ResumeTemplates['13'].features.variants
  })`, false);
  record('技能样式只声明给 2/6/12/13',
    declared.t2.skillStyle.join(',') === 'inline' &&
    declared.t6.skillStyle.join(',') === 'columns' &&
    declared.t12.skillStyle.join(',') === 'inline' &&
    declared.t13.skillStyle.join(',') === 'inline' &&
    !declared.t1,
    't1=' + JSON.stringify(declared.t1));
  record('日期格式只声明给 11/12',
    declared.t11.dateStyle.join(',') === 'dot,month' && declared.t12.dateStyle.join(',') === 'dot,month' &&
    !declared.t2.dateStyle, 't2=' + JSON.stringify(declared.t2));

  // 2. 技能样式：胶囊 / 单行 / 双列
  const t2Default = await evaluate(`window.__vRun('2', {})`, true);
  const t2Inline = await evaluate(`window.__vRun('2', { skillStyle: 'inline' })`, true);
  record('极简黑白灰默认仍是胶囊', t2Default.chipCount === 6 && !t2Default.chipText.includes(' · '), String(t2Default.chipCount));
  record('极简黑白灰选「单行」后技能用 · 串联',
    t2Inline.chipText.indexOf('JavaScript·TypeScript') !== -1 && t2Inline.chipCount === 11,
    t2Inline.chipText.slice(0, 40));
  record('未声明的双列在该模板被忽略（仍是胶囊）',
    JSON.stringify(await evaluate(`window.__vRun('2', { skillStyle: 'columns' })`, true)) === JSON.stringify(t2Default), '');
  const t6Default = await evaluate(`window.__vRun('6', {})`, true);
  const t6Columns = await evaluate(`window.__vRun('6', { skillStyle: 'columns' })`, true);
  record('杂志衬线默认单列、选「双列」后出现两列网格',
    !t6Default.hasGrid && t6Columns.hasGrid, 'default=' + t6Default.hasGrid + ' columns=' + t6Columns.hasGrid);
  record('技能样式不改变页数',
    t2Default.pages === t2Inline.pages && t6Default.pages === t6Columns.pages,
    [t2Default.pages, t2Inline.pages, t6Default.pages, t6Columns.pages].join('/'));

  const t6Timeline = await evaluate(`window.__vRun('6', { experienceLayout: 'timeline' })`, true);
  record('杂志衬线默认无时间线圆点', t6Default.timelineDots === 0, String(t6Default.timelineDots));
  record('杂志衬线选「时间线」后每条经历出现圆点',
    t6Timeline.timelineDots >= 2 && t6Timeline.timelineDots === t6Timeline.entries.length,
    'dots=' + t6Timeline.timelineDots + ' entries=' + t6Timeline.entries.length);
  record('未声明时间线的模板忽略该选项',
    (await evaluate(`window.__vRun('1', { experienceLayout: 'timeline' })`, true)).timelineDots === 0, '');

  // 3. 日期格式
  const t11Default = await evaluate(`window.__vRun('11', {})`, true);
  const t11Dot = await evaluate(`window.__vRun('11', { dateStyle: 'dot' })`, true);
  const t11Month = await evaluate(`window.__vRun('11', { dateStyle: 'month' })`, true);
  record('学术履历默认保留原写法',
    t11Default.entries.some((line) => line.indexOf('2020-07') !== -1), t11Default.entries[0] || '');
  record('学术履历「点分」输出 2020.07',
    t11Dot.entries.some((line) => line.indexOf('2020.07') !== -1), t11Dot.entries[0] || '');
  record('学术履历「年月」输出 2020年7月',
    t11Month.entries.some((line) => line.indexOf('2020年7月') !== -1), t11Month.entries[0] || '');
  const t1Ignored = await evaluate(`window.__vRun('1', { dateStyle: 'dot' })`, true);
  record('未声明日期格式的模板忽略该选项',
    t1Ignored.entries.some((line) => line.indexOf('2020-07') !== -1) &&
    !t1Ignored.entries.some((line) => line.indexOf('2020.07') !== -1), t1Ignored.entries[0] || '');

  // 4. 面板按当前模板显示能力
  await evaluate(`window.__vSwitchTo('极简黑白灰')`, true);
  const panelT2 = await evaluate(`({ rows: window.__vVariantRows(), hidden: document.getElementById('variant-field').classList.contains('hidden') })`, false);
  record('切到极简黑白灰：面板出现「技能显示」且只有模板默认/单行',
    !panelT2.hidden && panelT2.rows.length === 1 && panelT2.rows[0].name === '技能显示' &&
    panelT2.rows[0].options.join(',') === '模板默认,单行', JSON.stringify(panelT2.rows));

  await evaluate(`(function () {
    var row = document.querySelectorAll('#variant-rows .variant-row')[0];
    var btn = Array.from(row.querySelectorAll('.seg-btn')).filter(function (b) { return b.getAttribute('data-value') === 'inline'; })[0];
    if (btn) btn.click();
    return Boolean(btn);
  })()`, false);
  await evaluate(`window.__vWait()`, true);
  const uiInline = await evaluate(`(function () {
    var chips = document.querySelector('#preview-canvas [data-resume-type="chips"]');
    var active = document.querySelector('#variant-rows .seg-btn.is-active');
    return { text: chips ? chips.textContent.replace(/\\s+/g, ' ').trim().slice(0, 40) : '', active: active ? active.textContent.trim() : '' };
  })()`, false);
  record('面板选「单行」后预览技能同步变化', uiInline.text.indexOf('·') !== -1 && uiInline.text.indexOf('Vue·React') !== -1 && uiInline.active === '单行', uiInline.text);

  // 5. 落库与不串稿
  const draft = JSON.parse(await evaluate(`window.__vExport()`, true));
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = draft.manuscripts.filter((item) => item.name === activeName)[0];
  record('导出 JSON 保存 features.skillStyle',
    Boolean(entry) && entry.data.features && entry.data.features.skillStyle === 'inline',
    JSON.stringify(entry && entry.data.features));

  await evaluate(`window.__vSwitchTo('专业侧栏')`, true);
  const panelT1 = await evaluate(`({ hidden: document.getElementById('variant-field').classList.contains('hidden'), rows: window.__vVariantRows() })`, false);
  record('切到专业侧栏：版式组隐藏', panelT1.hidden && panelT1.rows.length === 0, JSON.stringify(panelT1.rows));

  await evaluate(`window.__vSwitchTo('学术履历')`, true);
  const panelT11 = await evaluate(`({ rows: window.__vVariantRows(), hidden: document.getElementById('variant-field').classList.contains('hidden') })`, false);
  record('切到学术履历：出现「日期格式」三档',
    !panelT11.hidden && panelT11.rows.length === 1 && panelT11.rows[0].name === '日期格式' &&
    panelT11.rows[0].options.join(',') === '模板默认,2024.09,2024年9月', JSON.stringify(panelT11.rows[0]));

  await evaluate(`window.__vSwitchTo('杂志衬线')`, true);
  const panelT6 = await evaluate(`({ rows: window.__vVariantRows(), hidden: document.getElementById('variant-field').classList.contains('hidden') })`, false);
  record('切到杂志衬线：出现「技能显示」「经历版式」两组',
    !panelT6.hidden && panelT6.rows.length === 2 && panelT6.rows[0].name === '技能显示' &&
    panelT6.rows[1].name === '经历版式' && panelT6.rows[1].options.join(',') === '模板默认,时间线',
    JSON.stringify(panelT6.rows));
  await evaluate(`(function () {
    var row = document.querySelectorAll('#variant-rows .variant-row')[1];
    var btn = Array.from(row.querySelectorAll('.seg-btn')).filter(function (b) { return b.getAttribute('data-value') === 'timeline'; })[0];
    if (btn) btn.click();
    return Boolean(btn);
  })()`, false);
  await evaluate(`window.__vWait()`, true);
  const uiTimeline = await evaluate(`(function () {
    var spans = Array.from(document.querySelectorAll('#preview-canvas [data-resume-section="experience"] span'));
    return {
      dots: spans.filter(function (span) { return (span.getAttribute('style') || '').indexOf('border-radius:50%') !== -1; }).length,
      entries: document.querySelectorAll('#preview-canvas [data-resume-section="experience"][data-resume-type="entry"]').length
    };
  })()`, false);
  record('面板选「时间线」后预览经历出现圆点', uiTimeline.dots >= 1 && uiTimeline.dots === uiTimeline.entries,
    'dots=' + uiTimeline.dots + ' entries=' + uiTimeline.entries);

  // 6. 英文文案
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const enPanel = await evaluate(`({ rows: window.__vVariantRows(), label: document.querySelector('#variant-field .style-label').textContent.trim() })`, false);
  record('英文界面：版式组标签与技能/经历选项翻译',
    enPanel.label === 'Layout' && enPanel.rows[0].options.join(',') === 'Template default,Two columns' &&
    enPanel.rows[1].options.join(',') === 'Template default,Timeline',
    enPanel.label + ' / ' + enPanel.rows.map((row) => row.options.join(',')).join(' | '));
  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} template-variant tests`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error('FAILED:', error.message);
  console.log(consoleErrors.join('\n'));
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
