// E8 端到端回归：左栏稿件搜索、置顶、排序与置顶持久化
// 运行：node tests/run-rail-tests.mjs
// 覆盖：按姓名/模板搜索、无结果空态、清除搜索、菜单置顶/取消置顶、
//       置顶优先、按名称/最近修改排序、排序偏好记忆、搜索与排序组合、英文文案。
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const fixtureTotal = JSON.parse(readFileSync(fixturePath, 'utf8')).manuscripts.length;
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-rail-tests-')));
const shotDir = join(projectRoot, 'test-img', '左栏检索排序');
const port = 25000 + Math.floor(Math.random() * 30000);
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

const namesExpression = `Array.from(document.querySelectorAll('#manuscript-list .manuscript-item .manuscript-name')).map(function (el) { return el.textContent.trim(); })`;
const countExpression = `document.querySelectorAll('#manuscript-list .manuscript-item').length`;

async function setSearch(value) {
  await evaluate(`(function () {
    var input = document.getElementById('manuscript-search');
    input.value = ${JSON.stringify(value)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(180);
}

async function clickManuscript(name) {
  await evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('#manuscript-list .manuscript-item')).filter(function (el) {
      return el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (item) item.click();
    return Boolean(item);
  })()`, false);
  await sleep(650);
}

async function openManuscriptMenu(name) {
  return evaluate(`(function () {
    var item = Array.from(document.querySelectorAll('#manuscript-list .manuscript-item')).filter(function (el) {
      return el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)};
    })[0];
    if (!item) return false;
    item.querySelector('.manuscript-menu-btn').click();
    return !document.getElementById('manuscript-menu').classList.contains('hidden');
  })()`, false);
}

async function clickMenuAction(action) {
  await evaluate(`document.querySelector('#manuscript-menu [data-menu-action="${action}"]').click(); true`, false);
  await sleep(260);
}

async function clickSort(value) {
  await evaluate(`document.getElementById('rail-sort-btn').click(); true`, false);
  await sleep(120);
  await evaluate(`document.querySelector('#rail-sort-menu [data-rail-sort="${value}"]').click(); true`, false);
  await sleep(260);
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
  await sleep(1400);

  const initial = await evaluate(`({
    search: Boolean(document.getElementById('manuscript-search')),
    sort: Boolean(document.getElementById('rail-sort-btn')),
    count: ${countExpression},
    countLabel: document.getElementById('manuscript-count').textContent
  })`, false);
  record('左栏出现搜索框、排序入口并保留稿件总数',
    initial.search && initial.sort && initial.count === fixtureTotal && initial.countLabel === String(fixtureTotal), JSON.stringify(initial));

  await setSearch('沈知夏');
  const byPerson = await evaluate(`({
    names: ${namesExpression},
    count: ${countExpression},
    total: document.getElementById('manuscript-count').textContent,
    clear: !document.getElementById('manuscript-search-clear').classList.contains('hidden')
  })`, false);
  record('按简历姓名搜索只保留两份匹配稿件且总数不变',
    byPerson.count === 2 && byPerson.total === String(fixtureTotal) && byPerson.clear &&
    byPerson.names.every((name) => name.indexOf('沈知夏') !== -1), JSON.stringify(byPerson));
  await screenshot('01-按姓名搜索.png');

  await setSearch('极夜极简');
  const byTemplate = await evaluate(`({
    names: ${namesExpression},
    count: ${countExpression}
  })`, false);
  record('按模板名搜索生效',
    byTemplate.count === 2 && byTemplate.names.every((name) => name.indexOf('极夜极简') !== -1), JSON.stringify(byTemplate));

  await setSearch('完全不存在的稿件');
  const noResult = await evaluate(`({
    count: ${countExpression},
    empty: document.querySelector('#manuscript-list .rail-empty') ? document.querySelector('#manuscript-list .rail-empty').textContent : '',
    clear: Boolean(document.querySelector('#manuscript-list [data-rail-clear-search]'))
  })`, false);
  record('无匹配时显示空状态和清除入口',
    noResult.count === 0 && noResult.empty.indexOf('没有匹配的稿件') !== -1 && noResult.clear, JSON.stringify(noResult));
  await screenshot('02-无匹配空态.png');

  await evaluate(`document.querySelector('#manuscript-list [data-rail-clear-search]').click(); true`, false);
  await sleep(220);
  const cleared = await evaluate(`({
    count: ${countExpression},
    value: document.getElementById('manuscript-search').value,
    clear: document.getElementById('manuscript-search-clear').classList.contains('hidden')
  })`, false);
  record('清除搜索恢复全部稿件', cleared.count === fixtureTotal && cleared.value === '' && cleared.clear, JSON.stringify(cleared));

  // 打开自动保存，验证置顶状态真实写入本机快照
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (!toggle.checked) {
      toggle.checked = true;
      toggle.dispatchEvent(new Event('change', { bubbles: true }));
    }
    return true;
  })()`, false);
  await waitUntil(`document.getElementById('autosave-toggle').checked === true`, 5000);
  await sleep(500);

  const beforePin = await evaluate(`${namesExpression}`, false);
  const pinTarget = beforePin[2];
  await openManuscriptMenu(pinTarget);
  const pinLabelBefore = await evaluate(`document.querySelector('#manuscript-menu-pin span').textContent`, false);
  await clickMenuAction('pin');
  const pinned = await evaluate(`({
    names: ${namesExpression},
    first: document.querySelector('#manuscript-list .manuscript-item .manuscript-name').textContent.trim(),
    pinCount: document.querySelectorAll('#manuscript-list .manuscript-pin').length,
    toast: document.getElementById('toast').textContent
  })`, false);
  record('三点菜单可置顶，置顶稿排到首位并显示图钉',
    pinLabelBefore === '置顶稿件' && pinned.first === pinTarget && pinned.pinCount === 1 &&
    pinned.toast.indexOf('已置顶') !== -1, JSON.stringify({ target: pinTarget, pinned }));
  await screenshot('03-置顶结果.png');

  const snapshot = await evaluate(`(function () {
    try {
      var raw = localStorage.getItem('resumecraft.workspace.v2');
      if (!raw) return null;
      var data = JSON.parse(raw);
      var item = (data.manuscripts || []).filter(function (ms) { return ms.name === ${JSON.stringify(pinTarget)}; })[0];
      return item ? { pinned: Boolean(item.pinned), total: data.manuscripts.length } : null;
    } catch (error) { return { error: error.message }; }
  })()`, false);
  record('置顶状态写入自动保存快照', snapshot && snapshot.pinned === true && snapshot.total === fixtureTotal, JSON.stringify(snapshot));

  await send('Page.reload', { ignoreCache: true });
  await sleep(900);
  await waitUntil(`document.body.dataset.appReady === '1' && !document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(1200);
  const restoredPin = await evaluate(`({
    count: ${countExpression},
    first: document.querySelector('#manuscript-list .manuscript-item .manuscript-name').textContent.trim(),
    pinCount: document.querySelectorAll('#manuscript-list .manuscript-pin').length,
    search: document.getElementById('manuscript-search').value
  })`, false);
  record('重载后从本机快照恢复置顶顺序',
    restoredPin.count === fixtureTotal && restoredPin.first === pinTarget && restoredPin.pinCount === 1 && restoredPin.search === '',
    JSON.stringify(restoredPin));

  await openManuscriptMenu(pinTarget);
  const pinLabelAfter = await evaluate(`document.querySelector('#manuscript-menu-pin span').textContent`, false);
  record('已置顶稿件的菜单文案变为取消置顶', pinLabelAfter === '取消置顶', pinLabelAfter);
  await evaluate(`document.body.click(); true`, false);

  const otherName = beforePin[0];
  await clickManuscript(otherName);
  const afterSwitch = await evaluate(`({
    first: document.querySelector('#manuscript-list .manuscript-item .manuscript-name').textContent.trim(),
    active: document.getElementById('editor-manuscript-name').textContent
  })`, false);
  record('切换稿件后置顶稿仍保持在首位',
    afterSwitch.first === pinTarget && afterSwitch.active === otherName, JSON.stringify(afterSwitch));

  await clickSort('name');
  const byName = await evaluate(`({
    names: ${namesExpression},
    current: document.querySelector('#rail-sort-menu .rail-sort-option.is-current').getAttribute('data-rail-sort'),
    saved: localStorage.getItem('resumecraft.railSort')
  })`, false);
  const expectedTail = byName.names.slice(1).slice().sort((a, b) => a.localeCompare(b, 'zh-Hans-CN', { numeric: true, sensitivity: 'base' }));
  record('按名称排序时置顶稿优先，其余按名称排列',
    byName.current === 'name' && byName.saved === 'name' && byName.names[0] === pinTarget &&
    JSON.stringify(byName.names.slice(1)) === JSON.stringify(expectedTail), JSON.stringify(byName));
  await evaluate(`document.getElementById('rail-sort-btn').click(); true`, false);
  await sleep(160);
  await screenshot('04-排序菜单.png');

  await evaluate(`document.getElementById('rail-sort-dir').click(); true`, false);
  await sleep(350);
  const desc = await evaluate(`({
    names: ${namesExpression},
    label: document.getElementById('rail-sort-dir-label').textContent.trim(),
    title: document.getElementById('rail-sort-btn').title,
    saved: JSON.parse(localStorage.getItem('resumecraft.railSortDirs') || '{}')
  })`, false);
  const expectedDesc = expectedTail.slice().reverse();
  record('排序菜单可切换降序并反转当前顺序',
    desc.label === '降序' && desc.title.indexOf('降序') !== -1 &&
    JSON.stringify(desc.names.slice(1)) === JSON.stringify(expectedDesc) &&
    desc.saved.name === 'desc', JSON.stringify(desc));
  await screenshot('06-降序排序.png');
  await evaluate(`document.body.click(); true`, false);

  await clickSort('updated');
  const updatedDirection = await evaluate(`({
    label: document.getElementById('rail-sort-dir-label').textContent.trim(),
    saved: JSON.parse(localStorage.getItem('resumecraft.railSortDirs') || '{}')
  })`, false);
  await clickSort('name');
  const nameDirection = await evaluate(`document.getElementById('rail-sort-dir-label').textContent.trim()`, false);
  record('最近修改默认降序，按名称保留上次选择的降序',
    updatedDirection.label === '降序' && updatedDirection.saved.updated === 'desc' &&
    nameDirection === '降序', JSON.stringify({ updatedDirection, nameDirection }));
  await evaluate(`document.body.click(); true`, false);

  await openManuscriptMenu(pinTarget);
  await clickMenuAction('pin');
  const unpinned = await evaluate(`({
    names: ${namesExpression},
    pinCount: document.querySelectorAll('#manuscript-list .manuscript-pin').length,
    toast: document.getElementById('toast').textContent
  })`, false);
  record('取消置顶后图钉消失且不再强制排首位',
    unpinned.pinCount === 0 && unpinned.names[0] !== pinTarget && unpinned.toast.indexOf('已取消置顶') !== -1,
    JSON.stringify({ target: pinTarget, unpinned }));

  // 按最近修改排序：编辑某稿后切走，该稿应回到首位
  await clickSort('updated');
  const updatedList = await evaluate(`${namesExpression}`, false);
  const editTarget = updatedList[updatedList.length - 1];
  await clickManuscript(editTarget);
  await evaluate(`(function () {
    var input = document.getElementById('fullname');
    input.value = '最近修改排序验证';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(650);
  const switchTarget = updatedList[0];
  await clickManuscript(switchTarget);
  const byUpdated = await evaluate(`({
    names: ${namesExpression},
    first: document.querySelector('#manuscript-list .manuscript-item .manuscript-name').textContent.trim(),
    current: document.querySelector('#rail-sort-menu .rail-sort-option.is-current').getAttribute('data-rail-sort')
  })`, false);
  record('按最近修改排序把刚编辑的稿件排到最前',
    byUpdated.current === 'updated' && byUpdated.first === editTarget, JSON.stringify({ editTarget, byUpdated }));

  await setSearch('周明远');
  const searchAndSort = await evaluate(`({
    count: ${countExpression},
    names: ${namesExpression}
  })`, false);
  record('搜索与排序可组合，筛选结果仍保持排序',
    searchAndSort.count > 0 && searchAndSort.names.every((name) => name.indexOf('周明远') !== -1), JSON.stringify(searchAndSort));
  await screenshot('05-搜索叠加排序.png');

  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(220);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  const english = await evaluate(`({
    placeholder: document.getElementById('manuscript-search').placeholder,
    sortTitle: document.getElementById('rail-sort-btn').title,
    sortOptions: Array.from(document.querySelectorAll('#rail-sort-menu [data-rail-sort] span:last-child')).map(function (el) { return el.textContent.trim(); }),
    direction: document.getElementById('rail-sort-dir-label').textContent.trim(),
    clear: document.getElementById('manuscript-search-clear').getAttribute('aria-label')
  })`, false);
  let englishPin = '';
  if (english.placeholder === 'Search manuscripts') {
    await openManuscriptMenu(searchAndSort.names[0]);
    englishPin = await evaluate(`document.querySelector('#manuscript-menu-pin span').textContent`, false);
    await evaluate(`document.body.click(); true`, false);
  }
  record('英文界面搜索、排序与置顶文案同步翻译',
    english.placeholder === 'Search manuscripts' &&
    english.sortTitle.indexOf('Sort manuscripts') === 0 &&
    JSON.stringify(english.sortOptions) === JSON.stringify(['Default order', 'Last modified', 'Name']) &&
    english.direction === 'Descending' &&
    english.clear === 'Clear search' && englishPin === 'Pin manuscript',
    JSON.stringify({ english, englishPin }));

  record('运行期间无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const passed = results.filter((item) => item.ok).length;
  console.log(`\n${passed}/${results.length} rail tests`);
  process.exitCode = passed === results.length ? 0 : 1;
} catch (error) {
  console.error('TEST ERROR', error.stack || error.message);
  process.exitCode = 1;
} finally {
  try { socket?.close(); } catch {}
  try { chrome.kill(); } catch {}
}
