// D5 端到端回归：执业资质（证号 / 有效期 / 执业范围 / 职称）
// 运行：node tests/run-qualification-tests.mjs
// 覆盖：14 套模板渲染、空字段省略、长期有效、表单增删、预览同步、双向定位、导出 JSON、英文标签。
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
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-qualification-tests-')));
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
  window.__qBase = {
    fullname: 'D5 测试', jobIntention: '主治医师', phone: '13800138000', email: 'q@example.com',
    education: [{ school: '四川大学', major: '临床医学', start: '2012-09', end: '2019-06' }],
    experience: [{ company: '成都市第一人民医院', position: '主治医师', start: '2019-07', end: '至今', description: '负责内科常见病诊疗。' }],
    skills: '临床诊疗, 病历书写', honors: '优秀医师', certificates: '执业医师资格证',
    qualifications: [{
      name: '医师执业证书', title: '主治医师', number: '1101XXXXXXXXXX',
      issuer: '成都市卫生健康委员会', validFrom: '2021-07', validUntil: '2026-07',
      permanent: false, scope: '内科专业'
    }],
    selfIntro: '测试用自评。'
  };
  window.__qRender = function (templateId, qualifications) {
    var data = JSON.parse(JSON.stringify(window.__qBase));
    data.qualifications = qualifications || data.qualifications;
    return window.ResumeLayout.renderResume({ data: data, templateId: templateId, lang: 'zh' }).then(function (rendered) {
      return rendered.pages.map(function (page) { return page.textContent.replace(/\\s+/g, ' ').trim(); }).join(' ');
    });
  };
  true`, false);

  // 1. 14 套模板都渲染结构化执业资质
  const allTemplates = await evaluate(`(function () {
    var ids = ['1','2','3','4','5','6','7','8','9','10','11','12','13','14'];
    var out = {};
    return ids.reduce(function (chain, id) {
      return chain.then(function () {
        return window.__qRender(id).then(function (text) { out[id] = text; });
      });
    }, Promise.resolve()).then(function () { return out; });
  })()`, true);
  const expectedBits = ['医师执业证书', '主治医师', '1101XXXXXXXXXX', '成都市卫生健康委员会', '2021-07 - 2026-07', '执业范围：内科专业'];
  const missing = Object.keys(allTemplates).filter((id) => expectedBits.some((bit) => allTemplates[id].indexOf(bit) === -1));
  record('14 套模板都显示完整执业资质', missing.length === 0, missing.length ? '缺失模板 ' + missing.join(',') : '14/14');

  // 2. 空字段自动省略
  const sparseText = await evaluate(`window.__qRender('1', [{ name: '医师执业证书' }])`, true);
  record('没填证号/有效期/范围时不出现空行',
    sparseText.indexOf('证书编号') === -1 && sparseText.indexOf('发证机构') === -1 &&
    sparseText.indexOf('执业范围') === -1 && sparseText.indexOf('undefined') === -1, sparseText.slice(0, 100));

  // 3. 长期有效
  const permanentText = await evaluate(`window.__qRender('1', [{
    name: '医师执业证书', title: '主治医师', number: '1101XXXXXXXXXX',
    issuer: '成都市卫生健康委员会', validFrom: '2021-07', validUntil: '2026-07',
    permanent: true, scope: '内科专业'
  }])`, true);
  record('勾选长期有效后日期显示长期有效',
    permanentText.indexOf('长期有效') !== -1 && permanentText.indexOf('2026-07') === -1, permanentText.slice(0, 100));

  // 4. 表单空状态与添加
  const initial = await evaluate(`(function () {
    return {
      count: document.querySelectorAll('#qualification-container .qualification-item').length,
      hasButton: Boolean(document.getElementById('add-qualification')),
      hasPrototype: Boolean(document.getElementById('qualification-prototype'))
    };
  })()`, false);
  record('执业资质默认不显示空白条目', initial.count === 0 && initial.hasButton && !initial.hasPrototype, JSON.stringify(initial));
  await evaluate(`document.getElementById('add-qualification').click(); true`, false);
  const added = await evaluate(`(function () {
    var item = document.querySelector('#qualification-container .qualification-item');
    return {
      count: document.querySelectorAll('#qualification-container .qualification-item').length,
      name: Boolean(item && item.querySelector('.qualification-name')),
      scope: Boolean(item && item.querySelector('.qualification-scope')),
      permanent: Boolean(item && item.querySelector('.qualification-permanent'))
    };
  })()`, false);
  record('点击添加后出现完整执业资质条目', added.count === 1 && added.name && added.scope && added.permanent, JSON.stringify(added));

  // 5. 表单录入 → 预览
  await evaluate(`(function () {
    var item = document.querySelector('#qualification-container .qualification-item');
    var values = {
      '.qualification-name': '医师执业证书',
      '.qualification-title': '主治医师',
      '.qualification-number': '1101XXXXXXXXXX',
      '.qualification-issuer': '成都市卫生健康委员会',
      '.qualification-valid-from': '2021-07',
      '.qualification-valid-until': '2026-07',
      '.qualification-scope': '内科专业'
    };
    Object.keys(values).forEach(function (selector) {
      var input = item.querySelector(selector);
      input.value = values[selector];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__qWait()`, true);
  await sleep(500);
  const previewText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('表单录入后预览同步出现执业资质',
    previewText.indexOf('医师执业证书') !== -1 && previewText.indexOf('执业范围：内科专业') !== -1,
    previewText.slice(0, 140));

  const screenshotDir = join(projectRoot, 'test-img', '执业资质');
  if (!existsSync(screenshotDir)) mkdirSync(screenshotDir, { recursive: true });
  await evaluate(`document.getElementById('qualification-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(350);
  const screenshot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const screenshotPath = join(screenshotDir, '01-表单与预览.png');
  writeFileSync(screenshotPath, Buffer.from(screenshot.data, 'base64'));
  console.log(`SCREENSHOT ${screenshotPath}`);

  // 再拍一张 100% 预览，方便看清侧栏里的资质条目；拍完恢复适应宽度
  await evaluate(`(function () {
    var label = document.getElementById('zoom-reset-btn');
    for (var step = 0; step < 12 && label.textContent.trim() !== '100%'; step += 1) {
      document.getElementById('zoom-in-btn').click();
    }
    return label.textContent.trim();
  })()`, false);
  await sleep(350);
  await evaluate(`(function () {
    var target = document.querySelector('[data-resume-block="qualifications:0:header"]');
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

  // 6. 长期有效联动
  await evaluate(`(function () {
    var item = document.querySelector('#qualification-container .qualification-item');
    var permanent = item.querySelector('.qualification-permanent');
    permanent.checked = true;
    permanent.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  const permanentForm = await evaluate(`(function () {
    var item = document.querySelector('#qualification-container .qualification-item');
    return {
      disabled: item.querySelector('.qualification-valid-until').disabled,
      permanent: item.querySelector('.qualification-permanent').checked
    };
  })()`, false);
  record('勾选长期有效后禁用有效期至输入框', permanentForm.disabled && permanentForm.permanent, JSON.stringify(permanentForm));

  // 7. 预览 → 表单定位
  await evaluate(`document.querySelector('[data-resume-block="qualifications:0:header"]').click(); true`, false);
  await sleep(250);
  const headerFocus = await evaluate(`document.activeElement && document.activeElement.className`, false);
  await evaluate(`document.querySelector('[data-resume-block="qualifications:0:scope"]').click(); true`, false);
  await sleep(250);
  const scopeFocus = await evaluate(`document.activeElement && document.activeElement.className`, false);
  record('预览标题/范围可点回对应表单字段',
    String(headerFocus).indexOf('qualification-name') !== -1 && String(scopeFocus).indexOf('qualification-scope') !== -1,
    JSON.stringify({ headerFocus, scopeFocus }));

  // 8. 删除后不留空白条目（表单用原生 confirm，先接管避免测试被对话框卡住）
  await evaluate(`window.confirm = function () { return true; }; true`, false);
  await evaluate(`(function () {
    var button = document.querySelector('#qualification-container .qualification-item .remove-item');
    if (!button) return false;
    button.click();
    return true;
  })()`, false);
  await sleep(120);
  const afterDelete = await evaluate(`document.querySelectorAll('#qualification-container .qualification-item').length`, false);
  record('删除最后一条后不留下空白表单', afterDelete === 0, String(afterDelete));

  // 9. 导出 JSON
  await evaluate(`document.getElementById('add-qualification').click(); true`, false);
  await evaluate(`(function () {
    var item = document.querySelector('#qualification-container .qualification-item');
    var values = {
      '.qualification-name': '医师执业证书', '.qualification-title': '主治医师',
      '.qualification-number': '1101XXXXXXXXXX', '.qualification-issuer': '成都市卫生健康委员会',
      '.qualification-valid-from': '2021-07', '.qualification-scope': '内科专业'
    };
    Object.keys(values).forEach(function (selector) {
      var input = item.querySelector(selector);
      input.value = values[selector];
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return true;
  })()`, false);
  await sleep(500);
  const draftText = await evaluate(`window.__qExport()`, true);
  const draft = JSON.parse(draftText || '{}');
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const exp = entry && entry.data && entry.data.qualifications && entry.data.qualifications[0];
  record('导出 JSON 保存执业资质字段',
    Boolean(exp) && exp.name === '医师执业证书' && exp.title === '主治医师' && exp.number === '1101XXXXXXXXXX' &&
    exp.issuer === '成都市卫生健康委员会' && exp.validFrom === '2021-07' && exp.scope === '内科专业',
    JSON.stringify(exp));

  // 10. 英文标签
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(800);
  await evaluate(`window.__qWait()`, true);
  await sleep(400);
  const enText = await evaluate(`document.getElementById('preview-canvas').textContent.replace(/\\s+/g, ' ')`, false);
  record('英文界面显示 Certificates & Licenses / License no. / Scope',
    enText.indexOf('Certificates & Licenses') !== -1 && enText.indexOf('License no.') !== -1 &&
    enText.indexOf('Scope: 内科专业') !== -1, enText.slice(0, 160));
  const enForm = await evaluate(`(function () {
    var card = document.getElementById('qualification-container').closest('.md\\\\:col-span-2');
    var item = document.querySelector('#qualification-container .qualification-item');
    var nameInput = item && item.querySelector('.qualification-name');
    var nameLabel = nameInput && nameInput.closest('div') ? nameInput.closest('div').querySelector('label') : null;
    return {
      header: card ? card.textContent.replace(/\\s+/g, ' ').trim().slice(0, 120) : '',
      nameLabel: nameLabel ? nameLabel.textContent.replace(/\\s+/g, ' ').trim() : ''
    };
  })()`, false);
  record('英文界面表单标签同步翻译',
    enForm.header.indexOf('Professional licenses (optional)') !== -1 && enForm.nameLabel === 'License name', JSON.stringify(enForm));

  // 11. 旧稿没有 qualifications 时安全渲染
  const legacyText = await evaluate(`window.__qRender('1', [])`, true);
  record('旧稿/空数组不产生空板块', legacyText.indexOf('医师执业证书') === -1 && legacyText.indexOf('undefined') === -1, legacyText.slice(0, 100));
} catch (error) {
  console.error('ERR', error && error.message);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} qualification tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
