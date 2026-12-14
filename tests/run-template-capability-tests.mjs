// C5 模板能力标记回归：manifest 的 features 必须与模板实现一致，卡片徽章必须按它派生。
// 覆盖：字段合法性、结构 vs layout.sidebar、侧栏额外承载、项目画廊与论文编号只有一家、
// 证件照框形状（按真实渲染量圆角）、通用能力（中英文 / 自动分页 / 头像开关）、卡片徽章与中英文案。
// 运行：node tests/run-template-capability-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-capability-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

const STRUCTURES = ['sidebar', 'single'];
const PHOTO_SHAPES = ['circle', 'rounded', 'square'];
const ORDERS = ['standard', 'academic', 'achievement', 'experience', 'project'];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到测试稿：${fixturePath}`);
  process.exit(1);
}

// 夹具按「单页 / 多页」命名，按模板分组后分别用于形状检查与英文多页检查
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const dataByTemplate = {};
for (const item of fixture.manuscripts) {
  const key = String(item.templateId);
  if (!dataByTemplate[key]) dataByTemplate[key] = {};
  if (String(item.name).startsWith('多页')) dataByTemplate[key].long = item.data;
  else dataByTemplate[key].short = item.data;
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

  // 先把能力矩阵与模板定义取出来，纯数据部分在 Node 侧断言
  const matrix = await evaluate(`window.templateRegistry.map(function (entry) {
    var id = String(entry.id);
    var def = (window.ResumeTemplates && window.ResumeTemplates[id]) || {};
    var layout = def.layout || {};
    return {
      id: id,
      file: entry.file,
      features: entry.features || null,
      industries: entry.industries || [],
      stages: entry.stages || [],
      sidebar: (layout.sidebar || []).map(String),
      main: (layout.main || []).map(String),
      templateGallery: Boolean(def.features && def.features.projectGallery)
    };
  })`);

  const ids = matrix.map((item) => item.id);
  record('能力矩阵覆盖 14 套模板', matrix.length === 14 && ids.length === 14, `count=${matrix.length}`);

  const shapeProblems = [];
  for (const entry of matrix) {
    const f = entry.features;
    if (!f) { shapeProblems.push(`${entry.id}:缺 features`); continue; }
    if (STRUCTURES.indexOf(f.structure) === -1) shapeProblems.push(`${entry.id}:structure=${f.structure}`);
    if (PHOTO_SHAPES.indexOf(f.photoShape) === -1) shapeProblems.push(`${entry.id}:photoShape=${f.photoShape}`);
    if (ORDERS.indexOf(f.sectionPriority) === -1) shapeProblems.push(`${entry.id}:sectionPriority=${f.sectionPriority}`);
    if (!Array.isArray(f.sidebarExtra)) shapeProblems.push(`${entry.id}:sidebarExtra 不是数组`);
    if (typeof f.projectGallery !== 'boolean' || typeof f.paperNumbering !== 'boolean') {
      shapeProblems.push(`${entry.id}:布尔字段类型不对`);
    }
  }
  record('features 字段齐全且取值合法', shapeProblems.length === 0, shapeProblems.join('; ') || '14/14');

  const structureProblems = matrix
    .filter((entry) => (entry.features.structure === 'sidebar') !== (entry.sidebar.length > 0))
    .map((entry) => `${entry.id}:声明=${entry.features.structure} sidebar=${entry.sidebar.join('|') || '空'}`);
  record('结构标记与 layout.sidebar 一致', structureProblems.length === 0, structureProblems.join('; ') || '14/14');

  const extraProblems = [];
  for (const entry of matrix) {
    const extra = entry.features.sidebarExtra || [];
    for (const section of extra) {
      if (entry.sidebar.indexOf(section) === -1) extraProblems.push(`${entry.id}:${section} 不在侧栏`);
    }
    const expected = entry.id === '12' ? 'education' : entry.id === '13' ? 'skills' : '';
    const actual = extra.slice().sort().join(',');
    if (actual !== expected) extraProblems.push(`${entry.id}:期望「${expected || '无'}」实际「${actual || '无'}」`);
  }
  record('侧栏额外承载只有 12 教育 / 13 技能', extraProblems.length === 0, extraProblems.join('; ') || '14/14');

  const galleryProblems = matrix
    .filter((entry) => entry.features.projectGallery !== entry.templateGallery)
    .map((entry) => `${entry.id}:manifest=${entry.features.projectGallery} template=${entry.templateGallery}`);
  const galleryOwners = matrix.filter((entry) => entry.features.projectGallery).map((entry) => entry.id).join(',');
  record('项目画廊标记两处一致且只有模板 14', galleryProblems.length === 0 && galleryOwners === '14',
    `${galleryProblems.join('; ') || '一致'} owners=${galleryOwners}`);

  const numberingOwners = matrix.filter((entry) => entry.features.paperNumbering).map((entry) => entry.id).join(',');
  record('论文编号标记只有模板 11', numberingOwners === '11', `owners=${numberingOwners}`);

  // 渲染实测：逐模板量头像框圆角、数画廊块、查 [1] 编号，再跑英文长稿与头像关闭
  await evaluate(`window.__capData = ${JSON.stringify(dataByTemplate)}; true`);
  const measured = await evaluate(`(async function () {
    var host = document.createElement('div');
    host.id = 'cap-host';
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:900px;';
    document.body.appendChild(host);
    var out = {};
    function isAvatar(img) {
      return /头像|Profile photo/.test(img.getAttribute('alt') || '');
    }
    function avatarShape(page) {
      var img = Array.prototype.slice.call(page.querySelectorAll('img')).filter(isAvatar)[0];
      if (!img) return null;
      var node = img;
      for (var i = 0; i < 4 && node; i += 1) {
        var cs = getComputedStyle(node);
        var radius = parseFloat(cs.borderTopLeftRadius) || 0;
        var rect = node.getBoundingClientRect();
        if (radius > 0 && rect.width > 0 && Math.abs(rect.width - rect.height) < 2) {
          return { radius: +radius.toFixed(1), size: +rect.width.toFixed(1), ratio: +(radius / rect.width).toFixed(3) };
        }
        node = node.parentElement;
      }
      return null;
    }
    function settle() {
      return new Promise(function (done) {
        requestAnimationFrame(function () { requestAnimationFrame(done); });
      });
    }
    var list = window.templateRegistry.map(function (entry) { return String(entry.id); });
    for (var n = 0; n < list.length; n += 1) {
      var id = list[n];
      var pair = window.__capData[id] || {};
      var short = pair.short || {};
      var long = pair.long || short;

      var zh = await window.ResumeLayout.renderResume({ data: JSON.parse(JSON.stringify(short)), templateId: id, lang: 'zh' });
      host.innerHTML = '';
      host.appendChild(zh.pages[0]);
      await settle();
      var shape = avatarShape(zh.pages[0]);
      var galleryBlocks = zh.pages[0].querySelectorAll('[data-resume-type="gallery"]').length;
      var galleryImgs = zh.pages[0].querySelectorAll('img[src^="data:image/svg"]').length;
      var numbered = zh.pages.some(function (page) { return /\\[1\\]/.test(page.textContent); });

      var offData = JSON.parse(JSON.stringify(short));
      offData.display = { avatar: false, age: true, politicalStatus: true };
      var off = await window.ResumeLayout.renderResume({ data: offData, templateId: id, lang: 'zh' });
      var offAvatarImgs = 0;
      for (var p = 0; p < off.pages.length; p += 1) {
        offAvatarImgs += Array.prototype.slice.call(off.pages[p].querySelectorAll('img')).filter(isAvatar).length;
      }

      var en = await window.ResumeLayout.renderResume({ data: JSON.parse(JSON.stringify(long)), templateId: id, lang: 'en' });
      var enText = en.pages.map(function (page) { return page.textContent; }).join(' ');

      out[id] = {
        pagesZh: zh.pages.length,
        pagesEn: en.pages.length,
        shape: shape,
        galleryBlocks: galleryBlocks,
        galleryImgs: galleryImgs,
        numbered: numbered,
        offAvatarImgs: offAvatarImgs,
        enHasEducation: /Education/.test(enText),
        enHasPageMark: /Page\\s*1/.test(enText)
      };
      host.innerHTML = '';
    }
    host.remove();
    return out;
  })()`);

  const classify = (shape) => {
    if (!shape) return 'none';
    if (shape.ratio >= 0.45) return 'circle';
    if (shape.ratio <= 0.15) return 'square';
    return 'rounded';
  };

  const photoProblems = [];
  for (const entry of matrix) {
    const actual = classify(measured[entry.id].shape);
    if (actual !== entry.features.photoShape) {
      photoProblems.push(`${entry.id}:声明 ${entry.features.photoShape} 实测 ${actual}`);
    }
  }
  record('证件照框形状与声明一致', photoProblems.length === 0, photoProblems.join('; ') || '14/14');

  const galleryRenderProblems = matrix.filter((entry) => {
    const info = measured[entry.id];
    const hasGallery = info.galleryBlocks > 0 || info.galleryImgs >= 4;
    return hasGallery !== Boolean(entry.features.projectGallery);
  }).map((entry) => entry.id);
  record('画廊块只出现在模板 14', galleryRenderProblems.length === 0, galleryRenderProblems.join(',') || '14/14');

  const numberingRenderProblems = matrix.filter((entry) => measured[entry.id].numbered !== Boolean(entry.features.paperNumbering))
    .map((entry) => `${entry.id}:实测=${measured[entry.id].numbered}`);
  record('[1] 编号只出现在模板 11', numberingRenderProblems.length === 0, numberingRenderProblems.join('; ') || '14/14');

  const universalProblems = [];
  for (const entry of matrix) {
    const info = measured[entry.id];
    if (!(info.pagesZh >= 1)) universalProblems.push(`${entry.id}:中文无页`);
    if (!(info.pagesEn >= 1)) universalProblems.push(`${entry.id}:英文无页`);
    if (!info.enHasEducation) universalProblems.push(`${entry.id}:英文缺 Education 标题`);
    if (info.offAvatarImgs !== 0) universalProblems.push(`${entry.id}:关头像后仍有 ${info.offAvatarImgs} 张`);
  }
  record('通用能力实测：中英文都出页、关头像无残留', universalProblems.length === 0,
    universalProblems.join('; ') || '14/14');

  // 非新生能力：14 套英文长稿都应自动分页到 2 页以上（模板 11/12/13/14 的专用长稿更厚）
  const pagingProblems = matrix.filter((entry) => measured[entry.id].pagesEn < 2).map((entry) => `${entry.id}:${measured[entry.id].pagesEn}页`);
  record('英文长稿自动续页到 2 页以上', pagingProblems.length === 0, pagingProblems.join(',') || '14/14');

  // 卡片徽章：导入夹具进入工作区后打开新建弹窗
  await evaluate(`document.getElementById('welcome-import-btn').click(); true`);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 25000);
  await sleep(800);
  await evaluate(`document.getElementById('new-manuscript-btn').click(); true`);
  await waitUntil(`!document.getElementById('create-modal').classList.contains('hidden')`, 5000);
  await sleep(300);

  const cards = await evaluate(`Array.prototype.slice.call(document.querySelectorAll('#create-template-grid .create-card')).map(function (card) {
    var tagBox = card.querySelector('.create-card-tags');
    return {
      id: String(card.getAttribute('data-template')),
      tags: Array.prototype.slice.call(card.querySelectorAll('.create-card-tag')).map(function (el) { return el.textContent.trim(); }),
      title: tagBox ? tagBox.getAttribute('title') : ''
    };
  })`);

  const byId = {};
  cards.forEach((card) => { byId[card.id] = card; });
  const badgeCountOk = cards.length === 14 && cards.every((card) => card.tags.length >= 1 && card.tags.length <= 2);
  record('14 张卡片都有 1–2 枚能力徽章', badgeCountOk,
    `cards=${cards.length} sizes=${cards.map((card) => card.tags.length).join('')}`);

  const expectedTags = {
    '1': ['侧栏'], '2': ['单栏'], '3': ['侧栏'], '4': ['侧栏'], '5': ['单栏'],
    '6': ['单栏'], '7': ['侧栏'], '8': ['侧栏'], '9': ['单栏'], '10': ['单栏'],
    '11': ['单栏', '论文编号'], '12': ['侧栏', '成就置顶'],
    '13': ['侧栏', '技能入侧栏'], '14': ['单栏', '项目画廊']
  };
  const tagProblems = Object.keys(expectedTags).filter((id) => {
    const actual = (byId[id] ? byId[id].tags : []).join('/');
    return actual !== expectedTags[id].join('/');
  }).map((id) => `${id}:期望 ${expectedTags[id].join('/')} 实际 ${(byId[id] ? byId[id].tags : []).join('/')}`);
  record('徽章内容按能力矩阵派生', tagProblems.length === 0, tagProblems.join('; ') || '14/14');

  const titleProblems = cards.filter((card) => !/支持中英文/.test(card.title) || !/自动分页/.test(card.title)
    || !/章节顺序/.test(card.title) || !/证件照/.test(card.title)).map((card) => card.id);
  record('title 列全通用能力（中英文 / 自动分页 / 章节顺序 / 证件照）', titleProblems.length === 0,
    titleProblems.join(',') || '14/14');

  const note = await evaluate(`(function () {
    var modal = document.getElementById('create-modal');
    return modal ? modal.textContent : '';
  })()`);
  record('弹窗说明写明通用能力', /所有模板均支持照片、中英文与自动分页/.test(note), note.trim().slice(0, 60));

  // 切英文后徽章与说明同步（走界面上的语言按钮，和应用内切换路径一致）
  await evaluate(`document.querySelector('.lang-switch [data-lang="en"]').click(); true`);
  await sleep(600);
  const enState = await evaluate(`(function () {
    function tags(id) {
      var card = document.querySelector('#create-template-grid .create-card[data-template="' + id + '"]');
      return card ? Array.prototype.slice.call(card.querySelectorAll('.create-card-tag')).map(function (el) { return el.textContent.trim(); }) : [];
    }
    return {
      t14: tags('14'),
      t11: tags('11'),
      t3: tags('3'),
      title14: (function () {
        var card = document.querySelector('#create-template-grid .create-card[data-template="14"] .create-card-tags');
        return card ? card.getAttribute('title') : '';
      })(),
      note: document.getElementById('create-modal').textContent
    };
  })()`);
  const enOk = enState.t14.join('/') === 'Single column/Project gallery'
    && enState.t11.join('/') === 'Single column/Numbered refs'
    && enState.t3.join('/') === 'Sidebar'
    && /Chinese & English/.test(enState.title14)
    && /all templates support photos/.test(enState.note);
  record('英文界面徽章与 title 同步', enOk,
    `${enState.t14.join('/')} | ${enState.t11.join('/')} | ${enState.t3.join('/')}`);
  await evaluate(`document.querySelector('.lang-switch [data-lang="zh"]').click(); true`);
  await sleep(400);

  record('0 个 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} 通过`);
  if (failed) process.exitCode = 1;
} finally {
  try { socket && socket.close(); } catch {}
  try { chrome.kill(); } catch {}
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}
