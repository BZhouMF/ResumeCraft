// 生成「下载文字层」验收样例：导出 pdf-bundle 测试稿，把可搜索 PDF 与
// 从 PDF 里提取出的文字层存到 test-img/下载文字层/，供人工核对。
// 运行：node tests/make-pdf-text-sample.mjs
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixture = join(projectRoot, 'tests', 'fixtures', 'pdf-bundle.json');
const outDir = join(projectRoot, 'test-img', '下载文字层');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-sample-')));
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-sample-profile-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!existsSync(fixture) || !existsSync(chromePath)) {
  console.error('缺少夹具或 Chrome');
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });

const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  '--window-size=1500,1200', `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`, 'about:blank'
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

function textLayerOf(data) {
  const text = data.toString('latin1');
  const strings = [];
  const regex = /<([0-9A-Fa-f]*)>\s*Tj/g;
  let match;
  while ((match = regex.exec(text)) !== null) {
    const hex = match[1];
    if (!hex.length) continue;
    let out = '';
    for (let index = 0; index + 3 < hex.length + 1 && index < hex.length; index += 4) {
      out += String.fromCharCode(parseInt(hex.slice(index, index + 4), 16));
    }
    strings.push(out);
  }
  return strings;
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
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Page.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir });

  try { await evaluate('localStorage.clear(); true'); } catch {}
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1200);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);
  await evaluate(`document.getElementById('welcome-import-btn').click(); true`);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixture] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(800);

  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  await evaluate(`document.getElementById('download-select-all').click(); true`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '已选 2 份' || document.getElementById('download-selected-count').textContent.trim() === '2 selected'`, 4000);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);

  let files = [];
  for (let attempt = 0; attempt < 400 && files.length === 0; attempt += 1) {
    await sleep(150);
    files = readdirSync(downloadDir).filter((name) => name.toLowerCase().endsWith('.zip'));
  }
  if (!files.length) throw new Error('没有下载到 ZIP');
  const entries = readZipEntries(join(downloadDir, files[files.length - 1]));

  const lin = entries.find((entry) => entry.name.includes('林晚秋') && entry.name.includes('第1页'));
  const chen = entries.find((entry) => entry.name.includes('陈叙') && entry.name.includes('合并版本'));
  if (!lin || !chen) throw new Error(`ZIP 里缺少目标 PDF（共 ${entries.length} 项：${entries.map((entry) => entry.name).join(' | ')}）`);

  const linOut = join(outDir, '01-可搜索PDF-林晚秋单页.pdf');
  const chenOut = join(outDir, '02-可搜索PDF-陈叙两页合并.pdf');
  copyFileSync(join(downloadDir, files[0]), join(tmpdir(), 'unused'));
  writeFileSync(linOut, lin.data);
  writeFileSync(chenOut, chen.data);

  const linText = textLayerOf(lin.data).join('\n');
  const chenText = textLayerOf(chen.data).join('\n');
  const report = [
    'PDF 透明文字层提取结果（这是从 PDF 里提取出来的原生文字，可以搜索、复制、被 ATS 解析）',
    '',
    `# 01-可搜索PDF-林晚秋单页.pdf（${lin.name}）`,
    linText.slice(0, 1200),
    '',
    `# 02-可搜索PDF-陈叙两页合并.pdf（${chen.name}，${(/\/Type\s*\/Page[^s]/g).exec(chen.data.toString('latin1')) ? (chen.data.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length : 0} 页）`,
    chenText.slice(0, 2400),
    ''
  ].join('\n');
  writeFileSync(join(outDir, '03-文字层提取结果.txt'), report, 'utf8');

  // 用 Chrome 自带的 PDF 查看器（PDFium）打开样例并截图，验证文件可正常打开
  await send('Page.navigate', { url: pathToFileURL(linOut).href });
  await sleep(3000);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, '04-Chrome打开PDF-林晚秋单页.png'), Buffer.from(shot.data, 'base64'));

  console.log('已生成：');
  console.log(' ' + linOut);
  console.log(' ' + chenOut);
  console.log(' ' + join(outDir, '03-文字层提取结果.txt'));
  console.log(' ' + join(outDir, '04-Chrome打开PDF-林晚秋单页.png'));
} catch (error) {
  console.error('FAILED:', error.message);
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
