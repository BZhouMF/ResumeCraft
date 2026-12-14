// D6 端到端回归：科研基金 / 学术会议（research[]）
// 运行：node tests/run-research-tests.mjs
// 覆盖：14 套模板渲染、空板块、表单增删、预览同步、投递显示、双向定位、导出 JSON、英文标签。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-research-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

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

async function waitUntil(expression, timeout = 12000) {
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

  await evaluate(`window.__qRenderCount = 0;
  (function () {
    var original = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function () {
      window.__qRenderCount += 1;
      return original.apply(this, arguments);
    };
  })();
  window.__qWait = function () {
    return new Promise(function (res) {
      var started = Date.now();
      (function check() {
        var stage = document.getElementById('preview-stage');
        var canvas = document.getElementById('preview-canvas');
        if (window.__qRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
            canvas && canvas.children.length) { setTimeout(res, 140); return; }
        if (Date.now() - started > 9000) { res(); return; }
        setTimeout(check, 30);
      })();
    });
  };
  window.__qExport = function () {
    return new Promise(function (res) {
      if (!window.__qExportHooked) {
        window.__qExportHooked = true;
        var original = URL.createObjectURL;
        URL.createObjectURL = function (blob) {
          try {
            if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__qDraft = text; });
          } catch (error) {}
          return original.call(URL, blob);
        };
      }
      window.__qDraft = null;
      document.getElementById('save-draft-btn').click();
      var started = Date.now();
      (function check() {
        if (window.__qDraft || Date.now() - started > 8000) { res(window.__qDraft); return; }
        setTimeout(check, 60);
      })();
    });
  };
  window.__qResearch = [
    {
      kind: 'grant', name: '国家自然科学基金面上项目', role: '主持人',
      organization: '国家自然科学基金委员会', start: '2023-01', end: '2025-12',
      description: '面向多模态医学影像的弱监督分割方法。'
    },
    {
      kind: 'conference', name: 'MICCAI 2024', role: '口头报告',
      organization: 'MICCAI', start: '2024-10', end: '',
      description: '报告论文《跨模态医学图像分割》。'
    }
  ];
  window.__qBase = {
    fullname: 'D6 测试', jobIntention: '研究员', phone: '13800138000', email: 'research@example.com',
    education: [{ school: '测试大学', major: '计算机科学', start: '2018-09', end: '2023-06' }],
    projects: [{ name: '测试项目', role: '负责人', start: '2023-01', end: '2025-12', description: '完成研究。' }],
    campus: [{ name: '测试课程助教', role: '助教', start: '2022-09', end: '2023-01', description: '负责习题课。' }],
    research: window.__qResearch,
    selfIntro: '测试用自评。'
  };
  window.__qRender = function (templateId, research) {
    var data = JSON.parse(JSON.stringify(window.__qBase));
    data.research = research === undefined ? window.__qResearch : research;
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
      return rendered.pages.map(function (page) { return page.textContent.replace(/\\s+/g, ' ').trim(); }).join(' ');
    });
  };
  true`, false);

  // 1. 14 套模板渲染两类条目
  const allTemplates = await evaluate(`(function () {
    var ids = ['1','2','3','4','5','6','7','8','9','10','11','12','13','14'];
    var out = {};
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.__qRender(id).then(function (text) { out[id] = text; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const expectedBits = ['科研基金｜国家自然科学基金面上项目', '学术会议｜MICCAI 2024', '国家自然科学基金委员会 · 主持人', 'MICCAI · 口头报告'];
  const missing = Object.keys(allTemplates).filter((id) => expectedBits.some((bit) => allTemplates[id].indexOf(bit) === -1));
  record('14 套模板都显示科研基金与学术会议', missing.length === 0,
    missing.length ? '缺失模板 ' + missing.join(',') : '14/14');

  // 2. 空数组不产生空板块
  const emptyText = await evaluate(`window.__qRender('11', [])`, true);
  record('空 research 数组不产生空板块',
    emptyText.indexOf('科研基金与会议') === -1 && emptyText.indexOf('科研基金｜') === -1 &&
    emptyText.indexOf('undefined') === -1, emptyText.slice(0, 120));

  // 3. 表单初始状态与两条添加按钮
  const initial = await evaluate(`(function () {
    var container = document.getElementById('research-container');
    var grant = document.getElementById('add-research-grant');
    return {
      count: document.querySelectorAll('#research-container .research-item').length,
      grantButton: Boolean(grant),
      conferenceButton: Boolean(document.getElementById('add-research-conference')),
      hasPrototype: Boolean(document.getElementById('research-prototype')),
      buttonAfterContainer: Boolean(grant && grant.parentElement && grant.parentElement.previousElementSibling === container)
    };
  })()`, false);
  record('科研基金/会议默认不显示空白条目', initial.count === 0 && initial.grantButton && initial.conferenceButton && !initial.hasPrototype,
    JSON.stringify(initial));

  // 4. 添加两条并检查类型
  await evaluate(`document.getElementById('add-research-grant').click(); true`, false);
  await evaluate(`document.getElementById('add-research-conference').click(); true`, false);
  const added = await evaluate(`(function () {
    var items = document.querySelectorAll('#research-container .research-item');
    var button = document.getElementById('add-research-grant');
    var last = items[items.length - 1];
    return {
      count: items.length,
      kinds: Array.from(items).map(function (item) { return item.querySelector('.research-kind').value; }),
      hasName: Boolean(items[0] && items[0].querySelector('.research-name')),
      hasOrganization: Boolean(items[0] && items[0].querySelector('.research-organization')),
      buttonBelowLast: Boolean(button && last && button.getBoundingClientRect().top >= last.getBoundingClientRect().bottom - 1)
    };
  })()`, false);
  record('点击两个添加按钮生成基金/会议条目', added.count === 2 &&
    added.kinds.join(',') === 'grant,conference' && added.hasName && added.hasOrganization, JSON.stringify(added));
  record('添加按钮位于条目列表下方', initial.buttonAfterContainer && added.buttonBelowLast, JSON.stringify(added));

  // 5. 表单录入 → 预览
  await evaluate(`(function () {
    var items = document.querySelectorAll('#research-container .research-item');
    var values = [
      {
        '.research-name': '国家自然科学基金面上项目', '.research-role': '主持人',
        '.research-organization': '国家自然科学基金委员会', '.research-start': '2023-01',
        '.research-end': '2025-12', '.research-description': '面向多模态医学影像的弱监督分割方法。'
      },
      {
        '.research-name': 'MICCAI 2024', '.research-role': '口头报告',
        '.research-organization': 'MICCAI', '.research-start': '2024-10',
        '.research-end': '', '.research-description': '报告论文《跨模态医学图像分割》。'
      }
    ];
    items.forEach(function (item, index) {
      Object.keys(values[index]).forEach(function (selector) {
        var input = item.querySelector(selector);
        input.value = values[index][selector];
        input.dispatchEvent(new Event('input', { bubbles: true }));
      });
    });
    return true;
  })()`, false);
  await evaluate(`window.__qRenderCount = 0; true`, false);
  await sleep(700);
  await evaluate(`window.__qWait()`, true);
  const previewText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('表单录入后预览同步出现基金/会议与说明',
    previewText.indexOf('科研基金与会议') !== -1 &&
    previewText.indexOf('科研基金｜国家自然科学基金面上项目') !== -1 &&
    previewText.indexOf('学术会议｜MICCAI 2024') !== -1 &&
    previewText.indexOf('国家自然科学基金委员会 · 主持人') !== -1 &&
    previewText.indexOf('MICCAI · 口头报告') !== -1 &&
    previewText.indexOf('面向多模态医学影像的弱监督分割方法') !== -1 &&
    previewText.indexOf('报告论文《跨模态医学图像分割》') !== -1,
    previewText.slice(0, 260));

  // 6. 截图：表单与预览
  const screenshotDir = join(projectRoot, 'test-img', '科研基金与会议');
  if (!existsSync(screenshotDir)) mkdirSync(screenshotDir, { recursive: true });
  await evaluate(`document.getElementById('research-container').closest('.bg-white').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  const screenshot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const screenshotPath = join(screenshotDir, '01-表单与预览.png');
  writeFileSync(screenshotPath, Buffer.from(screenshot.data, 'base64'));
  console.log(`SCREENSHOT ${screenshotPath}`);

  // 7. 100% 预览定位到科研基金条目
  await evaluate(`(function () {
    var label = document.getElementById('zoom-reset-btn');
    for (var step = 0; step < 12 && label.textContent.trim() !== '100%'; step += 1) {
      document.getElementById('zoom-in-btn').click();
    }
    return label.textContent.trim();
  })()`, false);
  await sleep(350);
  await evaluate(`(function () {
    var target = document.querySelector('[data-resume-block="research:0:header"]');
    if (target) target.scrollIntoView({ block: 'center' });
    return Boolean(target);
  })()`, false);
  await sleep(300);
  const previewScreenshot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const previewScreenshotPath = join(screenshotDir, '02-预览100.png');
  writeFileSync(previewScreenshotPath, Buffer.from(previewScreenshot.data, 'base64'));
  console.log(`SCREENSHOT ${previewScreenshotPath}`);
  await evaluate(`document.getElementById('zoom-reset-btn').click(); true`, false);
  await sleep(250);

  // 8. 投递显示开关
  await evaluate(`document.getElementById('display-settings-btn').click(); true`, false);
  await sleep(200);
  await evaluate(`(function () {
    var box = document.getElementById('display-section-research');
    box.checked = false;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await evaluate(`window.__qRenderCount = 0; true`, false);
  await sleep(500);
  await evaluate(`window.__qWait()`, true);
  const hiddenText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  const hiddenSummary = await evaluate(`document.getElementById('display-summary').textContent.trim()`, false);
  record('关闭「科研基金与会议」后整块从预览消失', hiddenText.indexOf('科研基金与会议') === -1 &&
    hiddenText.indexOf('国家自然科学基金面上项目') === -1 && hiddenText.indexOf('MICCAI 2024') === -1 &&
    hiddenSummary === '已隐藏 1 项', hiddenSummary + ' / ' + hiddenText.slice(0, 120));
  await evaluate(`(function () {
    var box = document.getElementById('display-section-research');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await evaluate(`window.__qRenderCount = 0; true`, false);
  await sleep(500);
  await evaluate(`window.__qWait()`, true);

  // 9. 预览 → 表单定位
  await evaluate(`document.querySelector('[data-resume-block="research:0:header"]').click(); true`, false);
  await sleep(250);
  const headerFocus = await evaluate(`(function () {
    var item = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.research-item') : null;
    return {
      className: document.activeElement && document.activeElement.className,
      index: item ? Array.prototype.indexOf.call(document.querySelectorAll('#research-container .research-item'), item) : -1
    };
  })()`, false);
  await evaluate(`document.querySelector('[data-resume-block="research:1:header"]').click(); true`, false);
  await sleep(250);
  const conferenceFocus = await evaluate(`(function () {
    var item = document.activeElement && document.activeElement.closest ? document.activeElement.closest('.research-item') : null;
    return {
      className: document.activeElement && document.activeElement.className,
      index: item ? Array.prototype.indexOf.call(document.querySelectorAll('#research-container .research-item'), item) : -1
    };
  })()`, false);
  record('预览基金/会议标题可点回对应表单条目',
    String(headerFocus.className).indexOf('research-name') !== -1 && headerFocus.index === 0 &&
    String(conferenceFocus.className).indexOf('research-name') !== -1 && conferenceFocus.index === 1,
    JSON.stringify({ headerFocus, conferenceFocus }));

  // 10. 导出 JSON
  await evaluate(`document.getElementById('toast').classList.remove('show'); true`, false);
  const draftText = await evaluate(`window.__qExport()`, true);
  const draft = JSON.parse(draftText || '{}');
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const research = entry && entry.data && entry.data.research;
  record('导出 JSON 保存 research 两条记录',
    Array.isArray(research) && research.length === 2 &&
    research[0].kind === 'grant' && research[0].name === '国家自然科学基金面上项目' &&
    research[0].organization === '国家自然科学基金委员会' &&
    research[0].start === '2023-01' && research[0].end === '2025-12' &&
    research[1].kind === 'conference' && research[1].name === 'MICCAI 2024' &&
    research[1].role === '口头报告' && research[1].organization === 'MICCAI',
    JSON.stringify(research));

  // 11. 英文标签
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(220);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(700);
  await evaluate(`window.__qWait()`, true);
  await sleep(300);
  const enText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  const enForm = await evaluate(`(function () {
    var card = document.getElementById('research-container').closest('.bg-white');
    var first = document.querySelector('#research-container .research-item');
    var kind = first && first.querySelector('.research-kind');
    var name = first && first.querySelector('.research-name');
    var label = name && name.closest('div') ? name.closest('div').querySelector('label') : null;
    return {
      header: card ? card.textContent.replace(/\\s+/g, ' ').trim().slice(0, 180) : '',
      kindOptions: kind ? Array.from(kind.options).map(function (option) { return option.textContent.trim(); }) : [],
      nameLabel: label ? label.textContent.replace(/\\s+/g, ' ').trim() : ''
    };
  })()`, false);
  record('英文界面显示 Research Funding & Conferences / Grant / Conference',
    enText.indexOf('Research Funding & Conferences') !== -1 &&
    enText.indexOf('Grant | 国家自然科学基金面上项目') !== -1 &&
    enText.indexOf('Conference | MICCAI 2024') !== -1 &&
    enForm.header.indexOf('Research funding & conferences') !== -1 &&
    enForm.nameLabel === 'Name', JSON.stringify(enForm));
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(350);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(150);

  // 12. 删除后不留空白条目
  await evaluate(`window.confirm = function () { return true; }; true`, false);
  await evaluate(`(function () {
    document.querySelectorAll('#research-container .research-item .remove-item').forEach(function (button) { button.click(); });
    return true;
  })()`, false);
  await sleep(200);
  const afterDelete = await evaluate(`document.querySelectorAll('#research-container .research-item').length`, false);
  record('删除最后一条后不留下空白表单', afterDelete === 0, String(afterDelete));

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  try {
    const failures = results.filter((item) => !item.ok);
    console.log(`\n${results.length - failures.length}/${results.length} research tests`);
    if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
  } catch {}
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
