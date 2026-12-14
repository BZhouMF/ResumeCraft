// C8 端到端回归：栏目顺序（拖动切换板块先后）
// 运行：node tests/run-section-order-tests.mjs
// 覆盖：表单顶部入口与列表、默认沿用模板设计顺序、拖动换序后预览与数据同步、
//       每份稿件各自保存、恢复默认、模板不渲染的板块置灰、中英文文案。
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
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-order-tests-')));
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

readFileSync(fixturePath, 'utf8');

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

async function waitUntil(expression, timeout = 10000) {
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
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1500,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false
  });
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

  // 通用工具：等预览结束、读列表、模拟拖动、读预览槽位顺序、导出 JSON
  await evaluate(`window.__orderRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__orderRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__orderWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__orderRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) {
          setTimeout(res, 120);
          return;
        }
        if (Date.now() - started > 8000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__orderItems = function () {
    return Array.from(document.querySelectorAll('#order-list .order-item')).map(function (el) {
      return {
        key: el.getAttribute('data-order-key'),
        name: el.querySelector('.order-name').textContent.trim(),
        index: el.querySelector('.order-index').textContent.trim(),
        missing: el.classList.contains('is-missing'),
        note: el.querySelector('.order-note') ? el.querySelector('.order-note').textContent.trim() : ''
      };
    });
  };
  window.__orderDrag = function (fromKey, toKey, placeAfter) {
    var list = document.getElementById('order-list');
    var items = Array.from(list.querySelectorAll('.order-item'));
    var from = items.filter(function (el) { return el.getAttribute('data-order-key') === fromKey; })[0];
    var to = items.filter(function (el) { return el.getAttribute('data-order-key') === toKey; })[0];
    if (!from || !to) return false;
    var dt = new DataTransfer();
    from.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt }));
    var rect = to.getBoundingClientRect();
    var y = placeAfter ? rect.bottom - 2 : rect.top + 2;
    to.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    from.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return true;
  };
  window.__orderSlot = function (slot) {
    var host = document.querySelector('#preview-canvas [data-slot="' + slot + '"]');
    if (!host) return null;
    var out = [];
    host.querySelectorAll('[data-resume-section]').forEach(function (el) {
      var id = el.getAttribute('data-resume-section');
      if (id && out.indexOf(id) === -1) out.push(id);
    });
    return out;
  };
  window.__orderSwitchTo = function (name) {
    return new Promise(function (res) {
      var items = Array.from(document.querySelectorAll('.manuscript-item'));
      var item = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() === name; })[0];
      if (!item) { res(false); return; }
      window.__orderRenderCount = 0;
      item.click();
      window.__orderWait().then(function () { res(true); });
    });
  };
  window.__orderExport = function () {
    return new Promise(function (res) {
      if (!window.__orderExportHooked) {
        window.__orderExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__orderCapturedDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__orderCapturedDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__orderCapturedDraft || Date.now() - started > 8000) { res(window.__orderCapturedDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__orderRender14 = function (sectionOrder) {
    var data = {
      fullname: '编号测试', jobIntention: '产品经理', phone: '13800138000', email: 'n@example.com',
      education: [{ school: '甲大学', major: '工商管理', start: '2016-09', end: '2020-06' }],
      experience: [{ company: '乙公司', position: '产品经理', start: '2020-07', end: '至今', description: '负责产品线。' }],
      projects: [{ name: '丙项目', role: '负责人', start: '2023-01', end: '2023-06', description: '从 0 到 1。' }],
      campus: [{ name: '学生会', role: '部长', start: '2018-09', end: '2019-06', description: '组织活动。' }],
      papers: [{ title: '一篇论文', journal: '某期刊', date: '2024-01' }],
      patents: [{ name: '一项专利', number: 'CN2024001', date: '2024-02' }],
      copyrights: [{ name: '一项软著', number: '2024SR001', date: '2024-03' }],
      skills: 'JavaScript, Vue, Figma', honors: '一等奖学金', certificates: 'CET-6', selfIntro: '一段自评。'
    };
    if (sectionOrder) data.sectionOrder = sectionOrder;
    var host = document.createElement('div');
    host.style.cssText = 'position:fixed;left:0;top:-40000px;width:800px;';
    document.body.appendChild(host);
    return window.ResumeLayout.renderResume({ data: data, templateId: '14', lang: 'zh' }).then(function (rendered) {
      rendered.pages.forEach(function (page) { host.appendChild(page); });
      var out = [];
      host.querySelectorAll('[data-resume-type="section"]').forEach(function (el) {
        var id = el.getAttribute('data-resume-section');
        if (id === 'selfIntro') return;
        var first = el.querySelector('span');
        out.push({ id: id, number: first ? first.textContent.trim() : '' });
      });
      host.remove();
      return out;
    });
  };
  true`, false);

  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const fullnameField = await evaluate(`document.getElementById('fullname').value.trim()`, false);

  // 1. 入口、默认收起、列表内容
  const initial = await evaluate(`({
    hasBar: Boolean(document.querySelector('.order-bar')),
    hasButton: Boolean(document.getElementById('order-settings-btn')),
    popoverHidden: document.getElementById('order-popover').classList.contains('hidden'),
    summary: document.getElementById('order-summary').textContent.trim(),
    items: window.__orderItems(),
    defaults: window.ResumeLayout.normalizeResumeData({ fullname: '旧稿' }).sectionOrder
  })`, false);
  record('表单顶部有「栏目顺序」入口', initial.hasBar && initial.hasButton, '');
  record('默认收起且摘要为「默认顺序」', initial.popoverHidden && initial.summary === '默认顺序', initial.summary);
  record('列表覆盖 14 个内容板块且序号连续', initial.items.length === 14 &&
    initial.items.every((item, i) => item.index === String(i + 1)), initial.items.map((i) => i.key).join(','));
  record('旧稿缺少 sectionOrder 时为空数组（沿用模板顺序）',
    Array.isArray(initial.defaults) && initial.defaults.length === 0, JSON.stringify(initial.defaults));

  // 2. 展开面板
  await evaluate(`document.getElementById('order-settings-btn').click(); true`, false);
  await sleep(120);
  const opened = await evaluate(`({
    open: !document.getElementById('order-popover').classList.contains('hidden'),
    aria: document.getElementById('order-settings-btn').getAttribute('aria-expanded'),
    items: window.__orderItems()
  })`, false);
  record('点击「调整」展开栏目顺序面板', opened.open && opened.aria === 'true', '');
  record('默认列表顺序等于模板设计顺序（教育在前）', opened.items[0].key === 'education',
    opened.items.map((i) => i.key).join(','));

  // 3. 置灰项与预览一致性：预览里渲染出来的板块不能被标成「该模板不显示」
  const beforeDrag = await evaluate(`({
    items: window.__orderItems(),
    sidebar: window.__orderSlot('sidebar'),
    main: window.__orderSlot('main')
  })`, false);
  const renderedSet = new Set([...(beforeDrag.sidebar || []), ...(beforeDrag.main || [])]);
  const wronglyMissing = beforeDrag.items.filter((item) => renderedSet.has(item.key) && item.missing);
  const missingItems = beforeDrag.items.filter((item) => item.missing);
  record('预览中出现的板块不会标成置灰', wronglyMissing.length === 0,
    wronglyMissing.map((i) => i.key).join(','));
  record('置灰项统一带「该模板不显示」注记',
    missingItems.every((item) => item.note === '该模板不显示'),
    missingItems.map((i) => i.key + ':' + i.note).join(','));

  // 4. 拖最后一个板块到最前
  const movingKey = beforeDrag.items[beforeDrag.items.length - 1].key;
  const targetSlot = (beforeDrag.sidebar || []).indexOf(movingKey) !== -1 ? 'sidebar' : 'main';
  await evaluate(`window.__orderRenderCount = 0; true`, false);
  const dragged = await evaluate(`window.__orderDrag(${JSON.stringify(movingKey)}, 'education', false)`, false);
  await evaluate(`window.__orderWait()`, true);
  const afterDrag = await evaluate(`({
    items: window.__orderItems(),
    summary: document.getElementById('order-summary').textContent.trim(),
    sidebar: window.__orderSlot('sidebar'),
    main: window.__orderSlot('main'),
    fullname: document.getElementById('fullname').value.trim()
  })`, false);
  record('拖动事件被接住并把板块移到首位', dragged && afterDrag.items[0].key === movingKey,
    afterDrag.items.map((i) => i.key).join(','));
  record('拖动后序号重排为 1..14',
    afterDrag.items.every((item, i) => item.index === String(i + 1)), '');
  record('摘要变为「已自定义」', afterDrag.summary === '已自定义', afterDrag.summary);
  // profile / contact 是模板固定的头部信息块，不参与排序，比较时先剔掉
  const contentOnly = (list) => (list || []).filter((id) => id !== 'profile' && id !== 'contact');
  const slotAfter = contentOnly(targetSlot === 'sidebar' ? afterDrag.sidebar : afterDrag.main);
  record('预览里该板块移到所在栏内容区最前', Boolean(slotAfter.length) && slotAfter[0] === movingKey,
    targetSlot + ': ' + slotAfter.join(','));
  record('换顺序不影响表单内容', afterDrag.fullname === fullnameField, afterDrag.fullname);

  // 5. 数据落库：导出 JSON 带 sectionOrder
  const draftAfterDrag = JSON.parse(await evaluate(`window.__orderExport()`, true));
  const entryAfterDrag = draftAfterDrag.manuscripts.filter((item) => item.name === activeName)[0];
  record('导出 JSON 保存当前稿的 sectionOrder', Boolean(entryAfterDrag) &&
    Array.isArray(entryAfterDrag.data.sectionOrder) &&
    entryAfterDrag.data.sectionOrder[0] === movingKey &&
    entryAfterDrag.data.sectionOrder.length === 14,
    JSON.stringify(entryAfterDrag && entryAfterDrag.data.sectionOrder));

  // 6. 不串稿
  const otherName = await evaluate(`(function () {
    var current = document.getElementById('editor-manuscript-name').textContent.trim();
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var other = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() !== current; })[0];
    return other ? other.querySelector('.manuscript-name').textContent.trim() : '';
  })()`, false);
  const switched = await evaluate(`window.__orderSwitchTo(${JSON.stringify(otherName)})`, true);
  const otherState = await evaluate(`({
    summary: document.getElementById('order-summary').textContent.trim(),
    first: window.__orderItems()[0]
  })`, false);
  record('另一份稿仍是默认顺序（顺序不串稿）', switched && otherState.summary === '默认顺序' &&
    otherState.first && otherState.first.key === 'education',
    otherState.summary + ' / ' + (otherState.first && otherState.first.key));
  await evaluate(`window.__orderSwitchTo(${JSON.stringify(activeName)})`, true);
  const backState = await evaluate(`({
    summary: document.getElementById('order-summary').textContent.trim(),
    items: window.__orderItems(),
    sidebar: window.__orderSlot('sidebar'),
    main: window.__orderSlot('main')
  })`, false);
  record('切回原稿件恢复自定义顺序', backState.summary === '已自定义' &&
    backState.items[0].key === movingKey, backState.summary + ' / ' + backState.items[0].key);

  // 7. 恢复默认
  await evaluate(`window.__orderRenderCount = 0; true`, false);
  await evaluate(`document.getElementById('order-reset-btn').click(); true`, false);
  await evaluate(`window.__orderWait()`, true);
  const resetState = await evaluate(`({
    summary: document.getElementById('order-summary').textContent.trim(),
    items: window.__orderItems(),
    sidebar: window.__orderSlot('sidebar'),
    main: window.__orderSlot('main')
  })`, false);
  record('「恢复默认」清空自定义顺序并回到教育在前', resetState.summary === '默认顺序' &&
    resetState.items[0].key === 'education', resetState.summary + ' / ' + resetState.items[0].key);
  const slotReset = targetSlot === 'sidebar' ? resetState.sidebar : resetState.main;
  const slotBefore = targetSlot === 'sidebar' ? beforeDrag.sidebar : beforeDrag.main;
  record('「恢复默认」把预览顺序还原成模板设计顺序',
    JSON.stringify(slotReset) === JSON.stringify(slotBefore),
    (slotReset || []).join(',') + ' vs ' + (slotBefore || []).join(','));
  const draftReset = JSON.parse(await evaluate(`window.__orderExport()`, true));
  const entryReset = draftReset.manuscripts.filter((item) => item.name === activeName)[0];
  record('导出 JSON 里 sectionOrder 已清空', Boolean(entryReset) &&
    Array.isArray(entryReset.data.sectionOrder) && entryReset.data.sectionOrder.length === 0,
    JSON.stringify(entryReset && entryReset.data.sectionOrder));

  // 8. 作品集模板的章节编号跟着栏目顺序走，不能固化成 5、2、3、1、4
  const customOrder = ['honors', 'projects', 'education', 'skills', 'certificates', 'campus', 'papers', 'patents', 'copyrights', 'experience', 'selfIntro'];
  const numbered14 = await evaluate(`window.__orderRender14(${JSON.stringify(customOrder)})`, true);
  const expectedNumbers = numbered14.map((item, i) => String(i + 1).padStart(2, '0'));
  record('作品集重排后章节编号按视觉顺序连续 01..N',
    numbered14.length === 10 && numbered14.every((item, i) => item.number === expectedNumbers[i]),
    numbered14.map((item) => item.id + ':' + item.number).join(','));
  record('作品集把荣誉拖到首位后编号为 01、项目为 02',
    numbered14[0] && numbered14[0].id === 'honors' && numbered14[0].number === '01' &&
    numbered14[1] && numbered14[1].id === 'projects' && numbered14[1].number === '02',
    numbered14.slice(0, 2).map((item) => item.id + ':' + item.number).join(','));
  record('作品集章节顺序与自定义栏目顺序一致',
    JSON.stringify(numbered14.map((item) => item.id)) === JSON.stringify(customOrder.filter((id) => id !== 'selfIntro')),
    numbered14.map((item) => item.id).join(','));
  const default14 = await evaluate(`window.__orderRender14(null)`, true);
  record('作品集默认顺序仍从项目 01 开始、经历 02',
    default14[0] && default14[0].id === 'projects' && default14[0].number === '01' &&
    default14[1] && default14[1].id === 'experience' && default14[1].number === '02',
    default14.slice(0, 2).map((item) => item.id + ':' + item.number).join(','));

  // 9. 英文文案
  await evaluate(`window.__orderDrag(${JSON.stringify(movingKey)}, 'education', false); true`, false);
  await sleep(200);
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(400);
  const enState = await evaluate(`({
    summary: document.getElementById('order-summary').textContent.trim(),
    first: window.__orderItems()[0],
    names: window.__orderItems().map(function (item) { return item.name; })
  })`, false);
  record('英文界面：摘要与板块名同步翻译', enState.summary === 'Custom order' &&
    enState.first.key === movingKey && enState.first.name === 'Summary',
    enState.summary + ' / ' + enState.first.name);
  record('英文界面：其余板块名也是英文', enState.names.indexOf('Education') !== -1 &&
    enState.names.indexOf('Experience') !== -1, enState.names.join(','));
  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(400);
  const zhBack = await evaluate(`window.__orderItems()[0].name`, false);
  record('切回中文后列表文案恢复', zhBack === '自我评价', zhBack);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} section-order tests`);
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
