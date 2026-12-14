// PDF 打包下载端到端测试：一次下载得到一个 ZIP，内含「分开版本」与「合并版本」两个文件夹。
// 约定（当前实现）：
//   分开版本/<稿件>-第N页.pdf  —— 每页一个 PDF
//   合并版本/<稿件>.pdf        —— 每份稿件只合并自己的页面，不跨稿件
// 关键点：故意不传 --allow-file-access-from-files，让 canvas 污染检查生效，
// 这样才能覆盖「稿件头像使用本地文件路径导致 toDataURL 抛 SecurityError」这类回归。
// 运行：node tests/run-pdf-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
// 用例 1：头像仍是本地路径（text.png），覆盖 canvas 污染与「跳过本地图片」的兜底
const pathAvatarFixture = join(projectRoot, 'tests', 'fixtures', 'pdf-path-avatar.json');
// 用例 2：头像为内嵌 data URL（应完整显示），1 份单页 + 1 份双页，用于校验 ZIP 结构
const bundleFixture = join(projectRoot, 'tests', 'fixtures', 'pdf-bundle.json');
// 用例 3：作品集模板 14 带 4 张项目配图，验证新画廊不会阻断打包/分页
const portfolioFixture = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const portfolioCount = JSON.parse(readFileSync(portfolioFixture, 'utf8')).manuscripts.length;
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-downloads-')));
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

for (const fixture of [pathAvatarFixture, bundleFixture, portfolioFixture]) {
  if (!existsSync(fixture)) {
    console.error(`找不到测试夹具：${fixture}`);
    process.exit(1);
  }
}
if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  `--window-size=1500,1200`,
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
const results = [];
const consoleErrors = [];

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
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) process.exitCode = 1;
}

function downloadedZips() {
  try {
    return readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.zip')).sort();
  } catch {
    return [];
  }
}

// 只读 ZIP 中央目录，取出文件名与数据（本应用写的是 store 模式，无压缩）
function readZipEntries(file) {
  const buffer = readFileSync(file);
  let endOffset = -1;
  for (let index = buffer.length - 22; index >= 0; index -= 1) {
    if (buffer.readUInt32LE(index) === 0x06054b50) { endOffset = index; break; }
  }
  if (endOffset < 0) throw new Error('ZIP 缺少中央目录结尾记录');
  const entryCount = buffer.readUInt16LE(endOffset + 10);
  let position = buffer.readUInt32LE(endOffset + 16);
  const entries = [];
  for (let index = 0; index < entryCount; index += 1) {
    if (buffer.readUInt32LE(position) !== 0x02014b50) throw new Error('ZIP 中央目录记录损坏');
    const size = buffer.readUInt32LE(position + 24);
    const nameLength = buffer.readUInt16LE(position + 28);
    const extraLength = buffer.readUInt16LE(position + 30);
    const commentLength = buffer.readUInt16LE(position + 32);
    const localOffset = buffer.readUInt32LE(position + 42);
    const name = buffer.subarray(position + 46, position + 46 + nameLength).toString('utf8');
    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    entries.push({ name, data: buffer.subarray(dataStart, dataStart + size) });
    position += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function pageCountOf(data) {
  return (data.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
}

// 判定 PDF 里是否含有位图（头像 data URL 会以图像 XObject 形式写入）
function hasImageOf(data) {
  return /\/Subtype\s*\/Image/.test(data.toString('latin1'));
}

// 取出每页图片的放置矩阵 [宽, 高, x, y]（单位 pt，A4 为 595.28 × 841.89）
function imagePlacements(data) {
  const text = data.toString('latin1');
  const matrices = [];
  const regex = /([0-9.]+)\s+0\s+0\s+([0-9.]+)\s+([0-9.]+)\s+([0-9.]+)\s+cm/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    matrices.push(match.slice(1, 5).map(Number));
  }
  return matrices;
}

async function waitForDownload(expected, timeout = 40000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const files = downloadedZips();
    if (files.length >= expected) return files;
    await sleep(150);
  }
  return downloadedZips();
}

async function openAppWithFixture(fixturePath) {
  // 每个用例都从空工作区开始，避免上一轮导入的稿件残留
  try { await evaluate(`localStorage.clear(); true`); } catch {}
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1200);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`localStorage.setItem('resumecraft.lang','en'); true`);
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
  await sleep(800);
}

async function runBundle() {
  const before = downloadedZips().length;
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const files = await waitForDownload(before + 1);
  const state = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  const zipFile = files.length > before ? join(downloadDir, files[files.length - 1]) : '';
  return { state, entries: zipFile ? readZipEntries(zipFile) : [] };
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
    if (reply.exceptionDetails) {
      const detail = reply.exceptionDetails.exception?.description || reply.exceptionDetails.text;
      throw new Error(detail);
    }
    return reply.result.value;
  };

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 400));
    }
    if (message.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(String(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text).slice(0, 400));
    }
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });

  // ---------- 用例 1：本地路径头像（canvas 污染兜底）----------
  await openAppWithFixture(pathAvatarFixture);
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const singleCount = await evaluate(`document.getElementById('download-selected-count').textContent.trim()`);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const firstZip = await waitForDownload(1, 30000);
  const firstState = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  record('本地路径头像：默认选中 1 份', singleCount === '1 selected', singleCount);
  record('本地路径头像：导出不失败（污染被兜底）', firstState.error === false, firstState.text || '(empty)');
  record('本地路径头像：落地 1 个 ZIP', firstZip.length === 1 && firstZip[0].endsWith('.zip'), firstZip.join(', ') || 'none');
  const firstEntries = firstZip.length ? readZipEntries(join(downloadDir, firstZip[0])) : [];
  const firstSeparate = firstEntries.filter((entry) => entry.name.startsWith('Separate/'));
  const firstMerged = firstEntries.filter((entry) => entry.name.startsWith('Merged/'));
  record('本地路径头像：分开 1 页 + 合并 1 份', firstSeparate.length === 1 && firstMerged.length === 1,
    firstEntries.map((entry) => entry.name).join(' | ') || 'empty');
  record('本地路径头像：分开/合并均 1 页', firstSeparate.every((entry) => pageCountOf(entry.data) === 1)
    && firstMerged.every((entry) => pageCountOf(entry.data) === 1),
    firstEntries.map((entry) => `${entry.name} ${pageCountOf(entry.data)}`).join(', ') || 'none');
  record('本地路径头像：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  // ---------- 用例 2：data URL 头像 + 单页/双页两份稿件 ----------
  consoleErrors.length = 0;
  await openAppWithFixture(bundleFixture);
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const expectedNames = await evaluate(`document.querySelectorAll('#download-list .download-row').length`);
  await evaluate(`document.getElementById('download-select-all').click(); true`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '2 selected'`, 4000);
  const subtree = await runBundle();
  const separate = subtree.entries.filter((entry) => entry.name.startsWith('Separate/'));
  const merged = subtree.entries.filter((entry) => entry.name.startsWith('Merged/'));

  record('结构：清单含 2 份稿件', expectedNames === 2, String(expectedNames));
  record('结构：导出无失败提示', subtree.state.error === false, subtree.state.text || '(empty)');
  // 单页稿 1 页 + 双页稿 2 页 => 分开版本 3 个 PDF，每个 1 页
  record('结构：分开版本=每页一个 PDF（共 3 个）', separate.length === 3,
    separate.map((entry) => entry.name).join(' | ') || 'none');
  record('结构：分开版本每个 PDF 只有 1 页',
    separate.length === 3 && separate.every((entry) => pageCountOf(entry.data) === 1),
    separate.map((entry) => `${entry.name} ${pageCountOf(entry.data)} 页`).join(', ') || 'none');
  const pageFilesNamed = ['-page-1.pdf', '-page-2.pdf'].every((suffix) => separate.some((entry) => entry.name.endsWith(suffix)));
  record('结构：分开版本按页命名（-page-N.pdf）', pageFilesNamed,
    separate.map((entry) => entry.name).join(' | ') || 'none');
  // 合并版本 2 个：单页稿 1 页、双页稿 2 页，且不跨稿件
  record('结构：合并版本=每稿一份（共 2 个）', merged.length === 2,
    merged.map((entry) => entry.name).join(' | ') || 'none');
  const mergedCounts = merged.map((entry) => pageCountOf(entry.data)).sort((a, b) => a - b).join('/');
  record('结构：合并版本页数=1/2（不跨稿件）', merged.length === 2 && mergedCounts === '1/2', mergedCounts);
  const mergedMatchesSeparate = merged.every((entry) => {
    const base = entry.name.replace('Merged/', '').replace('.pdf', '');
    return separate.some((page) => page.name.startsWith(`Separate/${base}-page-`));
  });
  record('结构：合并文件名与分开版本稿件名一致', mergedMatchesSeparate,
    merged.map((entry) => entry.name).join(' | ') || 'none');
  record('头像：data URL 头像写入 PDF 图像对象', merged.some((entry) => hasImageOf(entry.data)),
    merged.map((entry) => `${entry.name} images=${hasImageOf(entry.data)}`).join(', ') || 'none');
  // 每页图片必须铺满整张 A4：宽 595.28pt、高 ≥841.5pt、x/y 均为 0（否则内容会在页面上偏移或被居中）
  const placements = merged.reduce((all, entry) => all.concat(imagePlacements(entry.data)), []);
  const placementsOk = placements.length > 0 && placements.every((box) => {
    const [width, height, x, y] = box;
    return Math.abs(width - 595.28) < 1 && height >= 841.5 && Math.abs(x) < 0.5 && Math.abs(y) < 0.5;
  });
  record('版式：页面图铺满整页 A4（无偏移/居中留白）', placementsOk,
    placements.map((box) => box.map((value) => value.toFixed(2)).join('×')).join(', ') || 'none');
  record('结构：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  // ---------- 用例 3：模板 14 作品集（4 张项目配图）----------
  consoleErrors.length = 0;
  await openAppWithFixture(portfolioFixture);
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const portfolioRows = await evaluate(`document.querySelectorAll('#download-list .download-row').length`);
  const portfolioSelection = await evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll('#download-list .download-row'));
    const target = rows.find((row) => (row.querySelector('.download-row-name') || { textContent: '' }).textContent.trim() === '单页 · 沈知夏 · 作品集');
    if (!target) return { found: false, count: '' };
    const current = document.querySelector('#download-list .download-row.is-selected');
    if (current && current !== target) current.click();
    if (!target.classList.contains('is-selected')) target.click();
    return { found: true, count: document.getElementById('download-selected-count').textContent.trim() };
  })()`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '1 selected'`, 4000);
  const portfolioBundle = await runBundle();
  const portfolioSeparate = portfolioBundle.entries.filter((entry) => entry.name.startsWith('Separate/'));
  const portfolioMerged = portfolioBundle.entries.filter((entry) => entry.name.startsWith('Merged/'));
  record('作品集：清单包含全部测试稿且能找到目标稿', portfolioRows === portfolioCount && portfolioSelection.found === true,
    `${portfolioRows} rows, expected ${portfolioCount}, found=${portfolioSelection.found}`);
  record('作品集：只选作品集 1 份', portfolioSelection.count === '1 selected'
    && portfolioSelection.count === await evaluate(`document.getElementById('download-selected-count').textContent.trim()`),
    portfolioSelection.count);
  record('作品集：导出不失败并落地 1 个 ZIP', portfolioBundle.state.error === false && portfolioBundle.entries.length > 0,
    portfolioBundle.state.text || '(empty)');
  record('作品集：分开 1 页 + 合并 1 份', portfolioSeparate.length === 1 && portfolioMerged.length === 1,
    portfolioBundle.entries.map((entry) => entry.name).join(' | ') || 'empty');
  record('作品集：PDF 为 1 页且含图像对象', portfolioSeparate.every((entry) => pageCountOf(entry.data) === 1)
    && portfolioMerged.every((entry) => pageCountOf(entry.data) === 1 && hasImageOf(entry.data)),
    portfolioBundle.entries.map((entry) => `${entry.name} ${pageCountOf(entry.data)}p img=${hasImageOf(entry.data)}`).join(', ') || 'none');
  record('作品集：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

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
  try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
