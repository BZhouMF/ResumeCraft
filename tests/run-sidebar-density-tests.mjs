// 侧栏间距与页脚安全回归：第 1 页侧栏保持模板自然节奏，正文不压到页脚（C9 匀布已按用户反馈移除，C15 补页脚安全）。
// 运行：node tests/run-sidebar-density-tests.mjs
// 覆盖：专业侧栏等 7 套整列侧栏不再被 space-between 摊开、同节条目紧凑、
//       章节间距受控、底部留白、50/100/150% 不溢出、中英文一致、重复渲染稳定；
//       14 套模板 100/105/110/150% 正文不越过主栏底边或页脚。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-sidebar-density-')));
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
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const columnIds = ['1', '3', '4', '7', '8', '12', '13'];
const allTemplateIds = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'];
const shortData = {};
for (const id of columnIds) {
  const manuscript = fixture.manuscripts.find((item) => item.id === `test-short-${id}`);
  if (!manuscript) {
    console.error(`测试稿里找不到 test-short-${id}`);
    process.exit(1);
  }
  shortData[id] = manuscript.data;
}
const longData = {};
for (const id of allTemplateIds) {
  const manuscript = fixture.manuscripts.find((item) => item.id === `test-long-${id}`);
  if (!manuscript) {
    console.error(`测试稿里找不到 test-long-${id}`);
    process.exit(1);
  }
  longData[id] = manuscript.data;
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
  await sleep(1200);
  await waitUntil(`Boolean(window.ResumeLayout && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`window.__sd = {
    data: ${JSON.stringify(shortData)},
    longData: ${JSON.stringify(longData)},
    render: async function (templateId, scale, lang, dataset) {
      var source = dataset === 'long' ? window.__sd.longData : window.__sd.data;
      var data = JSON.parse(JSON.stringify(source[templateId]));
      data.style = { fontScale: scale };
      return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: lang || 'zh' });
    },
    geom: function (page) {
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;pointer-events:none;';
      host.appendChild(page);
      document.body.appendChild(host);
      try {
        var slot = host.querySelector('[data-slot="sidebar"]');
        if (!slot) return null;
        var blocks = Array.from(slot.children).filter(function (node) {
          return node.classList && node.classList.contains('resume-block');
        });
        var rects = blocks.map(function (block) {
          var rect = block.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, height: rect.height };
        });
        var slotRect = slot.getBoundingClientRect();
        var gaps = [];
        var sections = [];
        var within = [];
        var between = [];
        for (var i = 0; i < rects.length; i += 1) {
          sections.push(blocks[i].getAttribute('data-resume-section') || '');
          if (i > 0) {
            var gap = Math.round(rects[i].top - rects[i - 1].bottom);
            gaps.push(gap);
            if (sections[i] === sections[i - 1]) within.push(gap); else between.push(gap);
          }
        }
        // 页面底部安全：正文块不能越过主栏底边，更不能进入固定页脚区域。
        var main = host.querySelector('.resume-main');
        var footer = host.querySelector('footer');
        var mainRect = main ? main.getBoundingClientRect() : slotRect;
        var footerRect = footer ? footer.getBoundingClientRect() : null;
        var contentBlocks = Array.from(slot.querySelectorAll('.resume-block'));
        var blockOverflow = 0;
        var footerHits = 0;
        contentBlocks.forEach(function (block) {
          var rect = block.getBoundingClientRect();
          blockOverflow = Math.max(blockOverflow, rect.bottom - mainRect.bottom);
          if (footerRect && rect.bottom > footerRect.top + 0.5) footerHits += 1;
        });
        return {
          air: slot.getAttribute('data-sidebar-fill'),
          justify: window.getComputedStyle(slot).justifyContent,
          display: window.getComputedStyle(slot).display,
          slotH: slot.clientHeight,
          scrollH: slot.scrollHeight,
          blocks: rects.length,
          gaps: gaps,
          sections: sections,
          maxWithin: within.length ? Math.max.apply(null, within) : 0,
          maxBetween: between.length ? Math.max.apply(null, between) : 0,
          max: gaps.length ? Math.max.apply(null, gaps) : 0,
          bottomGap: rects.length ? Math.round(slotRect.bottom - rects[rects.length - 1].bottom) : 0,
          overflow: rects.length ? Math.max(0, Math.round(rects[rects.length - 1].bottom - slotRect.bottom)) : 0,
          mainBottom: Math.round(mainRect.bottom * 10) / 10,
          footerTop: footerRect ? Math.round(footerRect.top * 10) / 10 : null,
          slotOverflow: Math.max(0, Math.round((slotRect.bottom - mainRect.bottom) * 10) / 10),
          blockOverflow: Math.max(0, Math.round(blockOverflow * 10) / 10),
          footerHits: footerHits
        };
      } finally {
        host.remove();
      }
    },
    safety: function (page) {
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;pointer-events:none;';
      host.appendChild(page);
      document.body.appendChild(host);
      try {
        var main = host.querySelector('.resume-main');
        var slot = host.querySelector('[data-slot="main"]');
        var footer = host.querySelector('footer');
        if (!main || !slot) return null;
        var mainRect = main.getBoundingClientRect();
        var slotRect = slot.getBoundingClientRect();
        var footerRect = footer ? footer.getBoundingClientRect() : null;
        var blocks = Array.from(host.querySelectorAll('.resume-block'));
        var blockOverflow = 0;
        var footerHits = 0;
        blocks.forEach(function (block) {
          var rect = block.getBoundingClientRect();
          blockOverflow = Math.max(blockOverflow, rect.bottom - mainRect.bottom);
          if (footerRect && rect.bottom > footerRect.top + 0.5) footerHits += 1;
        });
        return {
          blocks: blocks.length,
          mainBottom: Math.round(mainRect.bottom * 10) / 10,
          footerTop: footerRect ? Math.round(footerRect.top * 10) / 10 : null,
          slotOverflow: Math.max(0, Math.round((slotRect.bottom - mainRect.bottom) * 10) / 10),
          blockOverflow: Math.max(0, Math.round(blockOverflow * 10) / 10),
          footerHits: footerHits
        };
      } finally {
        host.remove();
      }
    }
  };`, false);

  const measure = async (templateId, scale, lang = 'zh') => evaluate(`(async function () {
    var result = await window.__sd.render('${templateId}', ${scale}, '${lang}');
    return { pages: result.pages.length, warnings: result.warnings.length, geom: window.__sd.geom(result.pages[0].cloneNode(true)) };
  })()`, true);

  // 模板 1「专业侧栏模板」是用户反馈的主样本。
  const t1 = await measure('1', 1);
  record('模板 1 在 100% 下不再匀布',
    t1.geom && t1.geom.air === null && t1.geom.justify !== 'space-between' && t1.geom.gaps.length === 13,
    'air=' + (t1.geom && t1.geom.air) + ' justify=' + (t1.geom && t1.geom.justify) + ' gaps=' + (t1.geom ? t1.geom.gaps.length : 0));
  record('模板 1 的荣誉 / 证书条目之间保持紧凑行距',
    t1.geom && t1.geom.maxWithin <= 8,
    'within=' + (t1.geom && t1.geom.maxWithin) + ' gaps=' + (t1.geom ? t1.geom.gaps.join('/') : ''));
  record('模板 1 的章节之间保持受控留白',
    t1.geom && t1.geom.maxBetween <= 24,
    'between=' + (t1.geom && t1.geom.maxBetween));
  record('模板 1 的空余留在侧栏底部，而不是摊进每条之间',
    t1.geom && t1.geom.bottomGap > 100 && t1.geom.overflow === 0,
    'bottomGap=' + (t1.geom && t1.geom.bottomGap) + ' overflow=' + (t1.geom && t1.geom.overflow));

  const t1Small = await measure('1', 0.5);
  record('模板 1 在 50% 下条目间距随字号收紧',
    t1Small.geom && t1Small.geom.air === null && t1Small.geom.maxWithin <= 4,
    'within=' + (t1Small.geom && t1Small.geom.maxWithin) + ' gaps=' + (t1Small.geom ? t1Small.geom.gaps.join('/') : ''));
  record('模板 1 在 50% 下章节间距与底部留白都正常',
    t1Small.geom && t1Small.geom.maxBetween <= 12 && t1Small.geom.bottomGap > 500 && t1Small.geom.overflow === 0,
    'between=' + (t1Small.geom && t1Small.geom.maxBetween) + ' bottomGap=' + (t1Small.geom && t1Small.geom.bottomGap));

  const t3 = await measure('3', 1);
  record('模板 3 在 100% 下保持自然紧凑间距',
    t3.geom && t3.geom.air === null && t3.geom.max <= 24,
    'max=' + (t3.geom && t3.geom.max) + ' gaps=' + (t3.geom ? t3.geom.gaps.join('/') : ''));
  const t3Small = await measure('3', 0.5);
  record('模板 3 在 50% 下间距不超过 12px',
    t3Small.geom && t3Small.geom.air === null && t3Small.geom.max <= 12,
    'max=' + (t3Small.geom && t3Small.geom.max));

  const t7 = await measure('7', 1);
  record('模板 7 在 100% 下保持自然紧凑间距',
    t7.geom && t7.geom.air === null && t7.geom.max <= 24,
    'max=' + (t7.geom && t7.geom.max));
  const t8 = await measure('8', 1);
  record('模板 8 在 100% 下保持自然紧凑间距',
    t8.geom && t8.geom.air === null && t8.geom.max <= 24,
    'max=' + (t8.geom && t8.geom.max));
  const t8Small = await measure('8', 0.5);
  record('模板 8 在 50% 下间距不超过 12px',
    t8Small.geom && t8Small.geom.air === null && t8Small.geom.max <= 12,
    'max=' + (t8Small.geom && t8Small.geom.max));

  const t12 = await measure('12', 1);
  record('模板 12 在 100% 下保持自然紧凑间距',
    t12.geom && t12.geom.air === null && t12.geom.max <= 24,
    'max=' + (t12.geom && t12.geom.max));
  const t12Small = await measure('12', 0.5);
  record('模板 12 在 50% 下间距不超过 12px',
    t12Small.geom && t12Small.geom.air === null && t12Small.geom.max <= 12,
    'max=' + (t12Small.geom && t12Small.geom.max));

  const t13 = await measure('13', 1);
  record('模板 13 在 100% 下保持自然紧凑间距',
    t13.geom && t13.geom.air === null && t13.geom.max <= 24,
    'max=' + (t13.geom && t13.geom.max));
  const t13Small = await measure('13', 0.5);
  record('模板 13 在 50% 下间距不超过 12px',
    t13Small.geom && t13Small.geom.air === null && t13Small.geom.max <= 12,
    'max=' + (t13Small.geom && t13Small.geom.max));

  // 侧栏溢出到续页时，第一个溢出章节的标题与「补充信息」合并，不能再出现
  // 「补充信息」+「荣誉证书」两个同级连续标题。
  const supplementTitles = await evaluate(`(async function () {
    var result = await window.__sd.render('13', 1, 'zh', 'long');
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:800px;visibility:hidden;pointer-events:none;';
    host.appendChild(result.pages[1].cloneNode(true));
    document.body.appendChild(host);
    try {
      var main = host.querySelector('[data-slot="main"]');
      var blocks = Array.from(main.querySelectorAll('.resume-block')).map(function (node) {
        return {
          type: node.getAttribute('data-resume-type') || '',
          section: node.getAttribute('data-resume-section') || '',
          text: (node.textContent || '').replace(/\\s+/g, ' ').trim()
        };
      });
      var sections = blocks.filter(function (item) { return item.type === 'section'; });
      var adjacent = [];
      for (var i = 1; i < blocks.length; i += 1) {
        if (blocks[i - 1].type === 'section' && blocks[i].type === 'section') {
          adjacent.push(blocks[i - 1].text + ' / ' + blocks[i].text);
        }
      }
      var supplement = sections.filter(function (item) { return item.section === 'supplement'; });
      return {
        sections: sections,
        adjacent: adjacent,
        supplementCount: supplement.length,
        supplementText: supplement.length ? supplement[0].text : ''
      };
    } finally {
      host.remove();
    }
  })()`, true);
  record('侧栏溢出到续页时不再出现「补充信息」双标题',
    supplementTitles.supplementCount === 1 &&
    supplementTitles.supplementText.indexOf('补充信息 · ') === 0 &&
    supplementTitles.adjacent.length === 0,
    'supplement=' + supplementTitles.supplementText + ' adjacent=' + supplementTitles.adjacent.join(' | '));

  const t4 = await measure('4', 1);
  record('墨金商务（模板 4）的参考间距保持不变',
    t4.geom && t4.geom.air === null && t4.geom.max <= 20,
    'max=' + (t4.geom && t4.geom.max) + ' gaps=' + (t4.geom ? t4.geom.gaps.join('/') : ''));

  // 页面底部安全：作品集长稿 105% 是用户截图复现样本。模板 14 的槽位首块有
  // margin-top，若不把它转成槽位 padding-top，槽位会被整体推到页脚下方，末行文字被页脚裁切。
  const footerOne = await evaluate(`(async function () {
    var result = await window.__sd.render('14', 1.05, 'zh', 'long');
    return {
      pages: result.pages.length,
      warnings: result.warnings,
      geoms: result.pages.map(function (page) { return window.__sd.safety(page.cloneNode(true)); })
    };
  })()`, true);
  record('作品集（模板 14）105% 下正文不再压到页脚',
    footerOne.geoms.every((item) => item && item.blockOverflow <= 0.5 && item.footerHits === 0),
    'pages=' + footerOne.pages + ' ' + footerOne.geoms.map((item, index) => (index + 1) + ':' + (item ? item.blockOverflow + '/' + item.footerHits : 'null')).join(' '));

  const footerMatrix = await evaluate(`(async function () {
    var ids = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'];
    var scales = [1, 1.05, 1.1, 1.5];
    var out = {};
    for (var i = 0; i < ids.length; i += 1) {
      out[ids[i]] = [];
      for (var j = 0; j < scales.length; j += 1) {
        var result = await window.__sd.render(ids[i], scales[j], 'zh', 'long');
        var geoms = result.pages.map(function (page) { return window.__sd.safety(page.cloneNode(true)); });
        out[ids[i]].push({
          scale: scales[j],
          pages: result.pages.length,
          warnings: result.warnings.length,
          maxBlock: geoms.reduce(function (max, item) { return Math.max(max, item ? item.blockOverflow : 0); }, 0),
          footerHits: geoms.reduce(function (sum, item) { return sum + (item ? item.footerHits : 0); }, 0)
        });
      }
    }
    return out;
  })()`, true);
  record('14 套模板在 100 / 105 / 110 / 150% 下正文都不越过主栏底边或页脚',
    Object.keys(footerMatrix).every((id) => footerMatrix[id].every((item) =>
      item.warnings === 0 && item.maxBlock <= 0.5 && item.footerHits === 0)),
    Object.keys(footerMatrix).map((id) => id + ':' + footerMatrix[id].map((item) =>
      item.maxBlock + '/' + item.footerHits).join(' ')).join(' '));

  const all100 = await evaluate(`(async function () {
    var ids = ['1', '3', '4', '7', '8', '12', '13'];
    var out = {};
    for (var i = 0; i < ids.length; i += 1) {
      var result = await window.__sd.render(ids[i], 1);
      var geom = window.__sd.geom(result.pages[0].cloneNode(true));
      out[ids[i]] = { air: geom && geom.air, justify: geom && geom.justify, gaps: geom ? geom.gaps : [], bottomGap: geom ? geom.bottomGap : 0 };
    }
    return out;
  })()`, true);
  record('全部整列侧栏模板都不再使用 space-between 匀布，空余留在底部',
    Object.keys(all100).every((id) => all100[id].air === null && all100[id].justify !== 'space-between') &&
    Object.keys(all100).every((id) => all100[id].bottomGap > 0),
    Object.keys(all100).map((id) => id + ':' + all100[id].air + '/bottom=' + all100[id].bottomGap).join(' '));

  const overflowMatrix = await evaluate(`(async function () {
    var ids = ['1', '3', '4', '7', '8', '12', '13'];
    var scales = [1, 0.5, 1.5];
    var out = {};
    for (var i = 0; i < ids.length; i += 1) {
      out[ids[i]] = [];
      for (var j = 0; j < scales.length; j += 1) {
        var result = await window.__sd.render(ids[i], scales[j]);
        var geom = window.__sd.geom(result.pages[0].cloneNode(true));
        out[ids[i]].push({
          pages: result.pages.length,
          warnings: result.warnings.length,
          overflow: geom ? geom.overflow : 0,
          max: geom ? geom.max : 0,
          air: geom ? geom.air : null
        });
      }
    }
    return out;
  })()`, true);
  record('7 套整列侧栏在 50 / 100 / 150% 下都不溢出且不匀布',
    Object.keys(overflowMatrix).every((id) => overflowMatrix[id].every((item) =>
      item.overflow === 0 && item.warnings === 0 && item.air === null)),
    Object.keys(overflowMatrix).map((id) => id + ':' + overflowMatrix[id].map((item) =>
      item.overflow + '/' + item.air).join(' ')).join(' '));

  const en13 = await measure('13', 1, 'en');
  record('英文界面同样保持自然紧凑间距',
    en13.geom && en13.geom.air === null && en13.geom.max <= 24,
    'air=' + (en13.geom && en13.geom.air) + ' max=' + (en13.geom && en13.geom.max));

  const twice = await evaluate(`(async function () {
    var a = await window.__sd.render('1', 0.5);
    var b = await window.__sd.render('1', 0.5);
    return {
      a: window.__sd.geom(a.pages[0].cloneNode(true)).gaps,
      b: window.__sd.geom(b.pages[0].cloneNode(true)).gaps
    };
  })()`, true);
  record('同一输入重复渲染的间距一致',
    JSON.stringify(twice.a) === JSON.stringify(twice.b),
    twice.a.join('/') + ' vs ' + twice.b.join('/'));

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} sidebar-spacing tests`);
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
