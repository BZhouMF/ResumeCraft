// 生成「PDF 截图分辨率 2 倍 → 3 倍」的前后对比素材（专业侧栏模板）
// 运行：node tests/make-pdf-scale-sample.mjs
// 产物（test-img/下载对比/）：
//   01-浏览器预览.png     整页浏览器原生截图，作视觉参考
//   02-文字粗细对比.png   同一段正文的三段对比（浏览器 / 2 倍 / 3 倍）
//   旧版2倍-专业侧栏.pdf   修复前的 PDF
//   新版3倍-专业侧栏.pdf   修复后的 PDF
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixture = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outDir = join(projectRoot, 'test-img', '下载对比');
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-scale-sample-')));
const port = 25000 + Math.floor(Math.random() * 10000);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

mkdirSync(outDir, { recursive: true });
const fixtureJson = JSON.parse(readFileSync(fixture, 'utf8'));
const source = fixtureJson.manuscripts.find((entry) => entry.name === '单页 · 周明远 · 专业侧栏模板');
if (!source) {
  console.error('夹具里找不到「单页 · 周明远 · 专业侧栏模板」');
  process.exit(1);
}

const chrome = spawn(chromePath, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--window-size=1500,1200',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, 'about:blank',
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

let socket, send, evaluate;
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

  const url = pathToFileURL(join(projectRoot, 'jianli.html')).href;
  await send('Page.navigate', { url });
  await sleep(2500);
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (await evaluate(`typeof window.ResumeLayout !== 'undefined' && typeof window.html2canvas !== 'undefined'`)) break;
    await sleep(200);
  }

  // 渲染到 pdf-host，遮住欢迎屏与外壳，拿到页面在视口中的位置
  const box = await evaluate(`(async () => {
    var welcome = document.getElementById('welcome-screen');
    if (welcome) welcome.style.display = 'none';
    var shell = document.getElementById('app-shell');
    if (shell) shell.style.display = 'none';
    const host = document.getElementById('pdf-host');
    host.innerHTML = '';
    const rendered = await window.ResumeLayout.renderResume({
      data: ${JSON.stringify(source.data)},
      templateId: ${JSON.stringify(source.templateId)},
      lang: 'zh'
    });
    await document.fonts.ready;
    host.appendChild(rendered.pages[0]);
    host.style.zIndex = '1';
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const rect = host.getBoundingClientRect();
    const blocks = Array.from(host.querySelectorAll('[data-resume-block]'));
    const target = blocks.find(function (el) {
      return (el.innerText || '').replace(/\\s+/g, '').indexOf('参与商家后台中台改版') === 0;
    });
    const pageRect = host.querySelector('.resume-page').getBoundingClientRect();
    const blockRect = target ? target.getBoundingClientRect() : pageRect;
    const pad = 5;
    return {
      x: rect.left, y: rect.top, width: rect.width, height: rect.height,
      crop: {
        x: Math.max(0, Math.round(blockRect.left - pageRect.left - pad)),
        y: Math.max(0, Math.round(blockRect.top - pageRect.top - pad)),
        w: Math.min(800, Math.round(blockRect.width + pad * 2)),
        h: Math.min(1123, Math.round(blockRect.height + pad * 2))
      }
    };
  })()`);

  // 01 整页浏览器原生截图（参考）
  const domShot = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: box.x, y: box.y, width: box.width, height: box.height, scale: 1 },
    captureBeyondViewport: true
  });
  writeFileSync(join(outDir, '01-浏览器预览.png'), Buffer.from(domShot.data, 'base64'));

  // 02 同一段文字的浏览器原生裁剪（比对基准）
  const refShot = await send('Page.captureScreenshot', {
    format: 'png',
    clip: {
      x: box.x + box.crop.x,
      y: box.y + box.crop.y,
      width: box.crop.w,
      height: box.crop.h,
      scale: 2
    },
    captureBeyondViewport: true
  });
  const refDataUrl = 'data:image/png;base64,' + refShot.data;

  // 2 倍（旧口径）与 3 倍（现口径）：记耗时、体积，并各生成一份 PDF
  for (const scale of [2, 3]) {
    const result = await evaluate(`(async () => {
      const page = document.querySelector('#pdf-host .resume-page');
      const started = performance.now();
      const canvas = await window.html2canvas(page, {
        scale: ${scale}, useCORS: true, logging: false, backgroundColor: '#FFFFFF', width: 800, height: 1123
      });
      const elapsed = Math.round(performance.now() - started);
      const jpeg = window.ResumePdfWriter.jpegFromDataUrl(canvas.toDataURL('image/jpeg', 1.0));
      const bytes = window.ResumePdfWriter.build([{ image: jpeg, width: canvas.width, height: canvas.height, lines: [] }]);
      const cropDataUrl = (function () {
        const crop = ${JSON.stringify(box.crop)};
        const out = document.createElement('canvas');
        out.width = crop.w * 2;
        out.height = crop.h * 2;
        const ctx = out.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.drawImage(canvas, crop.x * ${scale}, crop.y * ${scale}, crop.w * ${scale}, crop.h * ${scale},
          0, 0, out.width, out.height);
        return out.toDataURL('image/png');
      })();
      let binary = '';
      for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
      return {
        width: canvas.width,
        height: canvas.height,
        ms: elapsed,
        jpegBytes: jpeg.length,
        cropDataUrl: cropDataUrl,
        pdfBase64: btoa(binary)
      };
    })()`);
    const label = scale === 2 ? '旧版2倍' : '新版3倍';
    writeFileSync(join(outDir, `${label}-专业侧栏.pdf`), Buffer.from(result.pdfBase64, 'base64'));
    if (scale === 2) globalThis.crop2 = result.cropDataUrl;
    else globalThis.crop3 = result.cropDataUrl;
    console.log(`${label}：${result.width}×${result.height}，截图 ${result.ms}ms，`
      + `JPEG ${(result.jpegBytes / 1048576).toFixed(2)}MB，PDF ${(Buffer.from(result.pdfBase64, 'base64').length / 1048576).toFixed(2)}MB`);
  }

  // 03 三段对比图：浏览器 / 2 倍 / 3 倍，在浏览器里合成，尺寸与裁切完全一致
  const compareDataUrl = await evaluate(`(async () => {
    const crop = ${JSON.stringify(box.crop)};
    const zoom = 2;
    const w = crop.w * zoom;
    const h = crop.h * zoom;
    function load(src) {
      return new Promise(function (res, rej) {
        const img = new Image();
        img.onload = function () { res(img); };
        img.onerror = rej;
        img.src = src;
      });
    }
    const ref = await load(${JSON.stringify(refDataUrl)});
    const old2 = await load(${JSON.stringify(globalThis.crop2)});
    const new3 = await load(${JSON.stringify(globalThis.crop3)});
    const gap = 30;
    const total = document.createElement('canvas');
    total.width = w + 10;
    total.height = (h + gap) * 3 + 8;
    const ctx = total.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, total.width, total.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.font = '16px "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillStyle = '#111111';
    const labels = ['① 浏览器预览（基准）', '② 修复前 · 截图 2 倍', '③ 修复后 · 截图 3 倍'];
    const images = [ref, old2, new3];
    for (let i = 0; i < 3; i += 1) {
      const top = i * (h + gap);
      ctx.fillText(labels[i], 5, top + 20);
      ctx.drawImage(images[i], 5, top + gap, w, h);
    }
    return total.toDataURL('image/png');
  })()`);
  writeFileSync(join(outDir, '02-文字粗细对比.png'),
    Buffer.from(compareDataUrl.split(',')[1], 'base64'));
  console.log('对比裁剪区域:', JSON.stringify(box.crop));
} finally {
  try { socket?.close(); } catch {}
  try { spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); } catch {}
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
}