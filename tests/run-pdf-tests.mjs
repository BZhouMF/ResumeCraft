// PDF 导出端到端测试（区分下载 + 合并下载）。
// 关键点：故意不传 --allow-file-access-from-files，让 canvas 污染检查生效，
// 这样才能覆盖「稿件头像使用本地文件路径导致 toDataURL 抛 SecurityError」这类回归。
// 运行：node tests/run-pdf-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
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

function downloadedPdfs() {
  try {
    return readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.pdf'));
  } catch {
    return [];
  }
}

function pageCount(file) {
  const raw = readFileSync(file).toString('latin1');
  return (raw.match(/\/Type\s*\/Page[^s]/g) || []).length;
}

async function waitForDownload(expected, timeout = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const files = downloadedPdfs();
    if (files.length >= expected) return files;
    await sleep(150);
  }
  return downloadedPdfs();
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

  // 用例 1：只选默认的一份（头像为本地路径 text.png），分别下载仍应成功
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const selectedCount = await evaluate(`document.getElementById('download-selected-count').textContent.trim()`);
  await evaluate(`document.getElementById('download-separate-btn').click(); true`);
  const separateFiles = await waitForDownload(1);
  const separateState = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  record('分别下载：默认选中 1 份', selectedCount === '1 selected', selectedCount);
  record('分别下载：无失败提示', separateState.error === false, separateState.text || '(empty)');
  record('分别下载：落地 1 个 PDF', separateFiles.length === 1, separateFiles.join(', ') || 'none');
  if (separateFiles.length) {
    const file = join(downloadDir, separateFiles[0]);
    record('分别下载：PDF 为 1 页', pageCount(file) === 1, `${pageCount(file)} 页 / ${statSync(file).size} 字节`);
  }
  record('分别下载：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  // 用例 2：选中两份单页稿件合并，应得到 2 页且不报错
  consoleErrors.length = 0;
  const before = downloadedPdfs().length;
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  await evaluate(`(() => {
    const rows = Array.from(document.querySelectorAll('.download-row'));
    const target = rows[2];
    if (target && target.getAttribute('aria-pressed') !== 'true') target.click();
    return rows.length;
  })()`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '2 selected'`, 4000);
  const mergeSelected = await evaluate(`document.getElementById('download-selected-count').textContent.trim()`);
  await evaluate(`document.getElementById('download-merge-btn').click(); true`);
  const mergedFiles = await waitForDownload(before + 1, 30000);
  const mergedName = mergedFiles.find((name) => name.indexOf('merged') !== -1) || '';
  record('合并下载：选中 2 份', mergeSelected === '2 selected', mergeSelected);
  record('合并下载：落地合并 PDF', Boolean(mergedName), mergedFiles.join(', ') || 'none');
  if (mergedName) {
    const file = join(downloadDir, mergedName);
    record('合并下载：合并 PDF 为 2 页', pageCount(file) === 2, `${pageCount(file)} 页 / ${statSync(file).size} 字节`);
  }
  record('合并下载：控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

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
