// G1 模板视觉回归：固定夹具渲染 14 套模板首屏 + 2 张短稿续页 + 4 张关键长页，与提交的 PNG 基线逐像素比较。
// 首次或有意改版：node tests/run-visual-tests.mjs --update
// 普通运行：node tests/run-visual-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const fixturePath = join(testsDir, 'fixtures', 'locator-workspace.json');
const baselineDir = join(testsDir, 'fixtures', 'visual-baseline');
const updateMode = process.argv.includes('--update');
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-visual-profile-')));
const port = 21000 + Math.floor(Math.random() * 30000);
const failureDir = join(tmpdir(), 'resume-visual-failures');
const PIXEL_TOLERANCE = 10;
const MAX_DIFF_RATIO = 0.0005;

const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

const cases = [];
for (let index = 1; index <= 14; index += 1) {
  const number = String(index).padStart(2, '0');
  // 模板 6 的 10 条语言样例、模板 9 的推荐人样例在完整短稿数据下为 2 页；
  // 其余 12 套短稿保持 1 页。
  const expectedPages = index === 6 || index === 9 ? 2 : 1;
  cases.push({
    key: `template-${number}-short`,
    manuscriptId: `test-short-${index}`,
    pageIndex: 0,
    expectedPages
  });
}
cases.push(
  { key: 'template-06-short-page2', manuscriptId: 'test-short-6', pageIndex: 1, expectedPages: 2 },
  { key: 'template-09-short-page2', manuscriptId: 'test-short-9', pageIndex: 1, expectedPages: 2 },
  { key: 'template-01-long-page2', manuscriptId: 'test-long-1', pageIndex: 1, expectedPages: null },
  { key: 'template-11-long-page2', manuscriptId: 'test-long-11', pageIndex: 1, expectedPages: null },
  { key: 'template-13-long-page2', manuscriptId: 'test-long-13', pageIndex: 1, expectedPages: null },
  { key: 'template-14-long-page1', manuscriptId: 'test-long-14', pageIndex: 0, expectedPages: null }
);

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
if (!existsSync(fixturePath)) {
  console.error(`找不到视觉回归夹具：${fixturePath}`);
  process.exit(1);
}
if (updateMode) mkdirSync(baselineDir, { recursive: true });

const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const manuscriptMap = new Map((fixture.manuscripts || []).map((item) => [item.id, item]));
for (const item of cases) {
  if (!manuscriptMap.has(item.manuscriptId)) {
    console.error(`夹具中找不到稿件：${item.manuscriptId}`);
    process.exit(1);
  }
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--allow-file-access-from-files',
  '--hide-scrollbars',
  '--force-color-profile=srgb',
  '--disable-lcd-text',
  '--force-device-scale-factor=1',
  '--window-size=1600,1300',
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

async function waitUntil(expression, timeout = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const value = await evaluate(expression, false);
    if (value) return value;
    await sleep(60);
  }
  throw new Error(`等待超时：${expression}`);
}

function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}

function manuscriptPayload(item) {
  const manuscript = manuscriptMap.get(item.manuscriptId);
  if (!manuscript) throw new Error(`缺少稿件：${item.manuscriptId}`);
  return {
    templateId: manuscript.templateId,
    pageIndex: item.pageIndex,
    data: JSON.parse(JSON.stringify(manuscript.data || {}))
  };
}

async function renderCase(item, screenshot = true, strict = true) {
  const beforeErrors = consoleErrors.length;
  const payload = manuscriptPayload(item);
  const rendered = await evaluate(
    `window.__visualRender(${JSON.stringify(payload)})`,
    true
  );
  if (!rendered || !rendered.width || !rendered.height) throw new Error('页面没有可截图尺寸');
  if (strict && item.expectedPages != null && rendered.pages !== item.expectedPages) {
    const snippets = (rendered.pageSnippets || []).map((text, index) => `第 ${index + 1} 页：${text}`).join(' | ');
    throw new Error(`页数应为 ${item.expectedPages}，实际 ${rendered.pages}` + (snippets ? `；${snippets}` : ''));
  }
  if (!screenshot) return { rendered, beforeErrors };

  const rect = await evaluate(`(function () {
    var page = document.querySelector('#visual-stage .resume-page');
    if (!page) return null;
    var bounds = page.getBoundingClientRect();
    return {
      x: bounds.x + window.scrollX,
      y: bounds.y + window.scrollY,
      width: bounds.width,
      height: bounds.height
    };
  })()`, false);
  if (!rect) throw new Error('找不到 .resume-page');

  const capture = await send('Page.captureScreenshot', {
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: {
      x: Math.round(rect.x),
      y: Math.round(rect.y),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
      scale: 1
    }
  });
  return {
    rendered,
    beforeErrors,
    rect,
    buffer: Buffer.from(capture.data, 'base64')
  };
}

async function compare(currentBuffer, baselineBuffer) {
  const currentUrl = 'data:image/png;base64,' + currentBuffer.toString('base64');
  const baselineUrl = 'data:image/png;base64,' + baselineBuffer.toString('base64');
  return evaluate(
    `window.__visualCompare(${JSON.stringify(currentUrl)}, ${JSON.stringify(baselineUrl)}, ${PIXEL_TOLERANCE})`,
    true
  );
}

function writeFailureArtifacts(key, currentBuffer, baselineBuffer, diffUrl) {
  mkdirSync(failureDir, { recursive: true });
  const currentPath = join(failureDir, `${key}-current.png`);
  const baselinePath = join(failureDir, `${key}-baseline.png`);
  writeFileSync(currentPath, currentBuffer);
  writeFileSync(baselinePath, baselineBuffer);
  let diffPath = '';
  if (diffUrl) {
    diffPath = join(failureDir, `${key}-diff.png`);
    writeFileSync(diffPath, Buffer.from(diffUrl.split(',')[1] || '', 'base64'));
  }
  return { currentPath, baselinePath, diffPath };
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
    if (reply.exceptionDetails) {
      throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    }
    return reply.result.value;
  };
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 300));
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails || {};
      consoleErrors.push(details.exception?.description || details.text || '未捕获异常');
    }
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1600,
    height: 1300,
    deviceScaleFactor: 1,
    mobile: false
  });
  await send('Emulation.setDefaultBackgroundColorOverride', {
    color: { r: 255, g: 255, b: 255, a: 1 }
  });
  await send('Page.navigate', {
    url: pathToFileURL(join(testsDir, 'visual-tests.html')).href
  });
  await waitUntil(
    `window.__visualReady === true && Boolean(window.templateRegistry) && window.templateRegistry.length === 14`,
    20000
  );
  await sleep(300);

  // 先渲染一轮，让 Tailwind 生成所有模板用到的类，避免首张截图漏样式。
  for (const item of cases) {
    await renderCase(item, false, false);
    await sleep(40);
  }

  for (const item of cases) {
    try {
      const output = await renderCase(item, true);
      const baselinePath = join(baselineDir, `${item.key}.png`);
      if (updateMode) {
        writeFileSync(baselinePath, output.buffer);
        record(
          item.key,
          true,
          `更新基线 · ${output.rect.width}×${output.rect.height} · ${output.rendered.pages} 页 · ${output.rendered.warnings} 警告`
        );
        continue;
      }
      if (!existsSync(baselinePath)) {
        record(item.key, false, `缺少基线 ${baselinePath}；先运行 --update`);
        continue;
      }
      const baselineBuffer = readFileSync(baselinePath);
      const comparison = await compare(output.buffer, baselineBuffer);
      const caseErrors = consoleErrors.slice(output.beforeErrors);
      if (comparison.dimensionMismatch) {
        record(
          item.key,
          false,
          `尺寸变化：当前 ${comparison.currentWidth}×${comparison.currentHeight}，基线 ${comparison.baselineWidth}×${comparison.baselineHeight}`
        );
        continue;
      }
      const ok = comparison.ratio <= MAX_DIFF_RATIO && caseErrors.length === 0;
      if (!ok) {
        const artifacts = writeFailureArtifacts(item.key, output.buffer, baselineBuffer, comparison.diffUrl);
        record(
          item.key,
          false,
          `差异 ${(comparison.ratio * 100).toFixed(3)}%（${comparison.changed} px，最大 Δ${comparison.maxDelta}）` +
            (comparison.bbox ? `，区域 ${comparison.bbox.x},${comparison.bbox.y}-${comparison.bbox.right},${comparison.bbox.bottom}` : '') +
            (caseErrors.length ? `，JS 异常：${caseErrors[0]}` : '') +
            `；对照图：${artifacts.currentPath}`
        );
        continue;
      }
      record(
        item.key,
        true,
        `${comparison.width}×${comparison.height} · 差异 ${(comparison.ratio * 100).toFixed(3)}% · ${output.rendered.pages} 页`
      );
    } catch (error) {
      record(item.key, false, error.message || String(error));
    }
  }
} catch (error) {
  console.error(error);
  results.push({ name: '测试执行异常', ok: false });
} finally {
  try { socket && socket.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
}

const passed = results.filter((item) => item.ok).length;
console.log(`\n${passed}/${results.length} visual baselines`);
if (passed !== results.length) {
  console.log(`失败对照图目录：${failureDir}`);
  process.exitCode = 1;
}
