// D3 端到端回归：项目配图与项目链接
// 运行：node tests/run-project-tests.mjs
// 覆盖：样稿回填、表单缩略图/链接行、真实文件上传压缩、预览画廊与链接、
//       自动保存与导出 JSON、切模板后数据保留、删除与中英切换。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-project-tests-')));
const uploadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-project-upload-')));
const uploadPath = join(uploadDir, 'project-upload.png');
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

// 1×1 透明 PNG，足够触发 FileReader → Image → canvas → JPEG 的真实链路
writeFileSync(uploadPath, Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
));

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

async function waitUntil(expression, timeout = 10000) {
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
}

async function openTemplate(id, expectedName) {
  await evaluate(`document.getElementById('editor-template-chip').click(); true`);
  await waitUntil(`!document.getElementById('template-modal').classList.contains('hidden')`, 5000);
  await waitUntil(`Boolean(document.querySelector('#template-switch-grid .create-card[data-template="${id}"]'))`, 10000);
  await evaluate(`document.querySelector('#template-switch-grid .create-card[data-template="${id}"]').click(); true`);
  await waitUntil(`document.getElementById('template-switch-apply').disabled === false`, 3000);
  await evaluate(`document.getElementById('template-switch-apply').click(); true`);
  await waitUntil(`document.getElementById('template-modal').classList.contains('hidden')`, 4000);
  await waitUntil(`document.getElementById('editor-template-name').textContent.trim() === ${JSON.stringify(expectedName)}`, 8000);
  await sleep(900);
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
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.exception?.description || reply.exceptionDetails.text);
    return reply.result.value;
  };
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
      consoleErrors.push(message.params.args.map((arg) => arg.value || arg.description || '').join(' ').slice(0, 300));
    }
    if (!message.id) return;
    const entry = pending.get(message.id);
    if (!entry) return;
    pending.delete(message.id);
    message.error ? entry.rej(new Error(message.error.message)) : entry.res(message.result);
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await sleep(1000);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  await evaluate(`document.getElementById('welcome-import-btn').click(); true`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [fixturePath] });
  await sleep(800);
  await evaluate(`document.getElementById('import-confirm-btn').click(); true`, false);
  await waitUntil(`Boolean(!document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(1800);

  const activeName = '单页 · 沈知夏 · 作品集';
  await evaluate(`(() => {
    const item = Array.from(document.querySelectorAll('.manuscript-item')).find((el) =>
      (el.querySelector('.manuscript-name') || { textContent: '' }).textContent.trim() === ${JSON.stringify(activeName)});
    if (!item) return false;
    item.click();
    return true;
  })()`);
  await waitUntil(`document.getElementById('editor-manuscript-name').textContent.trim() === ${JSON.stringify(activeName)}`, 6000);
  await sleep(1000);
  // 本次会话默认关闭自动保存，先打开，才能验证配图写入本机快照
  await evaluate(`(() => {
    const toggle = document.getElementById('autosave-toggle');
    toggle.checked = true;
    toggle.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`);
  await waitUntil(`localStorage.getItem('resumecraft.autosave') === '1'`, 4000);
  await sleep(500);

  const initial = await evaluate(`(() => {
    const projects = Array.from(document.querySelectorAll('#project-container .project-item'));
    return {
      projects: projects.length,
      images: document.querySelectorAll('#project-container .project-image-thumb').length,
      links: document.querySelectorAll('#project-container .project-link-row').length,
      gallery: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="gallery"] img').length,
      linkBlocks: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length,
      pages: Number(document.getElementById('page-total').textContent || 0)
    };
  })()`);
  record('作品集样稿回填 2 个项目 / 4 张配图 / 3 条链接',
    initial.projects === 2 && initial.images === 4 && initial.links === 3,
    JSON.stringify(initial));
  record('预览显示项目画廊与链接胶囊',
    initial.gallery === 4 && initial.linkBlocks === 3,
    `gallery=${initial.gallery} links=${initial.linkBlocks} pages=${initial.pages}`);

  // 真实文件上传：选中第一个项目的隐藏 file input，派发 change 后走压缩链路
  const fileDoc = await send('DOM.getDocument');
  const fileNode = await send('DOM.querySelector', {
    nodeId: fileDoc.root.nodeId,
    selector: '#project-container .project-item .project-images-input'
  });
  await send('DOM.setFileInputFiles', { nodeId: fileNode.nodeId, files: [uploadPath] });
  await evaluate(`(() => {
    const input = document.querySelector('#project-container .project-item .project-images-input');
    input.dispatchEvent(new Event('change', { bubbles: true }));
    return input.files ? input.files.length : 0;
  })()`);
  await waitUntil(`document.querySelectorAll('#project-container .project-image-thumb').length === 5`, 8000);
  await waitUntil(`(() => {
    const snapshot = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    const draft = (snapshot.manuscripts || []).find((item) =>
      item.templateId === '14' && (item.data || {}).fullname === '沈知夏');
    return Boolean(draft && draft.data.projects[0] && draft.data.projects[0].images.length === 3);
  })()`, 8000);
  const uploaded = await evaluate(`(() => {
    const first = document.querySelector('#project-container .project-item');
    const thumbs = first.querySelectorAll('.project-image-thumb img');
    const src = (thumbs[thumbs.length - 1] || { src: '' }).src;
    const snapshot = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
    const draft = (snapshot.manuscripts || []).find((item) =>
      item.templateId === '14' && (item.data || {}).fullname === '沈知夏');
    return {
      thumbs: document.querySelectorAll('#project-container .project-image-thumb').length,
      srcPrefix: src.slice(0, 22),
      savedImages: draft && draft.data.projects[0] ? draft.data.projects[0].images.length : 0,
      savedLinks: draft && draft.data.projects[0] ? draft.data.projects[0].links.length : 0
    };
  })()`);
  record('上传配图后表单出现第 5 张缩略图', uploaded.thumbs === 5, JSON.stringify(uploaded));
  record('上传图已转成内嵌 JPEG 并写入自动保存',
    /^data:image\/jpeg/.test(uploaded.srcPrefix) && uploaded.savedImages === 3,
    `src=${uploaded.srcPrefix} savedImages=${uploaded.savedImages}`);

  // 新增链接
  await evaluate(`document.querySelector('#project-container .project-item .project-add-link').click(); true`);
  await evaluate(`(() => {
    const row = document.querySelector('#project-container .project-item .project-links .project-link-row:last-child');
    row.querySelector('.project-link-label').value = '作品合集';
    row.querySelector('.project-link-url').value = 'https://example.com/portfolio';
    row.querySelector('.project-link-label').dispatchEvent(new Event('input', { bubbles: true }));
    row.querySelector('.project-link-url').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`);
  await sleep(800);
  const addedLink = await evaluate(`(() => {
    const text = (document.querySelector('#preview-canvas') || { textContent: '' }).textContent;
    return {
      rows: document.querySelectorAll('#project-container .project-link-row').length,
      previewHasLabel: text.includes('作品合集'),
      previewLinks: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="link"]').length
    };
  })()`);
  record('添加链接后表单多一行且预览出现链接名称',
    addedLink.rows === 4 && addedLink.previewHasLabel && addedLink.previewLinks >= 4,
    JSON.stringify(addedLink));

  // 中英切换：新增的静态标签与动态链接占位都要跟界面语言
  await evaluate(`window.ResumeI18n.setLang('en'); true`);
  await sleep(700);
  const enLabels = await evaluate(`(() => {
    const item = document.querySelector('#project-container .project-item');
    return { text: item.textContent, placeholder: item.querySelector('.project-link-label').placeholder };
  })()`);
  record('项目配图/链接标签随界面切英文',
    enLabels.text.includes('Project images') && enLabels.text.includes('Add images') &&
    enLabels.text.includes('Project links') && enLabels.text.includes('Add link') &&
    /Link label/.test(enLabels.placeholder),
    enLabels.text.replace(/\s+/g, ' ').slice(0, 100));
  await evaluate(`window.ResumeI18n.setLang('zh'); true`);
  await sleep(700);

  // 切到不显示画廊的模板 1，再切回作品集：配图数据不能丢
  await openTemplate('1', '专业侧栏模板');
  const noGallery = await evaluate(`document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="gallery"]').length`);
  record('切到普通模板后不渲染项目画廊（数据仍在表单）',
    noGallery === 0 && await evaluate(`document.querySelectorAll('#project-container .project-image-thumb').length`) === 5,
    `gallery=${noGallery}`);
  await openTemplate('14', '作品集');
  const restored = await evaluate(`({
    thumbs: document.querySelectorAll('#project-container .project-image-thumb').length,
    links: document.querySelectorAll('#project-container .project-link-row').length,
    gallery: document.querySelectorAll('#preview-canvas .resume-block[data-resume-type="gallery"] img').length
  })`);
  record('切回作品集后配图与链接恢复渲染',
    restored.thumbs === 5 && restored.links === 4 && restored.gallery >= 4,
    JSON.stringify(restored));

  // 删除新增配图与新增链接
  await evaluate(`document.querySelector('#project-container .project-item .remove-project-image').click(); true`);
  await waitUntil(`document.querySelectorAll('#project-container .project-image-thumb').length === 4`, 5000);
  await evaluate(`(() => {
    const rows = document.querySelectorAll('#project-container .project-item:first-child .project-links .project-link-row');
    const last = rows[rows.length - 1];
    last.querySelector('.remove-project-link').click();
    return true;
  })()`);
  await sleep(800);
  const removed = await evaluate(`({
    thumbs: document.querySelectorAll('#project-container .project-image-thumb').length,
    links: document.querySelectorAll('#project-container .project-link-row').length
  })`);
  record('移除配图与链接后回到初始数量', removed.thumbs === 4 && removed.links === 3, JSON.stringify(removed));

  // 导出 JSON：确认 images/links 结构随稿件导出
  await evaluate(`(function () {
    if (!window.__projectBlobHook) {
      window.__projectBlobHook = true;
      const original = URL.createObjectURL.bind(URL);
      window.__capturedProjectDraft = null;
      URL.createObjectURL = function (blob) {
        blob.text().then(function (text) { window.__capturedProjectDraft = text; });
        return original(blob);
      };
    }
    window.__capturedProjectDraft = null;
    document.getElementById('save-draft-btn').click();
    return true;
  })()`, false);
  await waitUntil(`Boolean(window.__capturedProjectDraft)`, 8000);
  const exported = JSON.parse(await evaluate(`window.__capturedProjectDraft`, false));
  const portfolioEntry = (exported.manuscripts || []).find((item) => item.name === activeName);
  const project = portfolioEntry && portfolioEntry.data.projects[0];
  record('导出 JSON 保留配图与链接结构',
    Boolean(project) && project.images.length === 2 && project.links.length === 2 &&
    project.images[0].src.indexOf('data:image/svg+xml') === 0 && project.links[0].url.indexOf('https://') === 0,
    project ? `images=${project.images.length} links=${project.links.length}` : 'missing');

  record('旧格式字符串可被规范化', await evaluate(`(() => {
    const data = window.ResumeLayout.normalizeResumeData({
      fullname: '格式测试',
      projects: [{ name: 'P', images: ['data:image/png;base64,AA'], links: ['https://example.com'] }]
    });
    return data.projects[0].images[0].src.indexOf('data:image/png') === 0 &&
      data.projects[0].links[0].url === 'https://example.com';
  })()`));

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} project tests`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error('FAILED:', error.message);
  console.log(consoleErrors.join('\n'));
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  try { rmSync(uploadDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
