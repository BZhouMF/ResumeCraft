// PDF 打包下载端到端测试：一次下载得到一个 ZIP，内含「分开版本」与「合并版本」两个文件夹。
// 关键点：故意不传 --allow-file-access-from-files，让 canvas 污染检查生效，
// 这样才能覆盖「稿件头像使用本地文件路径导致 toDataURL 抛 SecurityError」这类回归。
// 运行：node tests/run-pdf-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-20份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const downloadDir = mkdtempSync(join(tmpdir(), 'resume-pdf-downloads-'));
const profileDir = mkdtempSync(join(tmpdir(), 'resume-pdf-tests-'));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

function expect(condition, message) {
  if (!condition) throw new Error(message);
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
    return readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.zip'));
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

async function waitForDownload(expected, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const files = downloadedZips();
    if (files.length >= expected) return files;
    await sleep(150);
  }
  return downloadedZips();
}

async function openAppWithFixture() {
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
  await openAppWithFixture();

  // 用例 1：只选默认的一份（头像为本地路径 text.png），打包下载仍应成功
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const selectedCount = await evaluate(`document.getElementById('download-selected-count').textContent.trim()`);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const zipFiles = await waitForDownload(1, 30000);
  const zipState = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  record('打包下载：默认选中 1 份', selectedCount === '1 selected', selectedCount);
  record('打包下载：无失败提示', zipState.error === false, zipState.text || '(empty)');
  record('打包下载：落地 1 个 ZIP', zipFiles.length === 1 && zipFiles[0].endsWith('.zip'), zipFiles.join(', ') || 'none');

  const singleZip = zipFiles.length ? readZipEntries(join(downloadDir, zipFiles[0])) : [];
  const singleSeparate = singleZip.filter((entry) => entry.name.indexOf('Separate/') === 0);
  const singleMerged = singleZip.filter((entry) => entry.name.indexOf('Merged/') === 0);
  record('打包下载：ZIP 含两个文件夹', singleSeparate.length === 1 && singleMerged.length === 1,
    singleZip.map((entry) => entry.name).join(' | ') || 'empty');
  record('打包下载：分开版本 1 份 1 页', singleSeparate.length === 1 && pageCountOf(singleSeparate[0].data) === 1,
    singleSeparate.map((entry) => `${entry.name} ${pageCountOf(entry.data)} 页`).join(', ') || 'none');
  record('打包下载：合并版本 1 份 1 页', singleMerged.length === 1 && pageCountOf(singleMerged[0].data) === 1,
    singleMerged.map((entry) => `${entry.name} ${pageCountOf(entry.data)} 页`).join(', ') || 'none');
  record('打包下载：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  // 用例 2：选中两份，ZIP 里分开版本 2 份、合并版本 1 份 2 页
  consoleErrors.length = 0;
  const before = downloadedZips().length;
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  await evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll('.download-row'));
    const target = rows[2];
    if (target && target.getAttribute('aria-pressed') !== 'true') target.click();
    return rows.length;
  })()`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '2 selected'`, 4000);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const bundleFiles = await waitForDownload(before + 1, 40000);
  const bundleState = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  record('合并版本：无失败提示', bundleState.error === false, bundleState.text || '(empty)');
  record('合并版本：落地第 2 个 ZIP', bundleFiles.length === before + 1, bundleFiles.join(', ') || 'none');
  const bundleZip = bundleFiles.length > before ? readZipEntries(join(downloadDir, bundleFiles[bundleFiles.length - 1])) : [];
  const bundleSeparate = bundleZip.filter((entry) => entry.name.indexOf('Separate/') === 0);
  const bundleMerged = bundleZip.filter((entry) => entry.name.indexOf('Merged/') === 0);
  record('合并版本：分开版本 2 份', bundleSeparate.length === 2, bundleSeparate.map((entry) => entry.name).join(' | ') || 'none');
  record('合并版本：合并版本 1 份 2 页', bundleMerged.length === 1 && pageCountOf(bundleMerged[0].data) === 2,
    bundleMerged.map((entry) => `${entry.name} ${pageCountOf(entry.data)} 页`).join(', ') || 'none');
  record('合并版本：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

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

