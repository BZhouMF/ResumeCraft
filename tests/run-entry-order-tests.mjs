// E6 端到端回归：可重复条目和技能/荣誉/证书 chip 的拖拽、上移/下移、键盘排序
// 运行：node tests/run-entry-order-tests.mjs
// 覆盖：卡片工具条、上移/下移、拖拽、取消拖拽、键盘、日期/项目链接保真、
//       chip 行排序、导出顺序、英文提示、无 JS 异常。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-entry-order-tests-')));
const shotDir = join(projectRoot, 'test-img', '条目排序');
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

  await evaluate(`(async function () {
    document.getElementById('welcome-create-btn').click();
    await new Promise(function (resolve) { setTimeout(resolve, 220); });
    var name = document.getElementById('manuscript-name-input');
    name.value = '条目排序测试';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);

  record('新建空白稿件没有条目工具条',
    await evaluate(`document.querySelectorAll('.entry-tools').length === 0 &&
      document.querySelectorAll('#education-container .education-item').length === 0`, false));

  await evaluate(`(function () {
    document.getElementById('add-education').click();
    var items = document.querySelectorAll('#education-container .education-item');
    var item = items[items.length - 1];
    item.querySelector('.education-school').value = 'A大学';
    item.querySelector('.education-major').value = 'A专业';
    item.querySelector('.education-start').value = '2020-09';
    item.querySelector('.education-end').value = '2024-06';
    item.querySelectorAll('input').forEach(function(input) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(500);
  const single = await evaluate(`(function () {
    var item = document.querySelector('#education-container .education-item');
    return {
      handle: item.querySelector('.entry-drag-handle').disabled,
      up: item.querySelector('.entry-move-up').disabled,
      down: item.querySelector('.entry-move-down').disabled
    };
  })()`, false);
  record('单条目时手柄和上下移动都禁用',
    single.handle && single.up && single.down, JSON.stringify(single));

  await evaluate(`(function () {
    document.getElementById('add-education').click();
    var items = document.querySelectorAll('#education-container .education-item');
    var item = items[items.length - 1];
    item.querySelector('.education-school').value = 'B大学';
    item.querySelector('.education-major').value = 'B专业';
    item.querySelector('.education-start').value = '2024-09';
    item.querySelector('.education-end').value = '2026-06';
    item.querySelectorAll('input').forEach(function(input) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(700);

  const tools = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    return {
      count: items.length,
      tools: items[0].querySelectorAll('.entry-tools').length,
      handles: items[0].querySelectorAll('.entry-drag-handle').length,
      draggable: items[0].querySelector('.entry-drag-handle').getAttribute('draggable'),
      ordinals: Array.from(items).map(function(item) { return item.querySelector('.entry-ordinal').textContent; }),
      firstUp: items[0].querySelector('.entry-move-up').disabled,
      firstDown: items[0].querySelector('.entry-move-down').disabled,
      secondUp: items[1].querySelector('.entry-move-up').disabled,
      secondDown: items[1].querySelector('.entry-move-down').disabled,
      handleEnabled: !items[0].querySelector('.entry-drag-handle').disabled
    };
  })()`, false);
  record('每条教育经历有条目工具条、序号和拖拽手柄',
    tools.count === 2 && tools.tools === 1 && tools.handles === 1 && tools.draggable === 'true' &&
      tools.ordinals.join(',') === '1,2' && tools.firstUp && !tools.firstDown && !tools.secondUp && tools.secondDown && tools.handleEnabled,
    JSON.stringify(tools));
  await screenshot('01-排序控件.png');

  await evaluate(`document.querySelectorAll('#education-container .entry-move-up')[1].click(); true`, false);
  await sleep(850);
  const afterUp = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    var text = document.getElementById('preview-canvas').textContent;
    return {
      schools: Array.from(items).map(function(item) { return item.querySelector('.education-school').value; }),
      starts: Array.from(items).map(function(item) { return item.querySelector('.education-start').value; }),
      preview: text.indexOf('B大学') !== -1 && text.indexOf('A大学') !== -1 &&
        text.indexOf('B大学') < text.indexOf('A大学'),
      live: document.getElementById('entry-order-live').textContent
    };
  })()`, false);
  record('上移后表单顺序和预览顺序同步',
    afterUp.schools.join(',') === 'B大学,A大学' && afterUp.starts.join(',') === '2024-09,2020-09' && afterUp.preview &&
      afterUp.live === '已移到第 1 位',
    JSON.stringify(afterUp));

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
  record('导出 JSON 保留排序后的教育经历顺序',
    Boolean(exportedEducation && exportedEducation.length === 2) &&
      exportedEducation[0].school === 'B大学' && exportedEducation[1].school === 'A大学',
    JSON.stringify(exportedEducation));

  // 拖拽：把当前第 1 条 B 拖到第 2 条 A 下方，恢复 A、B
  const dragApplied = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    var first = items[0];
    var second = items[1];
    var handle = first.querySelector('.entry-drag-handle');
    var dt = new DataTransfer();
    var rect = second.getBoundingClientRect();
    var y = rect.bottom - 2;
    handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return {
      schools: Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }),
      lines: document.querySelectorAll('#form-panel .entry-drop-line').length,
      dragging: document.querySelectorAll('#form-panel .entry-card.is-dragging').length
    };
  })()`, false);
  await sleep(850);
  record('拖拽到另一条下方后顺序改变且无残留指示线',
    dragApplied.schools.join(',') === 'A大学,B大学' && dragApplied.lines === 0 && dragApplied.dragging === 0,
    JSON.stringify(dragApplied));

  const cancelled = await evaluate(`(function () {
    var items = document.querySelectorAll('#education-container .education-item');
    var first = items[0];
    var second = items[1];
    var handle = first.querySelector('.entry-drag-handle');
    var dt = new DataTransfer();
    var rect = second.getBoundingClientRect();
    handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.bottom - 2 }));
    handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return {
      schools: Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }),
      lines: document.querySelectorAll('#form-panel .entry-drop-line').length,
      dragging: document.querySelectorAll('#form-panel .entry-card.is-dragging').length
    };
  })()`, false);
  await sleep(300);
  record('取消拖拽不改变顺序并清掉临时状态',
    cancelled.schools.join(',') === 'A大学,B大学' && cancelled.lines === 0 && cancelled.dragging === 0,
    JSON.stringify(cancelled));

  const inputDrag = await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-school');
    var dt = new DataTransfer();
    input.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
    return {
      lines: document.querySelectorAll('#form-panel .entry-drop-line').length,
      dragging: document.querySelectorAll('#form-panel .entry-card.is-dragging').length
    };
  })()`, false);
  record('从输入框开始拖拽不会触发条目排序',
    inputDrag.lines === 0 && inputDrag.dragging === 0, JSON.stringify(inputDrag));

  await evaluate(`(function () {
    var handle = document.querySelectorAll('#education-container .entry-drag-handle')[1];
    handle.focus();
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    return true;
  })()`, false);
  await sleep(850);
  const afterKey = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  record('手柄上方向键可把条目上移',
    afterKey === 'B大学,A大学', afterKey);

  // 项目条目：链接随条目移动不丢
  await evaluate(`(function () {
    function addProject(name, label, url) {
      document.getElementById('add-project').click();
      var items = document.querySelectorAll('#project-container .project-item');
      var item = items[items.length - 1];
      item.querySelector('.project-name').value = name;
      item.querySelector('.project-add-link').click();
      item.querySelector('.project-link-label').value = label;
      item.querySelector('.project-link-url').value = url;
      item.querySelectorAll('input').forEach(function(input) {
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    }
    addProject('P1', 'L1', 'https://example.com/1');
    addProject('P2', 'L2', 'https://example.com/2');
    return true;
  })()`, false);
  await sleep(700);

  const projectDrag = await evaluate(`(function () {
    var items = document.querySelectorAll('#project-container .project-item');
    var first = items[0];
    var second = items[1];
    var handle = first.querySelector('.entry-drag-handle');
    var dt = new DataTransfer();
    var rect = second.getBoundingClientRect();
    var y = rect.bottom - 2;
    handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    var after = document.querySelectorAll('#project-container .project-item');
    return Array.from(after).map(function(item) {
      return {
        name: item.querySelector('.project-name').value,
        label: item.querySelector('.project-link-label').value,
        url: item.querySelector('.project-link-url').value
      };
    });
  })()`, false);
  await sleep(850);
  record('项目条目拖拽后链接与顺序保持对应',
    projectDrag.length === 2 && projectDrag[0].name === 'P2' && projectDrag[0].label === 'L2' &&
      projectDrag[0].url === 'https://example.com/2' && projectDrag[1].name === 'P1' &&
      projectDrag[1].label === 'L1' && projectDrag[1].url === 'https://example.com/1',
    JSON.stringify(projectDrag));

  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(650);
  const englishTools = await evaluate(`(function () {
    var tools = document.querySelector('#education-container .education-item .entry-tools');
    return {
      drag: tools.querySelector('.entry-drag-handle').getAttribute('title'),
      up: tools.querySelector('.entry-move-up').getAttribute('title'),
      down: tools.querySelector('.entry-move-down').getAttribute('title')
    };
  })()`, false);
  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  const chineseTools = await evaluate(`(function () {
    var tools = document.querySelector('#education-container .education-item .entry-tools');
    return {
      drag: tools.querySelector('.entry-drag-handle').getAttribute('title'),
      up: tools.querySelector('.entry-move-up').getAttribute('title')
    };
  })()`, false);
  record('英文界面同步翻译排序工具条并可恢复中文',
    englishTools.drag === 'Drag to reorder' && englishTools.up === 'Move up' && englishTools.down === 'Move down' &&
      chineseTools.drag === '拖动排序' && chineseTools.up === '上移',
    JSON.stringify({ en: englishTools, zh: chineseTools }));

  await screenshot('02-排序后表单.png');
  await sleep(300);

  // 真实鼠标拖拽：验证 draggable 手柄在浏览器原生拖拽链路里可用，而不只是合成 DragEvent。
  const dragPoints = await evaluate(`(function () {
    window.__dragLog = [];
    ['dragstart', 'dragend', 'dragover', 'drop'].forEach(function(type) {
      document.addEventListener(type, function(event) {
        window.__dragLog.push(type + ':' + (event.target.className || event.target.tagName));
      }, true);
    });
    var items = document.querySelectorAll('#education-container .education-item');
    items[0].scrollIntoView({ block: 'center' });
    var handle = items[0].querySelector('.entry-drag-handle');
    var target = items[1];
    var h = handle.getBoundingClientRect();
    var t = target.getBoundingClientRect();
    return {
      from: { x: h.left + h.width / 2, y: h.top + h.height / 2 },
      to: { x: t.left + t.width / 2, y: t.bottom - 4 },
      before: Array.from(items).map(function(item) { return item.querySelector('.education-school').value; })
    };
  })()`, false);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: dragPoints.from.x, y: dragPoints.from.y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: dragPoints.from.x, y: dragPoints.from.y, button: 'left', buttons: 1, clickCount: 1 });
  let midDrag = null;
  for (let step = 1; step <= 8; step += 1) {
    const x = dragPoints.from.x + (dragPoints.to.x - dragPoints.from.x) * step / 8;
    const y = dragPoints.from.y + (dragPoints.to.y - dragPoints.from.y) * step / 8;
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y, button: 'left', buttons: 1 });
    await sleep(45);
    if (step === 4) {
      midDrag = await evaluate(`({
        lines: document.querySelectorAll('#form-panel .entry-drop-line').length,
        dragging: document.querySelectorAll('#form-panel .entry-card.is-dragging').length
      })`, false);
    }
  }
  // CDP 的鼠标释放不会在 headless 里生成 drop；这里验证真实鼠标能拖起手柄，
  // drop 的排序结果由前面的合成 DragEvent 用例覆盖，避免把 headless 限制当成产品失败。
  await evaluate(`document.getElementById('form-panel').dispatchEvent(new DragEvent('dragover', {
    bubbles: true, cancelable: true, dataTransfer: new DataTransfer(), clientY: ${dragPoints.to.y}
  }))`, false);
  await evaluate(`(function () {
    var line = document.querySelector('#form-panel .entry-drop-line');
    if (line) line.scrollIntoView({ block: 'center' });
    return true;
  })()`, false);
  await sleep(120);
  await screenshot('03-拖动插入线.png');
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: dragPoints.to.x, y: dragPoints.to.y, button: 'left', buttons: 0, clickCount: 1 });
  await sleep(500);
  const nativeOrder = await evaluate(`Array.from(document.querySelectorAll('#education-container .education-school')).map(function(input) { return input.value; }).join(',')`, false);
  const nativeLog = await evaluate(`window.__dragLog || []`, false);
  const nativeClean = await evaluate(`document.querySelectorAll('#form-panel .entry-drop-line').length === 0 &&
    document.querySelectorAll('#form-panel .entry-card.is-dragging').length === 0`, false);
  record('真实鼠标能从手柄启动拖拽，松手取消后恢复',
    dragPoints.before.join(',') === 'B大学,A大学' &&
      midDrag && midDrag.lines === 1 && midDrag.dragging === 1 &&
      nativeOrder === 'B大学,A大学' && nativeClean &&
      nativeLog.some((event) => event.startsWith('dragstart:')) &&
      nativeLog.some((event) => event.startsWith('dragend:')),
    JSON.stringify({ before: dragPoints.before, after: nativeOrder, midDrag: midDrag, events: nativeLog }));

  // ---------- 技能 / 荣誉 / 证书 chip 行 ----------
  record('空白稿没有技能/荣誉/证书排序工具条',
    await evaluate(`document.querySelectorAll('.chip-tools').length === 0 &&
      document.querySelectorAll('#skills-container .skill-item').length === 0 &&
      document.querySelectorAll('#honors-container .honor-item').length === 0 &&
      document.querySelectorAll('#certificates-container .cert-item').length === 0`, false));

  await evaluate(`(function () {
    document.getElementById('add-skill').click();
    document.getElementById('add-skill').click();
    var inputs = document.querySelectorAll('#skills-container .skill-input');
    inputs[0].value = 'JavaScript';
    inputs[1].value = 'TypeScript';
    inputs.forEach(function(input) { input.dispatchEvent(new Event('input', { bubbles: true })); });
    return true;
  })()`, false);
  await sleep(700);

  const skillTools = await evaluate(`(function () {
    var items = document.querySelectorAll('#skills-container .skill-item');
    return {
      count: items.length,
      tools: Array.from(items).map(function(item) { return item.querySelectorAll('.chip-tools').length; }),
      handles: Array.from(items).map(function(item) { return item.querySelectorAll('.chip-drag-handle').length; }),
      draggable: items[0].querySelector('.chip-drag-handle').getAttribute('draggable'),
      ordinals: Array.from(items).map(function(item) { return item.querySelector('.chip-ordinal').textContent; }),
      firstUp: items[0].querySelector('.chip-move-up').disabled,
      firstDown: items[0].querySelector('.chip-move-down').disabled,
      secondUp: items[1].querySelector('.chip-move-up').disabled,
      secondDown: items[1].querySelector('.chip-move-down').disabled,
      handleEnabled: !items[0].querySelector('.chip-drag-handle').disabled
    };
  })()`, false);
  record('技能 chip 行有独立工具条、序号和拖拽手柄',
    skillTools.count === 2 && skillTools.tools.join(',') === '1,1' && skillTools.handles.join(',') === '1,1' &&
      skillTools.draggable === 'true' && skillTools.ordinals.join(',') === '1,2' &&
      skillTools.firstUp && !skillTools.firstDown && !skillTools.secondUp && skillTools.secondDown && skillTools.handleEnabled,
    JSON.stringify(skillTools));

  await evaluate(`document.querySelectorAll('#skills-container .chip-move-up')[1].click(); true`, false);
  await sleep(700);
  const skillAfterUp = await evaluate(`(function () {
    var values = Array.from(document.querySelectorAll('#skills-container .skill-input')).map(function(input) { return input.value; });
    var text = document.getElementById('preview-canvas').textContent;
    return {
      values: values,
      preview: text.indexOf('TypeScript') !== -1 && text.indexOf('JavaScript') !== -1 &&
        text.indexOf('TypeScript') < text.indexOf('JavaScript'),
      live: document.getElementById('entry-order-live').textContent
    };
  })()`, false);
  record('技能上移后表单和预览顺序同步',
    skillAfterUp.values.join(',') === 'TypeScript,JavaScript' && skillAfterUp.preview &&
      skillAfterUp.live === '已移到第 1 位',
    JSON.stringify(skillAfterUp));
  await evaluate(`document.getElementById('skills-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(150);
  await screenshot('04-技能排序控件.png');

  const skillDrag = await evaluate(`(function () {
    var items = document.querySelectorAll('#skills-container .skill-item');
    var first = items[0];
    var second = items[1];
    var handle = first.querySelector('.chip-drag-handle');
    var dt = new DataTransfer();
    var rect = second.getBoundingClientRect();
    var y = rect.bottom - 2;
    handle.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: rect.top + 2 }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    document.getElementById('form-panel').dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientY: y }));
    handle.dispatchEvent(new DragEvent('dragend', { bubbles: true, dataTransfer: dt }));
    return {
      values: Array.from(document.querySelectorAll('#skills-container .skill-input')).map(function(input) { return input.value; }),
      lines: document.querySelectorAll('#form-panel .chip-drop-line').length,
      dragging: document.querySelectorAll('#form-panel .chip-item.is-dragging').length
    };
  })()`, false);
  await sleep(700);
  record('技能 chip 拖拽后顺序改变且无残留指示线',
    skillDrag.values.join(',') === 'JavaScript,TypeScript' && skillDrag.lines === 0 && skillDrag.dragging === 0,
    JSON.stringify(skillDrag));

  await evaluate(`(function () {
    var handle = document.querySelector('#skills-container .chip-drag-handle');
    handle.focus();
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    return true;
  })()`, false);
  await sleep(700);
  const skillAfterKey = await evaluate(`Array.from(document.querySelectorAll('#skills-container .skill-input')).map(function(input) { return input.value; }).join(',')`, false);
  record('技能 chip 手柄方向键可下移',
    skillAfterKey === 'TypeScript,JavaScript', skillAfterKey);

  await evaluate(`(function () {
    document.getElementById('add-honor').click();
    document.getElementById('add-honor').click();
    document.getElementById('add-cert').click();
    document.getElementById('add-cert').click();
    var honors = document.querySelectorAll('#honors-container .honor-input');
    honors[0].value = 'H1';
    honors[1].value = 'H2';
    var certs = document.querySelectorAll('#certificates-container .cert-input');
    certs[0].value = 'C1';
    certs[1].value = 'C2';
    document.querySelectorAll('#honors-container .honor-input, #certificates-container .cert-input').forEach(function(input) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(700);
  await evaluate(`(function () {
    document.querySelectorAll('#honors-container .chip-move-up')[1].click();
    document.querySelectorAll('#certificates-container .chip-move-up')[1].click();
    return true;
  })()`, false);
  await sleep(700);
  const chipFamilies = await evaluate(`(function () {
    return {
      honors: Array.from(document.querySelectorAll('#honors-container .honor-input')).map(function(input) { return input.value; }),
      certs: Array.from(document.querySelectorAll('#certificates-container .cert-input')).map(function(input) { return input.value; }),
      honorTools: document.querySelectorAll('#honors-container .chip-tools').length,
      certTools: document.querySelectorAll('#certificates-container .chip-tools').length,
      honorOrdinals: Array.from(document.querySelectorAll('#honors-container .chip-ordinal')).map(function(node) { return node.textContent; }),
      certOrdinals: Array.from(document.querySelectorAll('#certificates-container .chip-ordinal')).map(function(node) { return node.textContent; })
    };
  })()`, false);
  record('荣誉和技能证书各自独立排序并重排序号',
    chipFamilies.honors.join(',') === 'H2,H1' && chipFamilies.certs.join(',') === 'C2,C1' &&
      chipFamilies.honorTools === 2 && chipFamilies.certTools === 2 &&
      chipFamilies.honorOrdinals.join(',') === '1,2' && chipFamilies.certOrdinals.join(',') === '1,2',
    JSON.stringify(chipFamilies));

  const chipExported = await evaluate(`(function () {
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
  let chipDraft = {};
  try { chipDraft = JSON.parse(chipExported || '{}'); } catch {}
  const chipActiveName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const chipActiveDraft = (chipDraft.manuscripts || []).filter((item) => item.name === chipActiveName)[0];
  const chipData = chipActiveDraft && chipActiveDraft.data;
  record('导出 JSON 保留技能/荣誉/证书排序',
    Boolean(chipData) && chipData.skills === 'TypeScript, JavaScript' &&
      chipData.honors === 'H2\nH1' && chipData.certificates === 'C2\nC1',
    JSON.stringify(chipData && { skills: chipData.skills, honors: chipData.honors, certificates: chipData.certificates }));

  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(600);
  const chipEnglish = await evaluate(`(function () {
    var tools = document.querySelector('#skills-container .chip-tools');
    return {
      drag: tools.querySelector('.chip-drag-handle').getAttribute('title'),
      up: tools.querySelector('.chip-move-up').getAttribute('title'),
      down: tools.querySelector('.chip-move-down').getAttribute('title')
    };
  })()`, false);
  await evaluate(`document.querySelector('.lang-option[data-lang="zh"]').click(); true`, false);
  await sleep(500);
  const inputChipDrag = await evaluate(`(function () {
    var input = document.querySelector('#skills-container .skill-input');
    var dt = new DataTransfer();
    input.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true, dataTransfer: dt }));
    return {
      lines: document.querySelectorAll('#form-panel .chip-drop-line').length,
      dragging: document.querySelectorAll('#form-panel .chip-item.is-dragging').length
    };
  })()`, false);
  record('英文界面翻译 chip 工具条且输入框不触发拖拽',
    chipEnglish.drag === 'Drag to reorder' && chipEnglish.up === 'Move up' && chipEnglish.down === 'Move down' &&
      inputChipDrag.lines === 0 && inputChipDrag.dragging === 0,
    JSON.stringify({ en: chipEnglish, input: inputChipDrag }));

  await screenshot('05-技能排序后.png');

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} entry-order tests`);
  if (failed) process.exitCode = 1;
} finally {
  try { if (socket) socket.close(); } catch {}
  try { chrome.kill(); } catch {}
}
