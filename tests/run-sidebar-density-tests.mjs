// C9 端到端回归：侧栏密度自适应（第 1 页侧栏内容偏少时匀布）
// 运行：node tests/run-sidebar-density-tests.mjs
// 覆盖：稀疏侧栏命中匀布、几何（贴底 / 间距均匀 / 不重叠 / 不溢出）、
//       横排侧栏跳过、内容够满时不介入、中英文一致、重复渲染稳定。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = mkdtempSync(join(tmpdir(), 'resume-sidebar-density-'));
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
const template4ShortManuscript = fixture.manuscripts.filter((item) => item.id === 'test-short-4')[0];
if (!template4ShortManuscript) {
  console.error('测试稿里找不到 test-short-4（墨金商务单页）');
  process.exit(1);
}
const template4Short = template4ShortManuscript.data;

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

  // 测试数据：默认「稀疏稿」，另有「稠密稿」用来验证内容够满时不介入
  await evaluate(`window.__sd = {
    sparse: {
      fullname: '张三', age: '28', politicalStatus: '群众', phone: '13800000000', email: 'zhangsan@example.com',
      jobIntention: '后端工程师', address: '成都市武侯区', website: '',
      education: [{ school: '某大学', major: '计算机科学与技术', degree: '本科', start: '2016-09', end: '2020-06', courses: '数据结构、操作系统' }],
      experience: [{ company: '某科技公司', role: '后端工程师', start: '2020-07', end: '至今', description: ['负责订单服务的接口与数据一致性'] }],
      projects: [], campus: [], papers: [], patents: [], copyrights: [],
      skills: 'Java, Go, MySQL',
      honors: '年度优秀员工 (2023)',
      certificates: '大学英语六级 (CET-6)',
      selfIntro: '做事踏实，习惯把问题拆到最小再逐项落实。'
    },
    template4: ${JSON.stringify(template4Short)},
    dense: null,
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
        for (var i = 1; i < rects.length; i += 1) gaps.push(Math.round(rects[i].top - rects[i - 1].bottom));
        return {
          air: slot.getAttribute('data-sidebar-fill'),
          justify: window.getComputedStyle(slot).justifyContent,
          slotH: slot.clientHeight,
          scrollH: slot.scrollHeight,
          slotLeft: Math.round(slotRect.left),
          slotRight: Math.round(slotRect.right),
          blocks: rects.length,
          gaps: gaps,
          contentH: rects.length ? Math.round(rects[rects.length - 1].bottom - rects[0].top) : 0,
          bottomGap: rects.length ? Math.round(slotRect.bottom - rects[rects.length - 1].bottom) : 0,
          topGap: rects.length ? Math.round(rects[0].top - slotRect.top) : 0,
          overflowX: rects.filter(function (rect) { return rect.left < slotRect.left - 1 || rect.right > slotRect.right + 1; }).length,
          overlap: rects.filter(function (rect, index) { return index > 0 && rect.top < rects[index - 1].bottom - 1; }).length
        };
      } finally {
        host.remove();
      }
    }
  };
  // 稠密稿：侧栏（证书 / 技能 / 荣誉）塞到接近满页
  (function () {
    var honors = [];
    for (var i = 1; i <= 26; i += 1) honors.push('第 ' + i + ' 项行业奖项与专项表彰 (20' + (10 + i % 10) + ')');
    var certs = [];
    for (var j = 1; j <= 14; j += 1) certs.push('第 ' + j + ' 项职业资格证书（长期有效）');
    var chips = [];
    for (var k = 1; k <= 18; k += 1) chips.push('技能项 ' + k);
    window.__sd.dense = Object.assign({}, window.__sd.sparse, {
      honors: honors.join('\\n'),
      certificates: certs.join('\\n'),
      skills: chips.join(', '),
      selfIntro: '十年一线经验，长期负责交易链路的稳定性与容量治理，习惯用数据说话，也愿意把复杂问题写成能被别人复用的文档。'
    });
  })();
  window.__sd.render = async function (data, templateId, lang) {
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: lang || 'zh' });
  };
  true`, false);

  // 1. 稀疏稿（模板 13：侧栏装证书 / 技能 / 荣誉）应命中匀布
  const sparse13 = await evaluate(`(async function () {
    var result = await window.__sd.render(window.__sd.sparse, '13');
    var geom = window.__sd.geom(result.pages[0].cloneNode(true));
    return { stats: result.stats, warnings: result.warnings, geom: geom, pages: result.pages.length };
  })()`, true);
  record('稀疏稿把侧栏判定为偏空并匀布', sparse13.stats.sidebarAir === true &&
    sparse13.geom.air === 'air' && sparse13.geom.justify === 'space-between',
    'fill=' + sparse13.stats.sidebarFillRatio + ' air=' + sparse13.geom.air + ' justify=' + sparse13.geom.justify);
  record('填充率低于阈值才介入（0.72）', sparse13.stats.sidebarFillRatio < 0.72,
    String(sparse13.stats.sidebarFillRatio));
  record('匀布后最后一块贴近侧栏底部', sparse13.geom.bottomGap <= 30 &&
    sparse13.geom.contentH > sparse13.geom.slotH * 0.8,
    'bottomGap=' + sparse13.geom.bottomGap + ' contentH=' + sparse13.geom.contentH + '/' + sparse13.geom.slotH);
  const gapSpread = Math.max(...sparse13.geom.gaps) - Math.min(...sparse13.geom.gaps);
  record('匀布后块间距均匀（极差 ≤ 8px）', gapSpread <= 8, sparse13.geom.gaps.join('/') + ' spread=' + gapSpread);
  record('匀布不产生溢出与重叠', sparse13.geom.scrollH <= sparse13.geom.slotH + 1 &&
    sparse13.geom.overflowX === 0 && sparse13.geom.overlap === 0 &&
    sparse13.warnings.length === 0,
    'scrollH=' + sparse13.geom.scrollH + '/' + sparse13.geom.slotH +
    ' overflowX=' + sparse13.geom.overflowX + ' overlap=' + sparse13.geom.overlap +
    ' warnings=' + sparse13.warnings.length);

  // 2. 多套模板都按同一口径判定
  const perTemplate = await evaluate(`(async function () {
    var out = {};
    var ids = ['1', '3', '4', '5', '7', '8', '11', '12', '13', '14', '2', '9', '10'];
    for (var i = 0; i < ids.length; i += 1) {
      var result = await window.__sd.render(window.__sd.sparse, ids[i]);
      var geom = window.__sd.geom(result.pages[0].cloneNode(true));
      out[ids[i]] = {
        air: geom ? geom.air : null,
        fill: result.stats.sidebarFillRatio,
        bottomGap: geom ? geom.bottomGap : null,
        overflow: geom ? (geom.scrollH > geom.slotH + 1 ? 1 : 0) : 0
      };
    }
    return out;
  })()`, true);
  // 整列侧栏模板才适用（5 / 11 的 sidebar 是页眉色带，2 / 14 是横排，9 / 10 自带居中）
  const columnIds = ['1', '3', '4', '7', '8', '12', '13'];
  const columnAir = columnIds.filter((id) => perTemplate[id] && perTemplate[id].air === 'air');
  record('竖排整列侧栏模板在稀疏稿上都匀布', columnAir.length === columnIds.length,
    columnIds.map((id) => id + ':' + (perTemplate[id] ? perTemplate[id].air : 'none')).join(' '));
  record('匀布后各模板都不溢出', Object.keys(perTemplate).every((id) => perTemplate[id].overflow === 0),
    Object.keys(perTemplate).filter((id) => perTemplate[id].overflow).join(','));
  record('色带 / 横排侧栏（模板 2 / 5 / 9 / 10 / 11 / 14）不介入', ['2', '5', '9', '10', '11', '14'].every((id) =>
    perTemplate[id] && perTemplate[id].air === null),
    ['2', '5', '9', '10', '11', '14'].map((id) => id + ':' + (perTemplate[id] && perTemplate[id].air)).join(' '));

  // 2b. 字号缩放不能改变密度判定：模板 4 在 100% 时填充率 0.721（刚好不匀布），
  // 以前缩小字号后内容矩形变小、填充率跌到 0.72 以下，会误触匀布把 14 个侧栏块拉开。
  const template4Scales = await evaluate(`(async function () {
    var out = {};
    var scales = [1, 0.5, 0.9, 1.04, 1.5];
    for (var i = 0; i < scales.length; i += 1) {
      var scale = scales[i];
      var data = Object.assign({}, window.__sd.template4, { style: { fontScale: scale } });
      var result = await window.__sd.render(data, '4');
      var geom = window.__sd.geom(result.pages[0].cloneNode(true));
      out[String(scale)] = {
        fill: result.stats.sidebarFillRatio,
        air: result.stats.sidebarAir,
        attr: geom ? geom.air : null,
        justify: geom ? geom.justify : '',
        gaps: geom ? geom.gaps : [],
        maxGap: geom && geom.gaps.length ? Math.max.apply(null, geom.gaps) : 0,
        pages: result.pages.length
      };
    }
    return out;
  })()`, true);
  const scaleKeys = ['1', '0.5', '0.9', '1.04'];
  const baseFill = template4Scales['1'].fill;
  record('模板 4 在 50%–104% 字号下侧栏密度判定一致且按 100% 基线算填充率',
    scaleKeys.every((key) => template4Scales[key].air === false && template4Scales[key].attr === null) &&
    scaleKeys.every((key) => Math.abs(template4Scales[key].fill - baseFill) < 0.002),
    scaleKeys.map((key) => key + ':fill=' + template4Scales[key].fill + '/air=' + template4Scales[key].attr).join(' '));
  record('模板 4 在 150% 分页后侧栏间隙仍受控',
    template4Scales['1.5'].pages >= 2 &&
    template4Scales['1.5'].gaps.length >= 8 &&
    template4Scales['1.5'].maxGap <= 20,
    'pages=' + template4Scales['1.5'].pages + ' air=' + template4Scales['1.5'].attr +
    ' gaps=' + template4Scales['1.5'].gaps.join('/') + ' max=' + template4Scales['1.5'].maxGap);
  record('模板 4 缩到 90% 时荣誉 / 证书间距不被拉宽',
    template4Scales['0.9'].justify !== 'space-between' &&
    template4Scales['0.9'].gaps.length >= 10 &&
    template4Scales['0.9'].maxGap <= 20,
    'justify=' + template4Scales['0.9'].justify + ' gaps=' + template4Scales['0.9'].gaps.join('/') +
    ' max=' + template4Scales['0.9'].maxGap);

  // 2c. 全模板口径：填充率必须按 100% 基线测量，不能随字号缩放漂移
  const scaleMatrix = await evaluate(`(async function () {
    var ids = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13', '14'];
    var scales = [1, 0.5, 1.5];
    var out = {};
    for (var i = 0; i < ids.length; i += 1) {
      out[ids[i]] = [];
      for (var j = 0; j < scales.length; j += 1) {
        var data = Object.assign({}, window.__sd.sparse, { style: { fontScale: scales[j] } });
        var result = await window.__sd.render(data, ids[i]);
        out[ids[i]].push({ fill: result.stats.sidebarFillRatio, air: result.stats.sidebarAir });
      }
    }
    return out;
  })()`, true);
  record('14 套模板的侧栏填充率不随字号缩放漂移',
    Object.keys(scaleMatrix).every((id) => {
      var values = scaleMatrix[id].map((item) => item.fill);
      return Math.max.apply(null, values) - Math.min.apply(null, values) < 0.002;
    }),
    Object.keys(scaleMatrix).map((id) => id + ':' + scaleMatrix[id].map((item) => item.fill).join('/')).join(' '));
  record('14 套模板在 50 / 100 / 150 字号下密度判定一致',
    Object.keys(scaleMatrix).every((id) => scaleMatrix[id][0].air === scaleMatrix[id][1].air &&
      scaleMatrix[id][0].air === scaleMatrix[id][2].air),
    Object.keys(scaleMatrix).map((id) => id + ':' + scaleMatrix[id].map((item) => item.air ? 'air' : 'normal').join('/')).join(' '));

  // 2d. 低字号下空格不能继续吃满整列：间距应按 100% 基线等比缩小，
  // 否则荣誉/证书的每条都会像被拆到整页高度上一样拉开。
  const lowScaleAir = await evaluate(`(async function () {
    var ids = ['1', '3', '7', '8', '12', '13'];
    var out = {};
    for (var i = 0; i < ids.length; i += 1) {
      var id = ids[i];
      var base = await window.__sd.render(window.__sd.sparse, id);
      var baseGeom = window.__sd.geom(base.pages[0].cloneNode(true));
      var small = await window.__sd.render(Object.assign({}, window.__sd.sparse, {
        style: { fontScale: 0.5 }
      }), id);
      var smallGeom = window.__sd.geom(small.pages[0].cloneNode(true));
      out[id] = {
        air: small.stats.sidebarAir,
        baseMax: baseGeom && baseGeom.gaps.length ? Math.max.apply(null, baseGeom.gaps) : 0,
        smallMax: smallGeom && smallGeom.gaps.length ? Math.max.apply(null, smallGeom.gaps) : 0,
        smallScroll: smallGeom ? smallGeom.scrollH : 0,
        smallSlot: smallGeom ? smallGeom.slotH : 0
      };
    }
    return out;
  })()`, true);
  record('低字号下侧栏间距按 100% 基线等比收缩',
    Object.keys(lowScaleAir).every((id) => lowScaleAir[id].air === true &&
      lowScaleAir[id].smallMax <= lowScaleAir[id].baseMax * 0.5 + 2.5),
    Object.keys(lowScaleAir).map((id) => id + ':base=' + lowScaleAir[id].baseMax +
      '/50%=' + lowScaleAir[id].smallMax).join(' '));
  record('低字号侧栏收缩间距后不溢出',
    Object.keys(lowScaleAir).every((id) => lowScaleAir[id].smallScroll <= lowScaleAir[id].smallSlot + 1),
    Object.keys(lowScaleAir).map((id) => id + ':' + lowScaleAir[id].smallScroll + '/' + lowScaleAir[id].smallSlot).join(' '));

  // 3. 侧栏内容够满时不介入
  const dense13 = await evaluate(`(async function () {
    var result = await window.__sd.render(window.__sd.dense, '13');
    var geom = window.__sd.geom(result.pages[0].cloneNode(true));
    return { stats: result.stats, geom: geom, pages: result.pages.length, warnings: result.warnings.length };
  })()`, true);
  record('侧栏装得满时不匀布（保持模板原排法）',
    dense13.stats.sidebarAir === false && dense13.geom.air === null && dense13.geom.justify !== 'space-between',
    'fill=' + dense13.stats.sidebarFillRatio + ' air=' + dense13.geom.air + ' justify=' + dense13.geom.justify + ' pages=' + dense13.pages);
  record('稠密稿侧栏仍然不溢出', dense13.geom.scrollH <= dense13.geom.slotH + 1 && dense13.warnings === 0,
    'scrollH=' + dense13.geom.scrollH + '/' + dense13.geom.slotH + ' warnings=' + dense13.warnings);

  // 4. 英文渲染同样生效
  const en13 = await evaluate(`(async function () {
    var result = await window.__sd.render(window.__sd.sparse, '13', 'en');
    var geom = window.__sd.geom(result.pages[0].cloneNode(true));
    var text = result.pages[0].textContent.replace(/\\s+/g, ' ');
    return { stats: result.stats, geom: geom, hasEnglish: text.indexOf('Certificates') !== -1 || text.indexOf('Skills') !== -1 };
  })()`, true);
  record('英文界面同样按密度匀布', en13.stats.sidebarAir === true && en13.geom.air === 'air' && en13.hasEnglish,
    'air=' + en13.geom.air + ' en=' + en13.hasEnglish);

  // 5. 重复渲染稳定（缓存页面保留同一排法）
  const twice = await evaluate(`(async function () {
    var a = await window.__sd.render(window.__sd.sparse, '13');
    var b = await window.__sd.render(window.__sd.sparse, '13');
    return {
      a: a.pages[0].querySelector('[data-slot="sidebar"]').getAttribute('data-sidebar-fill'),
      b: b.pages[0].querySelector('[data-slot="sidebar"]').getAttribute('data-sidebar-fill')
    };
  })()`, true);
  record('重复渲染结果一致', twice.a === 'air' && twice.b === 'air', twice.a + '/' + twice.b);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} sidebar-density tests`);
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
