#!/usr/bin/env node
/**
 * 通用简历预览工具
 *
 * 读取 JSON 简历数据和任务配置，用正式排版引擎渲染，按模板输出整页 PNG。
 * 以后只改 JSON 数据和 tools/preview.config.json，不需要改本文件。
 *
 * 用法：
 *   node tools/render-previews.mjs                 # 跑配置里的全部任务
 *   node tools/render-previews.mjs --list          # 列出任务
 *   node tools/render-previews.mjs --job 单页示例   # 只跑一个任务
 *   node tools/render-previews.mjs --job 多页示例 --templates 3,5
 *   node tools/render-previews.mjs --data tests/examples/single-page.json --out test-img/单页
 *
 * 可选参数：
 *   --config <文件>      任务配置，默认 tools/preview.config.json
 *   --templates <ids>    只渲染指定模板，如 1,3,7；默认 all
 *   --max-pages <n|all>  覆盖任务配置里的最大页数
 *   --no-clean           不删除输出目录里同模板的旧 PNG
 *   --fail-on-warning    出现排版警告时退出码为 1
 *   --quiet              只输出汇总
 *   --chrome <路径>      指定 Chrome/Chromium 可执行文件
 *   --scale <n>          截图倍率，默认 2
 *   --help               显示帮助
 */
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const toolDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(toolDir, '..');
const previewPage = join(toolDir, 'preview-render.html');
const defaultConfig = join(toolDir, 'preview.config.json');
const defaultChrome = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const args = parseArgs(process.argv.slice(2));

if (args.help) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0].replace(/^#!/, '').trim());
  process.exit(0);
}

function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const item = argv[i];
    if (!item.startsWith('--')) { out._.push(item); continue; }
    const body = item.slice(2);
    const eq = body.indexOf('=');
    if (eq >= 0) { out[body.slice(0, eq)] = body.slice(eq + 1); continue; }
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { out[body] = next; i++; }
    else out[body] = true;
  }
  return out;
}

function resolveFromRoot(p) {
  return isAbsolute(p) ? p : resolve(projectRoot, p);
}

function loadJobs() {
  if (args.data) {
    return [{
      name: args.name || basename(args.data, extname(args.data)),
      data: args.data,
      out: args.out || 'test-img/预览',
      maxPages: args['max-pages'] || 'all'
    }];
  }
  const configPath = resolveFromRoot(args.config || defaultConfig);
  if (!existsSync(configPath)) throw new Error(`找不到任务配置：${configPath}`);
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  let jobs = Array.isArray(config.jobs) ? config.jobs.slice() : [];
  if (args.job) {
    const key = String(args.job);
    jobs = jobs.filter((job) => job.name === key || String(job.name || '').includes(key));
    if (!jobs.length) throw new Error(`配置里没有匹配 "${key}" 的任务，可用 --list 查看`);
  }
  return jobs;
}

function normalizeMaxPages(value) {
  if (value === undefined || value === null || value === 'all' || value === Infinity) return Infinity;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) throw new Error(`maxPages 不合法：${value}`);
  return Math.floor(n);
}

function prepareJobs(rawJobs) {
  const jobs = rawJobs.map((job, index) => {
    if (!job || !job.data || !job.out) throw new Error(`第 ${index + 1} 个任务缺少 data 或 out`);
    return {
      name: String(job.name || `任务${index + 1}`),
      dataPath: resolveFromRoot(job.data),
      outDir: resolveFromRoot(job.out),
      maxPages: normalizeMaxPages(job.maxPages),
      templates: job.templates ? String(job.templates).split(',').map((s) => s.trim()).filter(Boolean) : null
    };
  });
  for (const job of jobs) {
    if (!existsSync(job.dataPath)) throw new Error(`找不到简历数据：${job.dataPath}`);
    if (!statSync(job.dataPath).isFile()) throw new Error(`简历数据不是文件：${job.dataPath}`);
  }
  return jobs;
}

function loadResume(job) {
  const data = JSON.parse(readFileSync(job.dataPath, 'utf8'));
  if (typeof data.avatar === 'string' && data.avatar && !/^(https?:|data:|file:)/i.test(data.avatar)) {
    const abs = resolveFromRoot(data.avatar);
    if (existsSync(abs)) data.avatar = pathToFileURL(abs).href;
  }
  return data;
}

function getJson(url) {
  return fetch(url).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
}

async function waitForCdp(port) {
  for (let i = 0; i < 100; i++) {
    try { return await getJson(`http://127.0.0.1:${port}/json`); } catch {}
    await sleep(100);
  }
  throw new Error('Chrome 调试端口没有就绪');
}

function killChrome(proc) {
  if (!proc) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/PID', String(proc.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try { proc.kill('SIGKILL'); } catch {}
  }
}

function cleanStale(outDir, prefix, keep) {
  for (const file of readdirSync(outDir)) {
    if (file.startsWith(prefix) && file.endsWith('.png') && !keep.has(file)) {
      try { rmSync(join(outDir, file), { force: true }); } catch {}
    }
  }
}

let chrome = null;
let socket = null;
let profileDir = '';
let exitCode = 0;
const totals = { jobs: 0, pages: 0, images: 0, warnings: 0 };

try {
  if (args.list) {
    const jobs = prepareJobs(loadJobs());
    jobs.forEach((job) => console.log(`${job.name}\t${job.dataPath}\t-> ${job.outDir}\tmaxPages=${job.maxPages === Infinity ? 'all' : job.maxPages}`));
    process.exit(0);
  }

  const jobs = prepareJobs(loadJobs());
  if (!jobs.length) throw new Error('没有可执行的任务');

  const chromePath = resolveFromRoot(args.chrome || process.env.CHROME_PATH || defaultChrome);
  if (!existsSync(chromePath)) throw new Error(`找不到 Chrome，可用 --chrome 指定：${chromePath}`);

  const scale = Math.max(1, Number(args.scale || 2));
  const templateFilter = args.templates && args.templates !== 'all'
    ? String(args.templates).split(',').map((s) => s.trim()).filter(Boolean)
    : null;

  profileDir = mkdtempSync(join(tmpdir(), 'resume-preview-'));
  const port = 10000 + Math.floor(Math.random() * 50000);
  chrome = spawn(chromePath, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
    `--remote-debugging-port=${port}`, `--user-data-dir=${profileDir}`, 'about:blank'
  ], { stdio: 'ignore' });

  const targets = await waitForCdp(port);
  const pageTarget = targets.find((t) => t.type === 'page');
  if (!pageTarget) throw new Error('没有找到可用的浏览器页面');

  socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    socket.addEventListener('open', res, { once: true });
    socket.addEventListener('error', rej, { once: true });
  });

  let seq = 0;
  const pending = new Map();
  socket.addEventListener('message', (event) => {
    const msg = JSON.parse(event.data);
    if (!msg.id) return;
    const cb = pending.get(msg.id);
    if (!cb) return;
    pending.delete(msg.id);
    msg.error ? cb.reject(new Error(msg.error.message || JSON.stringify(msg.error))) : cb.resolve(msg.result);
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { resolve: res, reject: rej });
    socket.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || '页面脚本执行失败');
    return result.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1250, deviceScaleFactor: scale, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(previewPage).href });
  for (let i = 0; i < 100; i++) {
    await sleep(100);
    if (await evaluate('Boolean(window.__ready && window.ResumeLayout)')) break;
    if (i === 99) throw new Error('预览页面没有就绪');
  }

  const registry = await evaluate('window.__templates()');
  let templates = registry.map((t) => [String(t.id), t.name]);
  if (templateFilter) {
    templates = templates.filter(([id]) => templateFilter.includes(id));
    if (!templates.length) throw new Error(`--templates 没有匹配到模板：${templateFilter.join(',')}`);
  }

  for (const job of jobs) {
    const data = loadResume(job);
    mkdirSync(job.outDir, { recursive: true });
    const wanted = job.templates ? templates.filter(([id]) => job.templates.includes(id)) : templates;
    if (!wanted.length) throw new Error(`任务「${job.name}」的 templates 没有匹配到模板`);

    if (!args.quiet) console.log(`\n[${job.name}] ${job.dataPath} -> ${job.outDir}`);
    totals.jobs++;

    for (const [templateId, templateName] of wanted) {
      const render = await evaluate(`window.__render(${JSON.stringify(data)}, ${JSON.stringify(templateId)})`);
      const pages = Number(render.pages) || 0;
      const warnings = Array.isArray(render.warnings) ? render.warnings : [];
      const capture = Math.min(pages, job.maxPages);
      const prefix = `${templateId}-${templateName}`;
      const expected = new Set();

      for (let p = 0; p < capture; p++) {
        const rect = await evaluate(`window.__showPage(${p})`);
        if (!rect || !rect.width || !rect.height) throw new Error(`模板 ${templateId} 第 ${p + 1} 页尺寸异常`);
        const shot = await send('Page.captureScreenshot', {
          format: 'png', fromSurface: true,
          clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 }
        });
        const suffix = pages > 1 ? `-第${p + 1}页` : '';
        const file = `${prefix}${suffix}.png`;
        expected.add(file);
        writeFileSync(join(job.outDir, file), Buffer.from(shot.data, 'base64'));
        totals.images++;
        if (!args.quiet) console.log(`  保存 ${join(job.outDir, file)}`);
      }

      totals.pages += pages;
      totals.warnings += warnings.length;
      if (!args.quiet) {
        const tail = warnings.length
          ? `，警告 ${warnings.length}：${warnings.slice(0, 3).map((w) => (typeof w === 'string' ? w : (w.message || JSON.stringify(w)))).join('；')}`
          : '，0 警告';
        console.log(`  模板 ${templateId} ${templateName}：共 ${pages} 页${tail}`);
      }

      if (!args['no-clean']) cleanStale(job.outDir, prefix, expected);
    }
  }

  if (args['fail-on-warning'] && totals.warnings > 0) exitCode = 1;
  console.log(`\n完成：${totals.jobs} 个任务，${totals.pages} 页，${totals.images} 张图，${totals.warnings} 个排版警告`);
  if (totals.warnings > 0) console.log('提示：警告不为 0 时请检查输出图的越界或截断情况。');
} catch (error) {
  console.error(`错误：${error.message}`);
  exitCode = 1;
} finally {
  try { socket?.close(); } catch {}
  killChrome(chrome);
  await sleep(150);
  if (profileDir) { try { rmSync(profileDir, { recursive: true, force: true }); } catch {} }
}
process.exit(exitCode);
