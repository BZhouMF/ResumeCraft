// 切换模板的端到端回归：左栏稿件菜单里的「切换模板」入口，只改版式不改内容。
// 覆盖：入口/弹窗结构（与新建稿件同款封面卡片）、当前模板禁用态、封面用示例内容渲染、
// 应用后页眉与左栏同步、工作区预览按新模板重排、取消不改动、以及给非活跃稿件换模板。
// 运行：node tests/run-template-switch-tests.mjs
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
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-template-tests-')));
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

async function waitUntil(expression, timeout = 8000) {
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
  if (!ok) process.exitCode = 1;
}

// 打开某份稿件的三点菜单，再点「切换模板」
async function openTemplateModalFor(name) {
  await evaluate(`(() => {
    const items = Array.from(document.querySelectorAll('.manuscript-item'));
    const item = items.filter((el) => el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(name)})[0];
    if (!item) return false;
    item.querySelector('.manuscript-menu-btn').click();
    return true;
  })()`);
  await sleep(150);
  await evaluate(`document.querySelector('#manuscript-menu [data-menu-action="template"]').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`!document.getElementById('template-switch-grid').querySelector('.create-card-skeleton')`, 20000);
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
  evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    return reply.result.value;
  };
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 300));
    }
    if (message.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(String(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text).slice(0, 300));
    }
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1200);
  await evaluate(`localStorage.clear(); true`);
  await send('Page.reload');
  await sleep(1200);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`document.getElementById('welcome-import-btn').click(); true`);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1200);

  const activeName = await evaluate(`document.querySelector('.manuscript-item.is-active .manuscript-name').textContent.trim()`);
  const personName = await evaluate(`document.getElementById('fullname').value.trim()`);
  const started = await evaluate(`({
    header: document.getElementById('editor-template-name').textContent.trim(),
    pages: document.querySelectorAll('#preview-canvas .resume-page').length,
    railMeta: document.querySelector('.manuscript-item.is-active .manuscript-meta').textContent.trim()
  })`);

  // 1) 预览页眉上的显式「切换模板」按钮
  const btnInfo = await evaluate(`(() => {
    const btn = document.getElementById('switch-template-btn');
    if (!btn) return { exists: false };
    const rect = btn.getBoundingClientRect();
    const head = document.querySelector('.preview-head').getBoundingClientRect();
    return { exists: true, text: btn.textContent.trim(), visible: rect.width > 0 && rect.height > 0, insideHead: rect.right <= head.right + 1 && rect.left >= head.left - 1 };
  })()`);
  record('预览页眉有显式切换模板按钮', btnInfo.exists && btnInfo.visible && btnInfo.text === '切换模板', `${btnInfo.text} insideHead=${btnInfo.insideHead}`);
  await evaluate(`document.getElementById('switch-template-btn').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  record('点按钮能打开切换弹窗', true);
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);

  // 2) 左栏菜单入口
  await evaluate(`document.querySelector('.manuscript-item.is-active .manuscript-menu-btn').click(); true`);
  await sleep(150);
  const menuActions = await evaluate(`Array.from(document.querySelectorAll('#manuscript-menu [data-menu-action]')).map((el) => el.getAttribute('data-menu-action')).join(',')`);
  record('左栏菜单含「切换模板」', menuActions.split(',').includes('template'), menuActions);

  // 3) 弹窗结构 + 当前模板禁用
  await evaluate(`document.querySelector('#manuscript-menu [data-menu-action="template"]').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  const modal = await evaluate(`({
    cards: document.querySelectorAll('#template-switch-grid .create-card').length,
    currentTag: document.querySelectorAll('#template-switch-grid .template-card-tag').length,
    count: document.getElementById('template-switch-count').textContent.trim(),
    disabled: document.getElementById('template-switch-apply').disabled
  })`);
  record('模板清单 14 套且标出当前模板', modal.cards === 14 && modal.currentTag === 1 && modal.count === '14',
    `cards=${modal.cards} tag=${modal.currentTag} count=${modal.count}`);
  const cardLayout = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const cards = Array.from(grid.querySelectorAll('.create-card'));
    const rows = new Set(cards.map((el) => Math.round(el.getBoundingClientRect().y)));
    const gridRect = grid.getBoundingClientRect();
    const overflow = cards.some((el) => el.getBoundingClientRect().right > gridRect.right + 1);
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    const previews = Array.from(grid.querySelectorAll('.create-card-preview'));
    const firstCover = previews[0];
    const firstPage = firstCover ? firstCover.firstElementChild : null;
    return { rows: rows.size, count: cards.length, overflow, cols, previews: previews.length,
      previewH: Math.round(previews[0].getBoundingClientRect().height),
      // 封面页面必须贴容器左侧：预览页宽由高度等比缩出（260→185px），容器更宽，
      // 若容器 justify-content:center 会左右各留白一半，看起来像“靠下居中”的横向版本
      leftGap: firstPage ? +(firstPage.getBoundingClientRect().left - firstCover.getBoundingClientRect().left).toFixed(1) : null,
      rightGap: firstPage ? +(firstCover.getBoundingClientRect().right - firstPage.getBoundingClientRect().right).toFixed(1) : null };
  })()`);
  record('弹窗用新建稿件同款四列封面卡片', cardLayout.cols === 4 && cardLayout.rows === 4 && cardLayout.count === 14
    && !cardLayout.overflow && cardLayout.previewH >= 200,
    `cols=${cardLayout.cols} rows=${cardLayout.rows} previewH=${cardLayout.previewH} overflow=${cardLayout.overflow}`);
  record('切换弹窗封面贴左（右侧留白）', cardLayout.leftGap === 0 && cardLayout.rightGap > 20,
    `leftGap=${cardLayout.leftGap} rightGap=${cardLayout.rightGap}`);
  record('停在当前模板时应用按钮禁用', modal.disabled === true, String(modal.disabled));
  await waitUntil(`document.querySelectorAll('#template-switch-grid .create-card-preview .resume-page').length === 14`, 25000);
  const covers = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const cards = Array.from(grid.querySelectorAll('.create-card'));
    const people = { '11': '陈知远', '12': '林致远', '13': '王建国', '14': '沈知夏' };
    const schools = { '11': '清华大学', '12': '上海交通大学', '13': '成都机电工程学校', '14': '中国美术学院' };
    const pages = cards.map((card) => card.querySelector('.create-card-preview .resume-page')).filter(Boolean);
    const text = pages.map((el) => el.textContent).join(' ');
    const bad = cards.filter((card) => {
      const id = card.getAttribute('data-template');
      const page = card.querySelector('.create-card-preview .resume-page');
      const expectedName = people[id] || '周明远';
      const expectedSchool = schools[id] || '浙江大学';
      return !page || !page.textContent.includes(expectedName) || !page.textContent.includes(expectedSchool);
    }).map((card) => card.getAttribute('data-template'));
    return {
      rendered: pages.length,
      skeletons: grid.querySelectorAll('.create-card-skeleton').length,
      bad,
      // 测试稿人物与展示样稿同名，改用样稿独有文案判断：封面里不该出现测试稿精简过的自评
      draftLeak: text.includes('性能优化先用 Lighthouse 定位再动手。'),
      onePageEach: pages.every((el) => el.parentElement.querySelectorAll('.resume-page').length === 1)
    };
  })()`);
  record('十四张封面都用示例内容渲染', covers.rendered === 14 && covers.skeletons === 0 && covers.bad.length === 0
    && !covers.draftLeak && covers.onePageEach,
    `rendered=${covers.rendered} bad=${covers.bad.join(',')} draftLeak=${covers.draftLeak}`);

  // 3) 取消不改动
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
  const afterCancel = await evaluate(`document.getElementById('editor-template-name').textContent.trim()`);
  record('取消后模板不变', afterCancel === started.header, `${started.header} → ${afterCancel}`);

  // 4) 选另一套模板并应用
  await openTemplateModalFor(activeName);
  await evaluate(`(() => {
    const card = Array.from(document.querySelectorAll('#template-switch-grid .create-card'))
      .find((el) => el.getAttribute('data-template') === '3');
    card.click();
    return true;
  })()`);
  await waitUntil(`!document.getElementById('template-switch-apply').disabled`, 4000);
  const applied = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const selected = grid.querySelectorAll('.create-card.is-selected');
    return {
      selected: selected.length,
      selectedId: selected[0] ? selected[0].getAttribute('data-template') : '',
      covers: grid.querySelectorAll('.create-card-preview .resume-page').length,
      tagOn: (grid.querySelector('.template-card-tag') || {}).closest
        ? grid.querySelector('.template-card-tag').closest('.create-card').getAttribute('data-template') : ''
    };
  })()`);
  record('选中态唯一且指向模板 3', applied.selected === 1 && applied.selectedId === '3', `${applied.selectedId}`);
  record('换选中不重排封面且当前标记不动', applied.covers === 14 && applied.tagOn !== '3', `covers=${applied.covers} tagOn=${applied.tagOn}`);

  await evaluate(`document.getElementById('template-switch-apply').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
  await waitUntil(`document.getElementById('editor-template-name').textContent.trim() !== ${JSON.stringify(started.header)}`, 8000);
  await sleep(900);
  const afterApply = await evaluate(`({
    header: document.getElementById('editor-template-name').textContent.trim(),
    railMeta: document.querySelector('.manuscript-item.is-active .manuscript-meta').textContent.trim(),
    pages: document.querySelectorAll('#preview-canvas .resume-page').length,
    firstPageText: (document.querySelector('#preview-canvas .resume-page') || { textContent: '' }).textContent,
    toast: document.getElementById('toast').textContent.trim()
  })`);
  record('页眉模板名已切换', afterApply.header !== started.header && afterApply.header.length > 0, `${started.header} → ${afterApply.header}`);
  record('左栏元信息同步新模板', afterApply.railMeta.includes(afterApply.header), afterApply.railMeta);
  record('预览已按新模板重排且内容保留', afterApply.pages > 0 && afterApply.firstPageText.includes(personName), `pages=${afterApply.pages}`);
  record('应用后有 toast 提示', afterApply.toast.includes(afterApply.header), afterApply.toast);

  // 5) 页眉模板名也能开弹窗（给当前稿件）
  await evaluate(`document.getElementById('editor-template-chip').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  const viaChip = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const selected = grid.querySelector('.create-card.is-selected');
    return {
      cards: grid.querySelectorAll('.create-card').length,
      covers: grid.querySelectorAll('.create-card-preview .resume-page').length,
      skeletons: grid.querySelectorAll('.create-card-skeleton').length,
      selected: selected ? selected.getAttribute('data-template') : ''
    };
  })()`);
  record('页眉模板名可直接开切换弹窗', viaChip.cards === 14 && viaChip.selected === '3', `cards=${viaChip.cards} selected=${viaChip.selected}`);
  record('重开弹窗封面秒出（缓存复用）', viaChip.covers === 14 && viaChip.skeletons === 0, `covers=${viaChip.covers} skeletons=${viaChip.skeletons}`);
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);

  // 6) 新建稿件弹窗与切换弹窗共用卡片样式，但选中态互不干扰
  await evaluate(`document.getElementById('new-manuscript-btn').click(); true`);
  await waitUntil(`!document.getElementById('create-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`document.querySelectorAll('#create-template-grid .create-card-preview .resume-page').length === 14`, 25000);
  await evaluate(`(() => {
    const card = Array.from(document.querySelectorAll('#create-template-grid .create-card'))
      .find((el) => el.getAttribute('data-template') === '6');
    card.click();
    return true;
  })()`);
  const crossModal = await evaluate(`(() => {
    const create = document.getElementById('create-template-grid');
    const sw = document.getElementById('template-switch-grid');
    const createSel = create.querySelector('.create-card.is-selected');
    const switchSel = sw.querySelector('.create-card.is-selected');
    const preview = create.querySelector('.create-card-preview');
    const page = preview ? preview.firstElementChild : null;
    return {
      createSelected: create.querySelectorAll('.create-card.is-selected').length,
      createId: createSel ? createSel.getAttribute('data-template') : '',
      switchSelected: sw.querySelectorAll('.create-card.is-selected').length,
      switchId: switchSel ? switchSel.getAttribute('data-template') : '',
      createLeftGap: page ? +(page.getBoundingClientRect().left - preview.getBoundingClientRect().left).toFixed(1) : null,
      createRightGap: page ? +(preview.getBoundingClientRect().right - page.getBoundingClientRect().right).toFixed(1) : null
    };
  })()`);
  record('新建弹窗选中不影响切换弹窗', crossModal.createSelected === 1 && crossModal.createId === '6'
    && crossModal.switchSelected === 1 && crossModal.switchId === '3',
    `create=${crossModal.createId} switch=${crossModal.switchId}`);
  record('新建弹窗封面贴左（右侧留白）', crossModal.createLeftGap === 0 && crossModal.createRightGap > 20,
    `leftGap=${crossModal.createLeftGap} rightGap=${crossModal.createRightGap}`);
  await evaluate(`document.querySelector('#create-modal [data-close="create-modal"].btn-secondary').click(); true`);
  await waitUntil(`document.getElementById('create-modal').classList.contains('hidden')`, 3000);

  // 7) 给非活跃稿件换模板
  const otherName = await evaluate(`(() => {
    const item = Array.from(document.querySelectorAll('.manuscript-item')).find((el) => !el.classList.contains('is-active'));
    return item ? item.querySelector('.manuscript-name').textContent.trim() : '';
  })()`);
  if (otherName) {
    const activeHeaderBefore = await evaluate(`document.getElementById('editor-template-name').textContent.trim()`);
    await openTemplateModalFor(otherName);
    const otherSelected = await evaluate(`(() => {
      const cards = Array.from(document.querySelectorAll('#template-switch-grid .create-card'));
      const current = cards.find((el) => el.classList.contains('is-selected'));
      const next = cards.find((el) => !el.classList.contains('is-selected'));
      next.click();
      return { current: current ? current.getAttribute('data-template') : '', next: next.getAttribute('data-template') };
    })()`);
    await waitUntil(`!document.getElementById('template-switch-apply').disabled`, 4000);
    await evaluate(`document.getElementById('template-switch-apply').click(); true`);
    await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
    await sleep(600);
    const otherState = await evaluate(`(() => {
      const item = Array.from(document.querySelectorAll('.manuscript-item')).find((el) => el.querySelector('.manuscript-name').textContent.trim() === ${JSON.stringify(otherName)});
      return {
        meta: item ? item.querySelector('.manuscript-meta').textContent.trim() : '',
        activeHeader: document.getElementById('editor-template-name').textContent.trim()
      };
    })()`);
    record('非活跃稿件也能换模板', otherState.meta !== '' && !otherState.meta.includes(otherSelected.current),
      `${otherSelected.current} → ${otherSelected.next} / ${otherState.meta}`);
    record('换非活跃稿件不影响当前稿件页眉', otherState.activeHeader === activeHeaderBefore, otherState.activeHeader);
  }

  // 8) C4：行业 / 求职阶段筛选（新建弹窗）
  await evaluate(`document.getElementById('new-manuscript-btn').click(); true`);
  await waitUntil(`!document.getElementById('create-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`document.querySelectorAll('#create-template-grid .create-card-preview .resume-page').length === 14`, 25000);

  const filterBase = await evaluate(`(() => {
    const grid = document.getElementById('create-template-grid');
    const box = document.getElementById('create-template-filter');
    const rows = box.querySelectorAll('.template-filter-row');
    const chips = box.querySelectorAll('.template-filter-chip');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    return {
      rows: rows.length,
      chips: chips.length,
      industryChips: rows[0] ? rows[0].querySelectorAll('.template-filter-chip').length : 0,
      stageChips: rows[1] ? rows[1].querySelectorAll('.template-filter-chip').length : 0,
      active: box.querySelectorAll('.template-filter-chip.is-active').length,
      fits: grid.querySelectorAll('.create-card-fit').length,
      visible: visible.length,
      count: document.getElementById('create-template-count').textContent.trim(),
      fit3: (grid.querySelector('.create-card[data-template="3"] .create-card-fit') || {}).textContent || ''
    };
  })()`);
  record('筛选栏为行业 9 + 阶段 5 个 chip、默认全部', filterBase.rows === 2 && filterBase.industryChips === 9
    && filterBase.stageChips === 5 && filterBase.chips === 14 && filterBase.active === 2,
    `rows=${filterBase.rows} industry=${filterBase.industryChips} stage=${filterBase.stageChips} active=${filterBase.active}`);
  record('14 张卡片都有行业摘要、默认全部可见', filterBase.fits === 14 && filterBase.visible === 14
    && filterBase.count === '14' && filterBase.fit3.includes('通用'),
    `fits=${filterBase.fits} visible=${filterBase.visible} count=${filterBase.count} fit3=${filterBase.fit3}`);

  await evaluate(`document.querySelector('#create-template-filter .template-filter-chip[data-filter-kind="industry"][data-filter-value="creative"]').click(); true`);
  const creativeFiltered = await evaluate(`(() => {
    const grid = document.getElementById('create-template-grid');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    return {
      ids: visible.map((el) => el.getAttribute('data-template')).join(','),
      count: document.getElementById('create-template-count').textContent.trim()
    };
  })()`);
  record('行业筛「设计内容」命中 6/7/14', creativeFiltered.ids === '6,7,14' && creativeFiltered.count === '3 / 14',
    `ids=${creativeFiltered.ids} count=${creativeFiltered.count}`);

  await evaluate(`document.querySelector('#create-template-filter .template-filter-chip[data-filter-kind="stage"][data-filter-value="management"]').click(); true`);
  const emptyFiltered = await evaluate(`(() => {
    const grid = document.getElementById('create-template-grid');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    return {
      visible: visible.length,
      count: document.getElementById('create-template-count').textContent.trim(),
      emptyShown: document.getElementById('create-template-empty').classList.contains('show')
    };
  })()`);
  record('行业「设计内容」+ 阶段「管理高管」无结果并显示空态', emptyFiltered.visible === 0
    && emptyFiltered.count === '0 / 14' && emptyFiltered.emptyShown === true,
    `visible=${emptyFiltered.visible} count=${emptyFiltered.count} empty=${emptyFiltered.emptyShown}`);

  await evaluate(`document.querySelector('#create-template-empty [data-template-filter-reset="create"]').click(); true`);
  const filterReset = await evaluate(`(() => {
    const grid = document.getElementById('create-template-grid');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    return {
      visible: visible.length,
      count: document.getElementById('create-template-count').textContent.trim(),
      active: document.querySelectorAll('#create-template-filter .template-filter-chip.is-active').length,
      emptyShown: document.getElementById('create-template-empty').classList.contains('show')
    };
  })()`);
  record('清除筛选恢复全部 14 套', filterReset.visible === 14 && filterReset.count === '14'
    && filterReset.active === 2 && filterReset.emptyShown === false,
    `visible=${filterReset.visible} count=${filterReset.count} active=${filterReset.active}`);
  await evaluate(`document.querySelector('#create-modal [data-close="create-modal"].btn-secondary').click(); true`);
  await waitUntil(`document.getElementById('create-modal').classList.contains('hidden')`, 3000);

  // 9) C4：切换弹窗筛选、选中回退、语言与重开复位
  await openTemplateModalFor(activeName);
  await evaluate(`document.querySelector('#template-switch-filter .template-filter-chip[data-filter-kind="stage"][data-filter-value="academic"]').click(); true`);
  const switchFiltered = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    const selected = grid.querySelector('.create-card.is-selected');
    return {
      ids: visible.map((el) => el.getAttribute('data-template')).join(','),
      count: document.getElementById('template-switch-count').textContent.trim(),
      selected: selected ? selected.getAttribute('data-template') : '',
      applyDisabled: document.getElementById('template-switch-apply').disabled
    };
  })()`);
  record('切换弹窗按阶段筛「学术申请」命中 6/11', switchFiltered.ids === '6,11' && switchFiltered.count === '2 / 14',
    `ids=${switchFiltered.ids} count=${switchFiltered.count}`);
  record('筛掉当前模板后选中回落到第一张可见卡', switchFiltered.selected === '6' && switchFiltered.applyDisabled === false,
    `selected=${switchFiltered.selected} disabled=${switchFiltered.applyDisabled}`);

  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`);
  await sleep(200);
  const englishFilter = await evaluate(`(() => {
    const box = document.getElementById('template-switch-filter');
    const chips = Array.from(box.querySelectorAll('.template-filter-chip')).map((el) => el.textContent.trim());
    const fit3 = document.querySelector('#template-switch-grid .create-card[data-template="3"] .create-card-fit');
    return {
      label: box.querySelector('.template-filter-label').textContent.trim(),
      chips: chips.join('|'),
      fit3: fit3 ? fit3.textContent.trim() : '',
      name3: document.querySelector('#template-switch-grid .create-card[data-template="3"] .create-card-name').textContent.trim()
    };
  })()`);
  record('英文界面筛选 chip、卡片摘要与模板名同步翻译', englishFilter.label === 'Industry'
    && englishFilter.chips.includes('All') && englishFilter.chips.includes('Creative') && englishFilter.chips.includes('Academic')
    && englishFilter.fit3.includes('General') && englishFilter.name3 === 'Cream Caramel',
    `label=${englishFilter.label} fit3=${englishFilter.fit3} name3=${englishFilter.name3}`);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`);
  await sleep(150);

  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);
  await openTemplateModalFor(activeName);
  const reopened = await evaluate(`(() => {
    const grid = document.getElementById('template-switch-grid');
    const visible = Array.from(grid.querySelectorAll('.create-card')).filter((el) => !el.classList.contains('is-filtered-out'));
    return {
      visible: visible.length,
      count: document.getElementById('template-switch-count').textContent.trim(),
      active: document.querySelectorAll('#template-switch-filter .template-filter-chip.is-active').length,
      label: document.querySelector('#template-switch-filter .template-filter-label').textContent.trim(),
      emptyShown: document.getElementById('template-switch-empty').classList.contains('show')
    };
  })()`);
  record('重开弹窗筛选复位为全部、中文标签还原', reopened.visible === 14 && reopened.count === '14'
    && reopened.active === 2 && reopened.label === '行业' && reopened.emptyShown === false,
    `visible=${reopened.visible} count=${reopened.count} active=${reopened.active} label=${reopened.label}`);
  await evaluate(`document.getElementById('template-switch-cancel').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 3000);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok);
  console.log(`\n${results.length - failed.length}/${results.length} PASS`);
  process.exitCode = failed.length ? 1 : 0;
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
