// C10 端到端回归：样式自定义（强调色 + 字号）
// 运行：node tests/run-style-tests.mjs
// 覆盖：预览页眉入口与面板、默认不改变观感、强调色作用于主栏标题/色带且不动侧栏、
//       色带模板按底色亮度自动切换文字颜色、字号缩放不改页面物理尺寸但重新分页、
//       样式写入稿件数据且不串稿、恢复默认、PDF 截图尺寸、中英文文案。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = mkdtempSync(join(tmpdir(), 'resume-style-tests-'));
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

  await evaluate(`window.__styleRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__styleRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__styleWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__styleRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 9000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__styleState = function () {
    var page = document.querySelector('#preview-canvas .resume-page');
    var title = page ? page.querySelector('[data-slot="main"] [data-rs-accent="title"]') : null;
    var sidebarTitle = page ? page.querySelector('[data-slot="sidebar"] h2') : null;
    return {
      accentClass: Boolean(page && page.classList.contains('rs-accent')),
      accentVar: page ? page.style.getPropertyValue('--rs-accent') : '',
      accentComputed: page ? getComputedStyle(page).getPropertyValue('--rs-accent').trim() : '',
      titleColor: title ? getComputedStyle(title).color : '',
      sidebarColor: sidebarTitle ? getComputedStyle(sidebarTitle).color : '',
      zoom: page ? page.style.zoom : '',
      width: page ? page.style.width : '',
      pages: document.querySelectorAll('#preview-canvas .resume-page').length
    };
  };
  window.__styleExport = function () {
    return new Promise(function (res) {
      if (!window.__styleExportHooked) {
        window.__styleExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__styleCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__styleCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__styleCapturedDraft || Date.now() - started > 8000) { res(window.__styleCapturedDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__styleLongData = function () {
    var experience = [];
    for (var i = 1; i <= 9; i += 1) {
      experience.push({
        company: '某科技公司' + i,
        role: '前端开发工程师',
        start: '2020-0' + ((i % 9) + 1),
        end: '2021-0' + ((i % 9) + 1),
        description: '负责中后台业务的前端开发与性能优化，沉淀可复用组件。\\n' +
          '主导核心页面的重构，首屏时间从 2.8s 降到 1.1s，转化率提升 12%。\\n' +
          '与设计、后端协作推进组件规范落地，覆盖 20 多个业务模块。'
      });
    }
    return {
      fullname: '样式测试稿',
      jobIntention: '前端开发工程师',
      phone: '13800138000',
      email: 'style@example.com',
      education: [{ school: '浙江大学', major: '计算机科学与技术', degree: '本科', start: '2016-09', end: '2020-06', courses: '数据结构、操作系统、计算机网络' }],
      experience: experience,
      projects: [
        { name: '简历工作台', role: '独立开发', start: '2024-01', end: '2024-06', description: '多稿件管理、实时预览与 PDF 导出。\\n基于 localStorage 做本地草稿。' },
        { name: '数据看板', role: '前端负责人', start: '2023-03', end: '2023-12', description: '图表可视化与拖拽布局。' }
      ],
      skills: 'JavaScript, TypeScript, Vue, React',
      honors: '校级一等奖学金\\n优秀毕业生',
      certificates: 'CET-6',
      selfIntro: '关注可维护的前端工程化实践，习惯用数据驱动体验优化。'
    };
  };
  window.__styleRun = function (options) {
    var host = document.getElementById('__style-engine-host');
    if (!host) {
      host = document.createElement('div');
      host.id = '__style-engine-host';
      host.style.cssText = 'position:fixed;left:0;top:-40000px;width:800px;';
      document.body.appendChild(host);
    }
    host.innerHTML = '';
    var data = window.__styleLongData();
    data.style = options.style || {};
    return window.ResumeLayout.renderResume({ data: data, templateId: options.templateId || '1', lang: 'zh' }).then(function (rendered) {
      rendered.pages.forEach(function (page) { host.appendChild(page); });
      var first = host.querySelector('.resume-page');
      var title = first.querySelector('[data-slot="main"] [data-rs-accent="title"]');
      var band = first.querySelector('[data-rs-accent="band"]');
      var sidebarTitle = first.querySelector('[data-slot="sidebar"] h2');
      var rect = first.getBoundingClientRect();
      return {
        pages: rendered.pages.length,
        zoom: first.style.zoom || '',
        width: first.style.width || '',
        height: first.style.height || '',
        rect: Math.round(rect.width) + 'x' + Math.round(rect.height),
        accentClass: first.classList.contains('rs-accent'),
        accent: first.style.getPropertyValue('--rs-accent'),
        ink: first.style.getPropertyValue('--rs-accent-ink'),
        titleColor: title ? getComputedStyle(title).color : '',
        bandBg: band ? getComputedStyle(band).backgroundColor : '',
        bandColor: band ? getComputedStyle(band).color : '',
        sidebarColor: sidebarTitle ? getComputedStyle(sidebarTitle).color : '',
        previewWidth: window.ResumeLayout.PAGE_WIDTH || 800
      };
    });
  };
  window.__styleCapture = function () {
    var page = document.querySelector('#__style-engine-host .resume-page');
    if (!page) return Promise.resolve('no-page');
    return html2canvas(page, { scale: 2, backgroundColor: '#fff', width: 800, height: 1123, logging: false })
      .then(function (canvas) { return canvas.width + 'x' + canvas.height; });
  };
  window.__styleSwitchTo = function (name) {
    return new Promise(function (res) {
      var items = Array.from(document.querySelectorAll('.manuscript-item'));
      var item = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() === name; })[0];
      if (!item) { res(false); return; }
      window.__styleRenderCount = 0;
      item.click();
      window.__styleWait().then(function () { res(true); });
    });
  };
  true`, false);

  // 1. 入口与默认状态
  const initial = await evaluate(`({
    hasButton: Boolean(document.getElementById('style-settings-btn')),
    hidden: document.getElementById('style-popover').classList.contains('hidden'),
    swatches: document.querySelectorAll('#accent-swatches [data-accent]').length,
    activeSwatches: document.querySelectorAll('#accent-swatches .accent-swatch.is-active').length,
    valueText: document.getElementById('accent-value').textContent.trim(),
    scales: Array.from(document.querySelectorAll('#font-scale-group [data-scale]')).map(function (b) { return b.getAttribute('data-scale'); }),
    activeScale: (document.querySelector('#font-scale-group .seg-btn.is-active') || {}).getAttribute ? document.querySelector('#font-scale-group .seg-btn.is-active').getAttribute('data-scale') : '',
    state: window.__styleState(),
    defaults: window.ResumeLayout.normalizeResumeData({ fullname: '旧稿' }).style
  })`, false);
  record('预览页眉有「样式」入口且面板默认收起', initial.hasButton && initial.hidden, '');
  record('色板含模板默认 + 7 个预设且默认选中默认项', initial.swatches === 8 && initial.activeSwatches === 1 && initial.valueText === '模板默认', initial.valueText);
  record('字号为 92%/100%/108% 三档且默认 100%',
    JSON.stringify(initial.scales) === JSON.stringify(['0.92', '1', '1.08']) && initial.activeScale === '1', initial.activeScale);
  record('旧稿缺少 style 时回落为模板默认',
    initial.defaults && initial.defaults.accent === null && initial.defaults.fontScale === 1, JSON.stringify(initial.defaults));
  record('默认预览页不带强调色类与缩放',
    !initial.state.accentClass && !initial.state.zoom, initial.state.zoom);

  // 2. 展开面板
  await evaluate(`document.getElementById('style-settings-btn').click(); true`, false);
  await sleep(150);
  const opened = await evaluate(`({
    open: !document.getElementById('style-popover').classList.contains('hidden'),
    aria: document.getElementById('style-settings-btn').getAttribute('aria-expanded'),
    labels: Array.from(document.querySelectorAll('#style-popover .style-label')).map(function (el) { return el.textContent.trim(); })
  })`, false);
  record('点击「样式」展开面板并同步 aria-expanded', opened.open && opened.aria === 'true', '');
  record('面板含「强调色」「字号」两组（模板不支持版式时版式组隐藏）', opened.labels.join(',') === '强调色,字号,版式', opened.labels.join(','));

  // 3. 强调色：只动主栏标题
  const beforeAccent = await evaluate(`window.__styleState()`, false);
  await evaluate(`document.querySelectorAll('#accent-swatches [data-accent]')[3].click(); true`, false);
  await evaluate(`window.__styleWait()`, true);
  const afterAccent = await evaluate(`({
    state: window.__styleState(),
    value: document.getElementById('accent-value').textContent.trim(),
    active: document.querySelectorAll('#accent-swatches .accent-swatch.is-active').length
  })`, false);
  record('选择预设色后页根带上强调色变量',
    afterAccent.state.accentClass && afterAccent.state.accentComputed === '#B91C1C', afterAccent.state.accentComputed || afterAccent.state.accentVar);
  record('主栏章节标题变为强调色', afterAccent.state.titleColor === 'rgb(185, 28, 28)', afterAccent.state.titleColor);
  record('侧栏标题颜色不受影响', afterAccent.state.sidebarColor === beforeAccent.sidebarColor,
    afterAccent.state.sidebarColor + ' vs ' + beforeAccent.sidebarColor);
  record('强调色不改变页数', afterAccent.state.pages === beforeAccent.pages, String(afterAccent.state.pages));
  record('面板同步显示当前色值与选中态', afterAccent.value === '#B91C1C' && afterAccent.active === 1, afterAccent.value);

  // 4. 恢复模板默认
  await evaluate(`document.querySelectorAll('#accent-swatches [data-accent]')[0].click(); true`, false);
  await evaluate(`window.__styleWait()`, true);
  const resetAccent = await evaluate(`({ state: window.__styleState(), value: document.getElementById('accent-value').textContent.trim() })`, false);
  record('「模板默认」清掉强调色类并还原标题颜色',
    !resetAccent.state.accentClass && resetAccent.state.titleColor === beforeAccent.titleColor,
    resetAccent.state.titleColor + ' / ' + resetAccent.value);

  // 5. 字号：物理尺寸不变、内容重新分页
  await evaluate(`document.querySelector('#font-scale-group [data-scale="1.08"]').click(); true`, false);
  await evaluate(`window.__styleWait()`, true);
  const large = await evaluate(`({ state: window.__styleState(), hint: document.getElementById('font-scale-hint').textContent.trim(), total: document.getElementById('preview-page-badge').textContent.trim() })`, false);
  record('A+ 档位给页根加 zoom=1.08 并反向补偿宽度',
    large.state.zoom === '1.08' && Math.abs(parseFloat(large.state.width) - 740.74) < 0.1,
    large.state.zoom + ' / ' + large.state.width);
  record('缩放后页面物理尺寸仍是 800×1123（与预览框等大）',
    (await evaluate(`(function(){
      var p=document.querySelector('#preview-canvas .resume-page');
      var f=document.getElementById('preview-frame');
      var pr=p.getBoundingClientRect(), fr=f.getBoundingClientRect();
      return (Math.abs(pr.width-fr.width)<1 && Math.abs(pr.height-fr.height)<1) ? '800x1123' : Math.round(pr.width)+'x'+Math.round(pr.height);
    })()`, false)) === '800x1123', '');
  record('字号提示同步当前页数', large.hint.indexOf('当前') !== -1 && large.hint.indexOf('页') !== -1, large.hint);

  await evaluate(`document.querySelector('#font-scale-group [data-scale="0.92"]').click(); true`, false);
  await evaluate(`window.__styleWait()`, true);
  const small = await evaluate(`window.__styleState()`, false);
  record('A− 档位给页根加 zoom=0.92', small.zoom === '0.92', small.zoom);

  const engineCounts = await evaluate(`Promise.all([
    window.__styleRun({ style: { fontScale: 0.92 } }),
    window.__styleRun({ style: { fontScale: 1 } }),
    window.__styleRun({ style: { fontScale: 1.08 } })
  ]).then(function (list) { return list.map(function (item) { return { pages: item.pages, rect: item.rect }; }); })`, true);
  record('字号越大页数不减少（0.92 ≤ 1 ≤ 1.08）',
    engineCounts[0].pages <= engineCounts[1].pages && engineCounts[1].pages <= engineCounts[2].pages,
    engineCounts.map((item) => item.pages).join(' / '));
  record('引擎侧缩放后页框物理尺寸保持 800×1123',
    engineCounts.every((item) => item.rect === '800x1123'), engineCounts.map((item) => item.rect).join(' / '));

  // 6. 样式落库与不串稿
  const exportAfter = JSON.parse(await evaluate(`window.__styleExport()`, true));
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = exportAfter.manuscripts.filter((item) => item.name === activeName)[0];
  record('导出 JSON 保存 style（accent/fontScale）',
    Boolean(entry) && entry.data.style && entry.data.style.accent === null && entry.data.style.fontScale === 0.92,
    JSON.stringify(entry && entry.data.style));

  const otherName = await evaluate(`(function () {
    var current = document.getElementById('editor-manuscript-name').textContent.trim();
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var other = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() !== current; })[0];
    return other ? other.querySelector('.manuscript-name').textContent.trim() : '';
  })()`, false);
  const switched = await evaluate(`window.__styleSwitchTo(${JSON.stringify(otherName)})`, true);
  const otherState = await evaluate(`({ scale: (document.querySelector('#font-scale-group .seg-btn.is-active') || {}).getAttribute, state: window.__styleState() })`, false);
  record('另一份稿不继承字号（样式不串稿）', switched && otherState.state.zoom === '', otherState.state.zoom);
  await evaluate(`window.__styleSwitchTo(${JSON.stringify(activeName)})`, true);
  const backState = await evaluate(`({ zoom: window.__styleState().zoom, active: document.querySelector('#font-scale-group .seg-btn.is-active').getAttribute('data-scale') })`, false);
  record('切回原稿件恢复字号档位', backState.zoom === '0.92' && backState.active === '0.92', backState.zoom + ' / ' + backState.active);

  // 7. 色带模板：强调色改底色，浅色自动换深色文字
  const bandDark = await evaluate(`window.__styleRun({ templateId: '3', style: { accent: '#B91C1C' } })`, true);
  record('色带模板（奶油暖棕）强调色作用于胶囊底色',
    bandDark.bandBg === 'rgb(185, 28, 28)' && bandDark.bandColor === 'rgb(255, 255, 255)',
    bandDark.bandBg + ' / ' + bandDark.bandColor);
  const bandLight = await evaluate(`window.__styleRun({ templateId: '3', style: { accent: '#F59E0B' } })`, true);
  record('浅色强调色时色带文字自动转深色',
    bandLight.bandBg === 'rgb(245, 158, 11)' && bandLight.bandColor === 'rgb(31, 41, 55)',
    bandLight.bandBg + ' / ' + bandLight.bandColor);
  const bandDefault = await evaluate(`window.__styleRun({ templateId: '3', style: {} })`, true);
  record('未设置强调色时色带保持模板原色',
    bandDefault.bandBg === 'rgb(111, 78, 55)' && !bandDefault.accentClass, bandDefault.bandBg);

  // 8. PDF 截图尺寸：带缩放的页面仍是 1600×2246
  const capture = await evaluate(`window.__styleRun({ style: { fontScale: 0.92, accent: '#0F766E' } }).then(function () { return window.__styleCapture(); })`, true);
  record('带强调色与字号的页面截图输出 1600×2246', capture === '1600x2246', capture);

  // 9. 英文文案
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(600);
  const enState = await evaluate(`({
    button: document.getElementById('style-settings-btn').textContent.trim(),
    labels: Array.from(document.querySelectorAll('#style-popover .style-label')).map(function (el) { return el.textContent.trim(); }),
    value: document.getElementById('accent-value').textContent.trim()
  })`, false);
  record('英文界面：样式入口与分组标题翻译',
    enState.button === 'Style' && enState.labels.join(',') === 'Accent color,Text size,Layout',
    enState.button + ' / ' + enState.labels.join(','));
  record('英文界面：默认色值文案翻译', enState.value === 'Template default', enState.value);
  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  const zhBack = await evaluate(`document.getElementById('accent-value').textContent.trim()`, false);
  record('切回中文后文案恢复', zhBack === '模板默认', zhBack);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} style tests`);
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
