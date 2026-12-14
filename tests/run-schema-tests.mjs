// G6 简历数据 schema 版本回归：旧稿迁移、导出/快照写入版本、更高版本提示。
// 运行：node tests/run-schema-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-schema-')));
const fixtureDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-schema-fixtures-')));
const port = 20000 + Math.floor(Math.random() * 40000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}

function baseData(fullname) {
  return {
    fullname: fullname,
    jobIntention: '前端开发工程师',
    phone: '13800138000',
    email: 'schema@example.com',
    education: [{
      school: '测试大学',
      major: '计算机科学与技术',
      degree: '本科',
      start: '2020-09',
      end: '2024-06'
    }],
    skills: 'Vue, TypeScript',
    skillDetails: [{ name: 'Vue', category: '前端', level: 'expert' }],
    certificates: 'CET-6',
    certificateDetails: [{ name: 'CET-6', issuer: '教育部考试中心', number: '123456', year: '2023' }],
    referees: [{
      name: fullname === '未来稿' ? '未来推荐人' : '周敏',
      title: '技术总监',
      organization: '测试公司',
      relationship: '前直属上级',
      phone: '13800001234',
      email: 'zhoumin@example.com',
      note: '工作日联系'
    }],
    display: { sections: { referees: true } },
    pagePlan: { mode: 'auto', fitScale: null }
  };
}

function workspacePayload(fullname, schemaVersion) {
  const payload = {
    format: 'resumecraft-workspace',
    version: 2,
    savedAt: '2026-12-13T10:00:00.000Z',
    activeId: 'schema-1',
    manuscripts: [{
      id: 'schema-1',
      name: fullname + '测试稿',
      templateId: '1',
      createdAt: '2026-12-13T09:00:00.000Z',
      updatedAt: '2026-12-13T10:00:00.000Z',
      pinned: false,
      entryMode: false,
      jdText: '',
      jdKeywords: null,
      data: baseData(fullname)
    }]
  };
  if (schemaVersion !== undefined) payload.schemaVersion = schemaVersion;
  return payload;
}

const legacyPath = join(fixtureDir, 'legacy-workspace.json');
const futurePath = join(fixtureDir, 'future-workspace.json');
writeFileSync(legacyPath, JSON.stringify(workspacePayload('版本测试')), 'utf8');
writeFileSync(futurePath, JSON.stringify(workspacePayload('未来稿', 99)), 'utf8');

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

async function waitUntil(expression, timeout = 15000) {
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

async function importWorkspace(filePath) {
  await evaluate(`(function () {
    var trigger = document.getElementById('app-shell').classList.contains('hidden')
      ? document.getElementById('welcome-import-btn')
      : document.getElementById('import-draft-btn');
    trigger.click();
    return true;
  })()`, false);
  await sleep(250);
  const doc = await send('DOM.getDocument');
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: '#draft-file-input' });
  await send('DOM.setFileInputFiles', { nodeId: node.nodeId, files: [filePath] });
  await sleep(800);
  await evaluate(`(function () {
    var overwrite = document.querySelector('input[name="import-mode"][value="overwrite"]');
    if (overwrite) overwrite.click();
    document.getElementById('import-confirm-btn').click();
    return true;
  })()`, false);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);
}

async function enableAutosave() {
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(180);
  await evaluate(`(function () {
    var toggle = document.getElementById('autosave-toggle');
    if (toggle && !toggle.checked) toggle.click();
    return true;
  })()`, false);
  await sleep(1200);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(300);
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
  await sleep(900);
  await waitUntil(`Boolean(document.getElementById('welcome-import-btn') && document.body.dataset.appReady === '1')`, 20000);

  const migration = await evaluate(`(function () {
    var layout = window.ResumeLayout;
    return {
      version: layout.SCHEMA_VERSION,
      legacy: layout.migrateResumeData({ fullname: '旧稿' }, undefined),
      current: layout.migrateResumeData({ fullname: '新稿' }, 1),
      future: layout.migrateResumeData({ fullname: '未来稿' }, 99)
    };
  })()`, false);
  record('当前简历数据版本为 1',
    migration.version === 1,
    'SCHEMA_VERSION=' + migration.version);
  record('没有版本号的旧稿按 0 迁移到当前版本',
    migration.legacy.fromVersion === 0 && migration.legacy.toVersion === 1 &&
      migration.legacy.future === false && migration.legacy.data.fullname === '旧稿',
    JSON.stringify(migration.legacy));
  record('当前版本数据不会重复迁移',
    migration.current.fromVersion === 1 && migration.current.toVersion === 1 &&
      migration.current.migrated === false && migration.current.data.fullname === '新稿',
    JSON.stringify(migration.current));
  record('更高版本数据被标记为 future 且不抛错',
    migration.future.future === true && migration.future.data.fullname === '未来稿',
    JSON.stringify(migration.future));

  await importWorkspace(legacyPath);
  const imported = await evaluate(`(function () {
    return {
      fullname: document.getElementById('fullname').value,
      referee: document.querySelector('.referee-name') ? document.querySelector('.referee-name').value : '',
      skill: document.querySelector('.skill-category') ? document.querySelector('.skill-category').value : '',
      certificate: document.querySelector('.cert-issuer') ? document.querySelector('.cert-issuer').value : '',
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, '')
    };
  })()`, false);
  record('旧版工作区导入后保留推荐人、技能与证书详情',
    imported.fullname === '版本测试' && imported.referee === '周敏' &&
      imported.skill === '前端' && imported.certificate === '教育部考试中心' &&
      imported.preview.indexOf('周敏') !== -1,
    JSON.stringify({ fullname: imported.fullname, referee: imported.referee, skill: imported.skill, certificate: imported.certificate }));

  const exported = await evaluate(`(function () {
    return new Promise(function (resolve) {
      var original = URL.createObjectURL;
      URL.createObjectURL = function (blob) {
        if (blob && blob.type === 'application/json') blob.text().then(function (text) { resolve(text); });
        return original.call(URL, blob);
      };
      document.getElementById('save-draft-btn').click();
      setTimeout(function () { resolve(''); }, 6000);
    });
  })()`, true);
  let draft = {};
  try { draft = JSON.parse(exported || '{}'); } catch {}
  const exportedManuscript = (draft.manuscripts || []).filter((item) => item.name === '版本测试测试稿')[0];
  record('导出包写入 schemaVersion 并保留数据',
    draft.version === 2 && draft.schemaVersion === 1 && Boolean(exportedManuscript) &&
      exportedManuscript.data.fullname === '版本测试' &&
      exportedManuscript.data.referees.length === 1 &&
      exportedManuscript.data.skillDetails[0].name === 'Vue' &&
      exportedManuscript.data.certificateDetails[0].name === 'CET-6',
    JSON.stringify({ version: draft.version, schemaVersion: draft.schemaVersion }));

  const currentPath = join(fixtureDir, 'current-workspace.json');
  writeFileSync(currentPath, exported, 'utf8');
  await importWorkspace(currentPath);
  const roundtrip = await evaluate(`(function () {
    return {
      toast: document.getElementById('toast') ? document.getElementById('toast').textContent : '',
      fullname: document.getElementById('fullname').value,
      referee: document.querySelector('.referee-name') ? document.querySelector('.referee-name').value : ''
    };
  })()`, false);
  record('当前版本导出可原样回读且不误报未来版本',
    roundtrip.fullname === '版本测试' && roundtrip.referee === '周敏' &&
      roundtrip.toast.indexOf('更高版本') === -1,
    JSON.stringify(roundtrip));

  await enableAutosave();
  const snapshot = await evaluate(`(function () {
    try { return JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}'); }
    catch (error) { return {}; }
  })()`, false);
  const snapshotManuscript = (snapshot.manuscripts || [])[0] || {};
  record('自动保存快照写入 schemaVersion',
    snapshot.schemaVersion === 1 && snapshotManuscript.data && snapshotManuscript.data.fullname === '版本测试',
    JSON.stringify({ schemaVersion: snapshot.schemaVersion, name: snapshotManuscript.name }));

  await evaluate(`localStorage.setItem('resumecraft.workspace.v2', ${JSON.stringify(JSON.stringify(workspacePayload('版本测试')))}); true`, false);
  await send('Page.reload', { ignoreCache: true });
  await sleep(900);
  await waitUntil(`Boolean(document.body.dataset.appReady === '1' && !document.getElementById('app-shell').classList.contains('hidden'))`, 20000);
  await sleep(900);
  const restored = await evaluate(`(function () {
    return {
      fullname: document.getElementById('fullname').value,
      referee: document.querySelector('.referee-name') ? document.querySelector('.referee-name').value : '',
      preview: document.getElementById('preview-canvas').textContent.replace(/\\s+/g, '')
    };
  })()`, false);
  record('没有 schemaVersion 的旧自动保存仍能恢复',
    restored.fullname === '版本测试' && restored.referee === '周敏' && restored.preview.indexOf('周敏') !== -1,
    JSON.stringify({ fullname: restored.fullname, referee: restored.referee }));

  await importWorkspace(futurePath);
  const futureState = await evaluate(`(function () {
    return {
      toast: document.getElementById('toast') ? document.getElementById('toast').textContent : '',
      fullname: document.getElementById('fullname').value,
      referee: document.querySelector('.referee-name') ? document.querySelector('.referee-name').value : ''
    };
  })()`, false);
  record('更高版本工作区可加载已知字段并提示版本',
    futureState.fullname === '未来稿' && futureState.referee === '未来推荐人' &&
      futureState.toast.indexOf('更高版本') !== -1,
    JSON.stringify(futureState));

  record('运行期间无 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));
} catch (error) {
  console.error(error);
  results.push({ name: '测试执行异常', ok: false });
} finally {
  try { socket && socket.close(); } catch {}
  try { chrome.kill('SIGKILL'); } catch {}
}

const passed = results.filter((item) => item.ok).length;
console.log(`\n${passed}/${results.length} passed`);
if (passed !== results.length) process.exitCode = 1;
