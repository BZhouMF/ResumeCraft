// PDF 页面图与预览排版的纵向一致性回归。
// 目的：盯住用户两次反馈的「下载后文字整体偏下 / 像靠下居中」。
//
// 判定口径（踩坑点都写在这里，别再走一遍）：
// 1. 不能拿 DOM 块盒的 top 去比 PDF 里的墨迹。块盒带 padding / border，实测同一页
//    「块盒顶 vs 墨迹顶」能差 2.3–4.3 个百分点；而末块方向相反（块盒底更低）。
//    因此 DOM 侧必须用 Range 取真实文本行的 getClientRects()，PDF 侧用像素行。
// 2. 不能拿整页行数的分位数比。DOM 一行会被 PDF 拆成多条墨迹带（82 行 vs 42 带），
//    P10/P50/P90 对不上号，会造出 0.15 的假偏移。改为逐块锚点：只比每页「第一个
//    有文本的块的首行」和「最后一个有文本的块的末行」，两边按同一坐标找最近墨迹带。
// 3. 头像、页眉色带、章节标题条这类「高墨迹带」不是正文行。锚点法只取锚点所在
//    x 区间，天然避开侧栏头像；但仍过滤高度 >0.03 的带，防止把整块色带当成行。
// 4. 彩色页眉（模板 9 红头、模板 1 深蓝侧栏）上的白字不是「暗像素」，不能只用
//    暗阈值统计；按「与该行主色不同的像素占比」判定前景，浅色字也能计到。深蓝
//    侧栏整列是背景，不是前景，故不会被算成连续墨迹。
// 5. 图右侧会留约 40px 白边（主栏外的背景），不能拿图宽当页面宽度做横向判定；
//    这一项只比纵向。
// 6. 截图前必须等 document.fonts.ready + 两帧 rAF，否则行高未稳定，比例会漂。
// 7. 页面基准是 800×1123，导出图是 2400×3369（截图 3 倍）；两边都按各自高度归一化后再比。
// 8. PDF 里 DCTDecode 的流要以 stream 后的换行为界，不能把流头算进 JPEG。
// 9. 阈值给 0.0055（约 1.6mm）：光栅墨迹与文本行盒本身有 1–3px 误差，卡到 0.000x
//    会天天假失败；上一次被修掉的页底 2.2mm 留白（0.0074）仍会被这条抓住。
//
// 覆盖：从 28 份测试稿里挑 5 份（侧栏单/多页、杂志衬线多页、朱砂双页、极简单页），
// 一次打包导出 9 页，逐页比对页数、矩阵与首末锚点。
// 运行：node tests/run-pdf-alignment-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixture = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-align-dl-')));
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-pdf-align-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const TOLERANCE = 0.0055;

// 5 份稿覆盖：侧栏版（模板 1）单/多页、单栏杂志衬线多页、单栏朱砂双页（D13 推荐人样例自然分页）、单栏极简单页
const CASES = [
  { name: '单页 · 周明远 · 专业侧栏模板', templateId: '1', pages: 1 },
  { name: '多页 · 周明远 · 专业侧栏模板', templateId: '1', pages: 2 },
  { name: '多页 · 周明远 · 杂志衬线', templateId: '6', pages: 3 },
  { name: '单页 · 周明远 · 朱砂稳重', templateId: '9', pages: 2 },
  { name: '单页 · 周明远 · 极简黑白灰', templateId: '2', pages: 1 },
];

for (const path of [fixture, chromePath]) {
  if (!existsSync(path)) {
    console.error(`缺少必需文件：${path}`);
    process.exit(1);
  }
}
const fixtureJson = JSON.parse(readFileSync(fixture, 'utf8'));
for (const item of CASES) {
  const source = fixtureJson.manuscripts.find((entry) => entry.name === item.name);
  if (!source) {
    console.error(`夹具里找不到稿件：${item.name}`);
    process.exit(1);
  }
  item.data = source.data;
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--window-size=1500,1200',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`,
  'about:blank',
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
    if (await evaluate(expression)) return true;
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

// 取出每页图片放置矩阵 [宽, 高, x, y]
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

// 从单页 PDF 里抽内嵌 JPEG（跳过 stream 后的 CRLF）
function extractJpeg(data) {
  const text = data.toString('latin1');
  const marker = text.indexOf('DCTDecode');
  if (marker === -1) throw new Error('PDF 中没有 DCTDecode 图');
  const streamAt = text.indexOf('stream', marker);
  let start = streamAt + 'stream'.length;
  if (text[start] === '\r') start += 1;
  if (text[start] === '\n') start += 1;
  const end = text.indexOf('endstream', start);
  if (end === -1) throw new Error('PDF 图像流没有 endstream');
  return data.subarray(start, end);
}

// 在浏览器里渲染同一份稿件，量每页首块首行与末块末行的真实文本行矩形
async function measureDomPages(data, templateId) {
  return evaluate(`(async () => {
    const host = document.getElementById('pdf-host');
    host.innerHTML = '';
    const rendered = await window.ResumeLayout.renderResume({
      data: ${JSON.stringify(data)},
      templateId: ${JSON.stringify(templateId)},
      lang: 'en'
    });
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const out = [];
    for (const page of rendered.pages) {
      host.innerHTML = '';
      host.appendChild(page);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const pr = page.getBoundingClientRect();
      const textRects = (block) => {
        const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            return node.nodeValue && node.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
          }
        });
        const rects = [];
        let node;
        while ((node = walker.nextNode())) {
          const range = document.createRange();
          range.selectNodeContents(node);
          for (const rect of range.getClientRects()) {
            if (!rect.width || !rect.height) continue;
            if (rect.top < pr.top || rect.bottom > pr.bottom) continue;
            rects.push({
              top: (rect.top - pr.top) / pr.height,
              bottom: (rect.bottom - pr.top) / pr.height,
              left: (rect.left - pr.left) / pr.width,
              right: (rect.right - pr.left) / pr.width
            });
          }
        }
        return rects;
      };
      const blocks = Array.from(page.querySelectorAll('[data-resume-block]'));
      let first = null;
      let last = null;
      for (const block of blocks) {
        const rects = textRects(block);
        if (!rects.length) continue;
        rects.sort((a, b) => a.top - b.top);
        if (!first) first = rects[0];
        last = rects[rects.length - 1];
      }
      out.push({
        pageH: +pr.height.toFixed(2),
        first,
        last
      });
    }
    host.innerHTML = '';
    return out;
  })()`);
}

// 在浏览器里解码一页 JPEG，在各自 x 区间内找与 DOM 锚点最近的墨迹带
async function measurePdfPage(jpeg, anchors) {
  const dataUrl = 'data:image/jpeg;base64,' + jpeg.toString('base64');
  return evaluate(`(async () => {
    const anchors = ${JSON.stringify(anchors)};
    const image = new Image();
    image.src = ${JSON.stringify(dataUrl)};
    await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const pixels = context.getImageData(0, 0, image.width, image.height).data;

    // 在给定 x 区间内，逐行扫描横向颜色梯度，得到墨迹带。
    // 为什么不用「与行主色不同的占比」：模板 9 的红头是渐变，颜色分散，整段都会被
    // 算成前景并合并成一条 >0.03 的高带，最后被过滤掉，首行永远测不到。文字边缘是
    // 陡变，渐变背景是平滑的，用梯度更稳。
    const bandsInRange = (leftRatio, rightRatio) => {
      // 左右各收 6%，避开块边缘的边框/底色
      const x0 = Math.max(0, Math.floor((leftRatio + 0.06 * (rightRatio - leftRatio)) * image.width));
      const x1 = Math.min(image.width - 1, Math.ceil((rightRatio - 0.06 * (rightRatio - leftRatio)) * image.width));
      const ink = [];
      for (let y = 0; y < image.height; y += 1) {
        let edges = 0;
        let sampled = 0;
        let prev = null;
        for (let x = x0; x <= x1; x += 2) {
          const offset = (y * image.width + x) * 4;
          const pixel = [pixels[offset], pixels[offset + 1], pixels[offset + 2]];
          if (prev) {
            const diff = Math.abs(pixel[0] - prev[0]) + Math.abs(pixel[1] - prev[1]) + Math.abs(pixel[2] - prev[2]);
            if (diff > 60) edges += 1;
          }
          prev = pixel;
          sampled += 1;
        }
        ink.push(sampled ? edges / sampled : 0);
      }
      const bands = [];
      let start = -1;
      for (let y = 0; y <= ink.length; y += 1) {
        const on = y < ink.length && ink[y] > 0.012;
        if (on && start === -1) start = y;
        if (!on && start !== -1) { bands.push([start, y - 1]); start = -1; }
      }
      return bands
        .map(([top, bottom]) => [top / image.height, (bottom + 1) / image.height])
        .filter(([top, bottom]) => bottom - top <= 0.03)
        .sort((a, b) => a[0] - b[0]);
    };

    const nearest = (bands, ratio, side) => {
      let best = null;
      for (const band of bands) {
        const value = side === 'top' ? band[0] : band[1];
        const distance = Math.abs(value - ratio);
        if (distance > 0.02) continue;
        if (!best || distance < best.distance) best = { band, distance };
      }
      return best;
    };

    const firstBands = bandsInRange(anchors.first.left, anchors.first.right);
    const lastBands = bandsInRange(anchors.last.left, anchors.last.right);
    const firstHit = nearest(firstBands, anchors.first.top, 'top');
    const lastHit = nearest(lastBands, anchors.last.bottom, 'bottom');
    return {
      w: image.width, h: image.height,
      firstBands: firstBands.length, lastBands: lastBands.length,
      first: firstHit ? { band: firstHit.band.map((value) => +value.toFixed(4)), delta: +(firstHit.band[0] - anchors.first.top).toFixed(4) } : null,
      last: lastHit ? { band: lastHit.band.map((value) => +value.toFixed(4)), delta: +(lastHit.band[1] - anchors.last.bottom).toFixed(4) } : null
    };
  })()`);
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
      throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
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

  // 从空工作区导入 28 份测试稿，切英文界面（导出 ZIP 目录为 Separate / Merged）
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
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixture] });
  await sleep(700);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1200);

  // 只勾选 5 份目标稿：按行文本精确匹配，不依赖列表顺序
  await evaluate(`document.getElementById('download-pdf-btn').click(); true`);
  await sleep(350);
  const selection = await evaluate(`(() => {
    const targets = ${JSON.stringify(CASES.map((item) => item.name))};
    const rows = Array.from(document.querySelectorAll('#download-list .download-row'));
    let matched = 0;
    rows.forEach((row) => {
      const text = row.textContent.replace(/\\s+/g, ' ');
      const want = targets.some((name) => text.includes(name));
      const on = row.classList.contains('is-selected');
      if (want !== on) row.click();
      if (want) matched += 1;
    });
    return { matched, total: rows.length, selected: document.querySelectorAll('#download-list .download-row.is-selected').length };
  })()`);
  record('清单：5 份目标稿全部命中', selection.matched === 5,
    `matched=${selection.matched} total=${selection.total} selected=${selection.selected}`);
  await waitUntil(`document.getElementById('download-selected-count').textContent.trim().startsWith('5')`, 4000);

  const before = downloadedZips().length;
  await evaluate(`document.getElementById('download-zip-btn').click(); true`);
  const files = await waitForDownload(before + 1, 90000);
  const state = await evaluate(`({
    error: document.getElementById('download-progress').classList.contains('is-error'),
    text: document.getElementById('download-progress').textContent.trim()
  })`);
  record('导出：无失败提示', state.error === false, state.text || '(empty)');
  record('导出：落地 1 个 ZIP', files.length > before, files.join(', ') || 'none');

  const entries = files.length > before ? readZipEntries(join(downloadDir, files[files.length - 1])) : [];
  const separate = entries.filter((entry) => entry.name.startsWith('Separate/') && entry.name.endsWith('.pdf'));
  const merged = entries.filter((entry) => entry.name.startsWith('Merged/') && entry.name.endsWith('.pdf'));
  record('结构：分开版本 9 页（5 份稿的页拆分）', separate.length === 9,
    separate.map((entry) => entry.name).join(' | ') || 'none');
  record('结构：合并版本 5 份', merged.length === 5,
    merged.map((entry) => entry.name).join(' | ') || 'none');

  for (const item of CASES) {
    const domPages = await measureDomPages(item.data, item.templateId);
    record(`页数：${item.name} 排版 ${item.pages} 页`, domPages.length === item.pages,
      `实际 ${domPages.length} 页，页面高 ${domPages.map((page) => page.pageH).join('/')}`);

    for (let index = 0; index < domPages.length; index += 1) {
      const pageNo = index + 1;
      const entry = separate.find((candidate) => candidate.name.includes(`${item.name}-page-${pageNo}.pdf`));
      if (!entry) { record(`${item.name} 第 ${pageNo} 页：有对应 PDF`, false, 'ZIP 中缺少该页'); continue; }
      const placements = imagePlacements(entry.data);
      const filled = placements.length === 1 && placements.every(([width, height, x, y]) => Math.abs(width - 595.28) < 1
        && height >= 841.5 && Math.abs(x) < 0.5 && Math.abs(y) < 0.5);
      record(`${item.name} 第 ${pageNo} 页：页面图铺满 A4`, filled,
        placements.map((box) => box.map((value) => value.toFixed(2)).join('×')).join(', ') || 'none');

      const domPage = domPages[index];
      const jpeg = extractJpeg(entry.data);
      const pdfPage = await measurePdfPage(jpeg, { first: domPage.first, last: domPage.last });
      const firstDelta = pdfPage.first ? pdfPage.first.delta : null;
      const lastDelta = pdfPage.last ? pdfPage.last.delta : null;
      const aligned = firstDelta !== null && lastDelta !== null
        && Math.abs(firstDelta) <= TOLERANCE && Math.abs(lastDelta) <= TOLERANCE;
      record(`${item.name} 第 ${pageNo} 页：首末正文行与预览一致（≤${TOLERANCE}）`, aligned,
        `首 DOM ${domPage.first.top}→PDF ${pdfPage.first ? pdfPage.first.band[0] : 'null'} (Δ${firstDelta})；末 DOM ${domPage.last.bottom}→PDF ${pdfPage.last ? pdfPage.last.band[1] : 'null'} (Δ${lastDelta})；带数 ${pdfPage.firstBands}/${pdfPage.lastBands}`);
    }

    const mergedEntry = merged.find((candidate) => candidate.name === `Merged/${item.name}.pdf`);
    record(`合并：${item.name} 页数 ${item.pages}`, mergedEntry ? pageCountOf(mergedEntry.data) === item.pages : false,
      mergedEntry ? `${pageCountOf(mergedEntry.data)} 页` : '缺少合并件');
  }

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
