// PDF 透明文字层回归：下载的 PDF 除了整页底图外，还有一层不描画的
// 原生文字（渲染模式 3），保证可搜索、可复制、ATS 可提取，视觉不变。
// 校验：每页都有文字层、UCS-2 解码正确（中英文）、关键内容按页分布、
// 图像铺满 A4 的几何回归不变、无 JS 异常。
// 运行：node tests/run-pdf-text-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixture = join(projectRoot, 'tests', 'fixtures', 'pdf-bundle.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-text-')));
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-text-profile-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

if (!existsSync(fixture)) {
  console.error(`找不到测试夹具：${fixture}`);
  process.exit(1);
}
if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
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

async function waitForDownload(expected, timeout = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const files = downloadedZips();
    if (files.length >= expected) return files;
    await sleep(150);
  }
  return downloadedZips();
}

// 只读 ZIP 中央目录（应用写 store 模式，无压缩）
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

function hasImageOf(data) {
  return /\/Subtype\s*\/Image/.test(data.toString('latin1'));
}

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

function hasInvisibleTextMode(data) {
  return /3\s+Tr/.test(data.toString('latin1'));
}

// 提取内容流里的 <hex> Tj 文字（UCS-2BE 解码）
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

async function openAppWithFixture() {
  try { await evaluate('localStorage.clear(); true'); } catch {}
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
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixture] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(800);
}

// 校验 xref 每个 in-use 条目都指向 "N 0 obj" 对象头（PDF 结构合法性的底线）
function xrefOffsetsOk(data) {
  const text = data.toString('latin1');
  const xrefAt = text.indexOf('xref');
  if (xrefAt < 0) return { ok: false, detail: 'no xref' };
  const entries = text.slice(xrefAt).match(/^\d{10} \d{5} n/gm) || [];
  let bad = 0;
  for (let index = 0; index < entries.length; index += 1) {
    const position = parseInt(entries[index].slice(0, 10), 10);
    const objectNumber = index + 1;
    if (text.indexOf(objectNumber + ' 0 obj', position) !== position) bad += 1;
  }
  return { ok: bad === 0 && entries.length > 0, detail: `entries=${entries.length} bad=${bad}` };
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
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(300);
  const rowCount = await evaluate(`document.querySelectorAll('#download-list .download-row').length`);
  await evaluate(`document.getElementById('download-select-all').click(); true`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim() === '2 selected'`, 4000);

  const before = downloadedZips().length;
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const files = await waitForDownload(before + 1, 90000);
  const state = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);

  record('清单：含 2 份稿件且全选', rowCount === 2, `rows=${rowCount}`);
  record('导出：无失败提示并落地 1 个 ZIP', state.error === false && files.length > before,
    state.text || '(empty)');

  const entries = files.length > before ? readZipEntries(join(downloadDir, files[files.length - 1])) : [];
  const separate = entries.filter((entry) => entry.name.startsWith('Separate/'));
  const merged = entries.filter((entry) => entry.name.startsWith('Merged/'));

  record('结构：分开 3 页 + 合并 2 份（页数 1/2）',
    separate.length === 3 && merged.length === 2
    && merged.map((entry) => pageCountOf(entry.data)).sort((a, b) => a - b).join('/') === '1/2',
    entries.map((entry) => `${entry.name} ${pageCountOf(entry.data)}p`).join(' | ') || 'empty');

  // 每页都要有透明文字层（至少 1 个 Tj，且渲染模式为 3 Tr）
  const layerPages = separate.every((entry) => textLayerOf(entry.data).length > 0 && hasInvisibleTextMode(entry.data));
  record('文字层：每个单页 PDF 都有透明文字且渲染模式为 3', layerPages,
    separate.map((entry) => `${entry.name.split('/').pop()} Tj=${textLayerOf(entry.data).length} mode3=${hasInvisibleTextMode(entry.data)}`).join(', ') || 'none');
  const mergedLayers = merged.every((entry) => textLayerOf(entry.data).length > 0 && hasInvisibleTextMode(entry.data));
  record('文字层：合并 PDF 也有透明文字层', mergedLayers,
    merged.map((entry) => `${entry.name.split('/').pop()} Tj=${textLayerOf(entry.data).length}`).join(', ') || 'none');

  // 单页稿：姓名 / 公司 / 技能都能从文字层解出来（UCS-2 中文解码正确）
  const lin = separate.find((entry) => entry.name.includes('林晚秋') || entry.name.includes('lin-wanqiu'));
  const linText = lin ? textLayerOf(lin.data).join('\n') : '';
  record('解码：林晚秋单页含姓名、公司与技能', Boolean(lin)
    && linText.includes('林晚秋') && linText.includes('成都云杉科技') && linText.includes('Python'),
    lin ? linText.slice(0, 120).replace(/\n/g, ' / ') : '缺少该页');

  // 双页稿：第 1 页有姓名与首家公司，第 2 页是续页且带文字层
  const chenPages = separate.filter((entry) => entry.name.includes('陈叙') || entry.name.includes('chen-xu'));
  const chenFirst = chenPages.find((entry) => entry.name.includes('page-1'));
  const chenFirstText = chenFirst ? textLayerOf(chenFirst.data).join('\n') : '';
  record('按页分布：陈叙第 1 页含姓名与首家公司', Boolean(chenFirst)
    && chenFirstText.includes('陈叙') && chenFirstText.includes('杭州白泽网络科技'),
    chenFirst ? chenFirstText.slice(0, 120).replace(/\n/g, ' / ') : '缺少第 1 页');

  // 合并件覆盖全文：专利名与技能关键词都在
  const chenMerged = merged.find((entry) => entry.name.includes('陈叙') || entry.name.includes('chen-xu'));
  const chenAll = chenMerged ? textLayerOf(chenMerged.data).join('\n') : '';
  record('全文：陈叙合并件含专利与技能关键词', Boolean(chenMerged)
    && chenAll.includes('白泽结算对账系统 V2.0') && chenAll.includes('RocketMQ') && chenAll.includes('Kubernetes'),
    chenMerged ? `chars=${chenAll.length}` : '缺少合并件');

  // 无乱码：解码结果不能出现替换字符，且必须能解出汉字
  const allTexts = entries.filter((entry) => entry.name.endsWith('.pdf')).map((entry) => textLayerOf(entry.data).join('\n')).join('\n');
  record('解码：全部文字无 U+FFFD 且含中文', allTexts.includes('\uFFFD') === false && /[\u4e00-\u9fa5]/.test(allTexts),
    `chars=${allTexts.length}`);

  // 几何回归：底图依旧铺满 A4
  const placements = merged.reduce((all, entry) => all.concat(imagePlacements(entry.data)), []);
  const placementsOk = placements.length > 0 && placements.every((box) => {
    const [width, height, x, y] = box;
    return Math.abs(width - 595.28) < 1 && height >= 841.5 && Math.abs(x) < 0.5 && Math.abs(y) < 0.5;
  });
  record('版式：文字层不影响底图铺满 A4', placementsOk && merged.every((entry) => hasImageOf(entry.data)),
    `img=${merged.map((entry) => `${entry.name.split('/').pop()}=${hasImageOf(entry.data)}`).join(', ')}; ` +
    (placements.map((box) => box.map((value) => value.toFixed(2)).join('×')).join(', ') || 'none'));

  const allXref = entries.filter((entry) => entry.name.endsWith('.pdf')).map((entry) => xrefOffsetsOk(entry.data));
  record('结构：xref 偏移与对象头对齐且无坏条目', allXref.every((item) => item.ok),
    allXref.map((item) => item.detail).join(', '));

  record('控制台无异常', consoleErrors.length === 0, consoleErrors.join(' | '));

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
