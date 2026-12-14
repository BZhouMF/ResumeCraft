// 双向定位端到端测试：正式入口 + 真实工作区 + 29 份夹具。
// 运行：node tests/run-locator-tests.mjs
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(testsDir, 'fixtures', 'locator-workspace.json');
const helperPath = join(testsDir, 'locator-tests.js');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const chromeStartTimeoutMs = Number(process.env.RESUME_LOCATOR_CHROME_TIMEOUT) || 30000;
const cdpConnectTimeoutMs = Number(process.env.RESUME_LOCATOR_CDP_CONNECT_TIMEOUT) || 15000;
const cdpRequestTimeoutMs = Number(process.env.RESUME_LOCATOR_CDP_REQUEST_TIMEOUT) || 30000;
const fixture = JSON.parse(readFileSync(fixturePath, 'utf8'));
const fixtureNames = fixture.manuscripts.map((item) => item.name);
const richName = fixtureNames[0];
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-locator-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function withTimeout(promise, timeoutMs, message) {
  let timer;
  const timeout = new Promise((resolvePromise, rejectPromise) => {
    timer = setTimeout(() => rejectPromise(new Error(message)), timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}

const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--allow-file-access-from-files',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`,
  'about:blank'
], { stdio: 'ignore' });

async function getJson(path) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < chromeStartTimeoutMs) {
    if (chrome.exitCode !== null) {
      throw new Error(`Chrome 在 DevTools 就绪前退出（code ${chrome.exitCode}，signal ${chrome.signalCode || 'none'}）`);
    }
    try {
      const response = await fetch(`http://127.0.0.1:${port}${path}`);
      if (response.ok) return response.json();
      lastError = new Error(`HTTP ${response.status}`);
    } catch (error) {
      lastError = error;
    }
    await sleep(120);
  }
  const detail = lastError ? `；最后一次错误：${lastError.message}` : '';
  throw new Error(`Chrome DevTools 端点启动超时（${chromeStartTimeoutMs}ms，端口 ${port}）${detail}`);
}

function expect(condition, message) {
  if (!condition) throw new Error(message);
}

function includes(value, needle) {
  return String(value || '').includes(needle);
}

let socket;
let send;
let evaluate;
const runtimeExceptions = [];
const results = [];

async function waitUntil(expression, timeout = 5000) {
  const started = Date.now();
  let lastError = null;
  while (Date.now() - started < timeout) {
    const remaining = Math.max(200, timeout - (Date.now() - started));
    try {
      const value = await evaluate(expression, false, Math.min(cdpRequestTimeoutMs, remaining));
      if (value) return value;
    } catch (error) {
      // 页面重载或切换稿件时，旧执行上下文会被销毁；在超时前持续重试。
      lastError = error;
    }
    await sleep(60);
  }
  const detail = lastError ? `；最后一次错误：${lastError.message}` : '';
  throw new Error(`等待超时：${expression}${detail}`);
}

async function call(name, ...args) {
  const expression = `window.__ResumeLocatorTests[${JSON.stringify(name)}](...${JSON.stringify(args)})`;
  return evaluate(expression, true);
}

async function callWithTimeout(name, timeoutMs, ...args) {
  const expression = `window.__ResumeLocatorTests[${JSON.stringify(name)}](...${JSON.stringify(args)})`;
  return evaluate(expression, true, timeoutMs);
}

async function test(name, run) {
  try {
    const detail = await run();
    results.push({ name, passed: true, detail });
    console.log(`PASS  ${name}: ${detail}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    results.push({ name, passed: false, detail: message });
    console.log(`FAIL  ${name}: ${message}`);
  }
}

async function testRich(name, run) {
  await test(name, async () => {
    await call('resetContext', richName);
    return run();
  });
}

try {
  const targets = await getJson('/json');
  const pageTarget = targets.find((target) => target.type === 'page');
  if (!pageTarget) throw new Error('Chrome page target was not found');

  socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await withTimeout(new Promise((resolvePromise, reject) => {
    socket.addEventListener('open', resolvePromise, { once: true });
    socket.addEventListener('error', reject, { once: true });
  }), cdpConnectTimeoutMs, `Chrome DevTools WebSocket 连接超时（${cdpConnectTimeoutMs}ms）`);

  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch {
      return;
    }
    if (message.method === 'Runtime.exceptionThrown') {
      runtimeExceptions.push(JSON.stringify(message.params.exceptionDetails));
      return;
    }
    if (!message.id) return;
    const callback = pending.get(message.id);
    if (!callback) return;
    pending.delete(message.id);
    if (message.error) {
      callback.reject(new Error(message.error.message || JSON.stringify(message.error)));
    } else {
      callback.resolve(message.result);
    }
  });

  send = (method, params = {}, timeoutMs = cdpRequestTimeoutMs) => new Promise((resolvePromise, reject) => {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      reject(new Error(`无法发送 CDP 请求 ${method}：WebSocket 已关闭`));
      return;
    }
    const messageId = ++id;
    const timer = setTimeout(() => {
      pending.delete(messageId);
      reject(new Error(`CDP 请求超时（${method}，${timeoutMs}ms）`));
    }, timeoutMs);
    pending.set(messageId, {
      resolve: (value) => {
        clearTimeout(timer);
        resolvePromise(value);
      },
      reject: (error) => {
        clearTimeout(timer);
        reject(error);
      }
    });
    try {
      socket.send(JSON.stringify({ id: messageId, method, params }));
    } catch (error) {
      clearTimeout(timer);
      pending.delete(messageId);
      reject(error);
    }
  });

  evaluate = async (expression, awaitPromise = false, timeoutMs = cdpRequestTimeoutMs) => {
    const result = await send('Runtime.evaluate', {
      expression,
      awaitPromise,
      returnByValue: true
    }, timeoutMs);
    if (result.exceptionDetails) {
      const description = result.exceptionDetails.exception && result.exceptionDetails.exception.description;
      throw new Error(description || JSON.stringify(result.exceptionDetails));
    }
    return result.result.value;
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false
  });

  await send('Page.navigate', { url: pathToFileURL(join(projectRoot, 'jianli.html')).href });
  await waitUntil('document.body && document.body.dataset.appReady === "1" && Boolean(document.getElementById("welcome-import-btn"))', 8000);
  await evaluate(`localStorage.setItem('resumecraft.autosave', '0'); localStorage.removeItem('resumecraft.workspace.v2'); location.reload()`);
  await waitUntil('document.body && document.body.dataset.appReady === "1" && Boolean(document.getElementById("welcome-import-btn"))', 8000);

  await evaluate('document.getElementById("welcome-import-btn").click()');
  await sleep(120);
  const fileInput = await send('Runtime.evaluate', {
    expression: 'document.getElementById("draft-file-input")',
    returnByValue: false
  });
  if (!fileInput.result.objectId) throw new Error('导入输入框不存在');
  await send('DOM.setFileInputFiles', {
    files: [fixturePath],
    objectId: fileInput.result.objectId
  });
  await waitUntil(
    `document.getElementById('import-summary-title') && document.getElementById('import-summary-title').textContent.includes('${fixtureNames.length}')`,
    3000
  );
  await evaluate('document.getElementById("import-confirm-btn").click()');
  await waitUntil(
    `document.querySelectorAll('.manuscript-item').length === ${fixtureNames.length} && document.getElementById('page-total').textContent !== '0'`,
    6000
  );
  await waitUntil(`document.getElementById('editor-manuscript-name').textContent.trim() === ${JSON.stringify(richName)}`, 4000);
  await sleep(300);

  const helperSource = readFileSync(helperPath, 'utf8');
  await evaluate(helperSource);
  await call('switchTo', richName);
  await waitUntil('Number(document.getElementById("page-total").textContent || 0) >= 3', 6000);

  await test('导入 29 份测试稿', async () => {
    const info = await evaluate(`(() => ({
      count: document.querySelectorAll('.manuscript-item').length,
      activeName: document.getElementById('editor-manuscript-name').textContent.trim(),
      totalPages: Number(document.getElementById('page-total').textContent || 0),
      richIsFirst: document.querySelectorAll('.manuscript-item .manuscript-name')[0].textContent.trim() === ${JSON.stringify(richName)}
    }))()`);
    expect(info.count === fixtureNames.length, `稿件数量应为 ${fixtureNames.length}，实际为 ${info.count}`);
    expect(info.richIsFirst, '测试夹具第一份应为定位全字段稿件');
    expect(info.activeName === richName, `导入后应打开定位全字段稿件，实际为 ${info.activeName}`);
    expect(info.totalPages >= 2, `定位稿应至少 2 页，实际为 ${info.totalPages} 页`);
    return `${info.count} 份稿件，定位稿 ${info.totalPages} 页`;
  });

  await test('14 套模板长短稿的块元数据完整', async () => {
    const audit = await callWithTimeout('auditMetadata', 180000, fixtureNames);
    expect(audit.passed, (audit.failures || []).join('；') || '定位元数据审计未通过');
    expect(audit.unknownSections.length === 0, `出现未知 section：${audit.unknownSections.join(',')}`);
    expect(audit.pagesAudited >= 30, `审计页数异常：${audit.pagesAudited}`);
    expect(audit.blockCount > 600, `审计内容块数量异常：${audit.blockCount}`);
    return `${audit.names.length} 份稿件 / ${audit.pagesAudited} 页 / ${audit.blockCount} 块全部带定位元数据`;
  });

  await test('模板测试稿与定位夹具的 28 份模板稿一致', async () => {
    const samplePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
    const sample = JSON.parse(readFileSync(samplePath, 'utf8'));
    expect(sample.format === 'resumecraft-workspace', '模板测试稿格式不正确');
    expect(Array.isArray(sample.manuscripts), '模板测试稿 manuscripts 不是数组');
    const templateDrafts = sample.manuscripts.filter((item) => /^test-(short|long)-\d+$/.test(item.id));
    expect(
      templateDrafts.length === 28,
      `模板测试稿应为 28 份，实际 ${templateDrafts.length} 份`
    );
    const fixtureById = new Map(fixture.manuscripts.map((item) => [item.id, item]));
    const mismatch = [];
    for (const draft of templateDrafts) {
      const ref = fixtureById.get(draft.id);
      if (!ref) {
        mismatch.push(`夹具缺少 ${draft.id}`);
        continue;
      }
      if (ref.templateId !== draft.templateId || JSON.stringify(ref.data) !== JSON.stringify(draft.data)) {
        mismatch.push(`数据不一致：${draft.id}`);
      }
    }
    expect(mismatch.length === 0, mismatch.join('；'));
    return `28 份模板稿逐字段一致；另有 ${sample.manuscripts.length - templateDrafts.length} 份特殊提示稿不进定位夹具`;
  });

  await testRich('防循环与缩放保持（真实鼠标点击）', async () => {
    await evaluate('document.activeElement && document.activeElement.blur && document.activeElement.blur()');
    await sleep(220);
    await call('zoom100');
    await call('gotoPage', 2);
    expect(await call('currentPage') === 2, '真实点击前应停在第 2 页');
    const target = await call('prepareBlockClick', { id: 'projects:2:body:0:part-1-b' }, '对账完成时间从每天上午');
    expect(await call('currentPage') === 2, '准备真实点击后应仍在第 2 页');
    await send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: target.x,
      y: target.y,
      button: 'none'
    });
    await send('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: target.x,
      y: target.y,
      button: 'left',
      buttons: 1,
      clickCount: 1
    });
    await send('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: target.x,
      y: target.y,
      button: 'left',
      buttons: 0,
      clickCount: 1
    });
    await sleep(420);
    const afterClick = await call('state');
    expect(afterClick.page === 2, `点击跨页续段后应留在第 2 页，实际第 ${afterClick.page} 页`);
    expect(includes(afterClick.activeClass, 'project-description'), `续段应聚焦项目描述，实际 ${afterClick.activeClass}`);
    expect(includes(afterClick.activeValue, '对账完成时间'), '项目描述字段值未命中续段文本');
    expect(afterClick.zoomLabel === '100%' && afterClick.zoomWidth === 800, `缩放应保持 100%，实际 ${afterClick.zoomLabel}/${afterClick.zoomWidth}px`);
    expect(afterClick.formFlash && afterClick.previewFlash, '真实点击应同时高亮两侧');

    const fullname = await call('focusField', '#fullname');
    expect(fullname.page === 1, `聚焦姓名应回第 1 页，实际第 ${fullname.page} 页`);
    expect(fullname.zoomLabel === '100%' && fullname.zoomWidth === 800, `跳页后缩放应保持 100%，实际 ${fullname.zoomLabel}/${fullname.zoomWidth}px`);
    return `第 2 页续段点击保持第 2 页，姓名回第 1 页，缩放 ${afterClick.zoomLabel}`;
  });

  await testRich('第 1 页右侧定位：基本信息、联系方式、教育、经历、技能', async () => {
    const fullname = await call('clickBlock', { section: 'profile', group: 'profile' }, '陈叙');
    expect(fullname.page === 1, '点击姓名不应离开第 1 页');
    expect(fullname.activeId === 'fullname', `点击姓名应聚焦 #fullname，实际 ${fullname.activeId || fullname.activeClass}`);
    expect(fullname.formFlash && fullname.previewFlash, '点击姓名应同时高亮表单和预览块');

    const phone = await call('clickBlock', { section: 'contact', group: 'contact' }, '13801097655');
    expect(phone.page === 1, '点击电话不应离开第 1 页');
    expect(phone.activeId === 'phone', `点击电话应聚焦 #phone，实际 ${phone.activeId || phone.activeClass}`);

    const education = await call('clickBlock', { id: 'education:0:body' });
    expect(education.page === 1, '点击教育正文不应离开第 1 页');
    expect(includes(education.activeClass, 'education-courses'), `教育正文应聚焦课程输入框，实际 ${education.activeClass}`);
    expect(includes(education.activeValue, '分布式计算'), '教育课程字段值不正确');

    const experience = await call('clickBlock', { id: 'experience:0:body:0' });
    expect(experience.page === 1, '点击经历正文不应离开第 1 页');
    expect(includes(experience.activeClass, 'experience-description'), `经历正文应聚焦描述框，实际 ${experience.activeClass}`);
    expect(includes(experience.activeValue, '订单与结算核心链路'), '经历描述字段值不正确');

    const skill = await call('clickBlock', { id: 'skills:chips' }, 'Java');
    expect(skill.page === 1, '点击技能不应离开第 1 页');
    expect(includes(skill.activeClass, 'skill-input'), `技能应聚焦技能输入框，实际 ${skill.activeClass}`);
    expect(skill.activeValue === 'Java', '技能输入框值不正确');
    return 'fullname / phone / education-courses / experience-description / skill-input 均命中';
  });

  await testRich('第 2 页右侧定位：项目、校园、论文、专利、软著', async () => {
    await call('gotoPage', 2);
    const project = await call('clickBlock', { id: 'projects:3:header' }, '内部日志检索与告警平台');
    expect(project.page === 2, '点击项目不应离开第 2 页');
    expect(includes(project.activeClass, 'project-name'), `项目标题应聚焦项目名称，实际 ${project.activeClass}`);
    expect(project.activeValue === '内部日志检索与告警平台', '项目名称字段值不正确');

    const campus = await call('clickBlock', { id: 'campus:0:header' }, '浙江工业大学杭州校友会 技术分享嘉宾');
    expect(campus.page === 2, '点击校园经历不应离开第 2 页');
    expect(includes(campus.activeClass, 'campus-name'), `校园经历应聚焦名称，实际 ${campus.activeClass}`);

    const paper = await call('clickBlock', { id: 'papers:0:link' }, '10.1234/j.ce.2025.05.001');
    expect(paper.page === 2, '点击论文链接不应离开第 2 页');
    expect(includes(paper.activeClass, 'paper-doi'), `论文链接应聚焦 DOI，实际 ${paper.activeClass}`);

    const patent = await call('clickBlock', { id: 'patents:0:header' }, '一种批量对账任务的分片调度方法');
    expect(patent.page === 2, '点击专利不应离开第 2 页');
    expect(includes(patent.activeClass, 'patent-name'), `专利应聚焦名称，实际 ${patent.activeClass}`);

    const copyright = await call('clickBlock', { id: 'copyrights:1:header' }, '商户自助接入平台 V1.0');
    expect(copyright.page === 2, '点击软著不应离开第 2 页');
    expect(includes(copyright.activeClass, 'copyright-name'), `软著应聚焦名称，实际 ${copyright.activeClass}`);
    return 'projects / campus / papers / patents / copyrights 均在第 2 页命中';
  });

  await testRich('补充信息页：荣誉、证书、自我评价', async () => {
    await call('gotoPage', 2);
    const honor = await call('clickBlock', { id: 'supplement:1:honors:18' });
    expect(honor.page === 2, '点击第 2 页荣誉不应跳页');
    expect(includes(honor.activeClass, 'honor-input'), `荣誉应聚焦荣誉输入框，实际 ${honor.activeClass}`);
    expect(includes(honor.activeValue, '定位荣誉第19项'), '荣誉输入框值未匹配第 19 项');

    await call('gotoPage', 3);
    const certificate = await call('clickBlock', { id: 'supplement:23:certificates:15' });
    expect(certificate.page === 3, '点击第 3 页证书不应跳页');
    expect(includes(certificate.activeClass, 'cert-input'), `证书应聚焦证书输入框，实际 ${certificate.activeClass}`);
    expect(includes(certificate.activeValue, '定位证书第16项'), '证书输入框值未匹配第 16 项');

    const intro = await call('clickBlock', { id: 'supplement:25:selfIntro:0' });
    expect(intro.page === 3, '点击自我评价不应离开第 3 页');
    expect(intro.activeId === 'self-intro', `自我评价应聚焦 #self-intro，实际 ${intro.activeId || intro.activeClass}`);
    return '第 2 页荣誉、第 3 页证书/自评均命中';
  });

  await testRich('左侧聚焦：基本信息回第 1 页，自我评价到第 3 页', async () => {
    await call('gotoPage', 3);
    const fullname = await call('focusField', '#fullname');
    expect(fullname.page === 1, `聚焦姓名应回第 1 页，实际第 ${fullname.page} 页`);
    expect(fullname.activeId === 'fullname', '聚焦后活动字段应为姓名');
    expect(fullname.previewFlash, '聚焦姓名应高亮预览第 1 页');

    await call('gotoPage', 1);
    const intro = await call('focusField', '#self-intro');
    expect(intro.page === 3, `聚焦自我评价应到第 3 页，实际第 ${intro.page} 页`);
    expect(intro.activeId === 'self-intro', '聚焦后活动字段应为自我评价');
    expect(intro.previewFlash, '聚焦自我评价应高亮预览第 3 页');
    return '第 3 页姓名→第 1 页，第 1 页自评→第 3 页';
  });

  await testRich('左侧聚焦：第 2/3 页条目精确跳页', async () => {
    const checks = [];
    const run = async (name, selector, index, expectedPage) => {
      await call('gotoPage', 1);
      const state = await call('focusField', selector, index);
      expect(state.page === expectedPage, `${name} 应跳到第 ${expectedPage} 页，实际第 ${state.page} 页`);
      expect(state.previewFlash, `${name} 应高亮预览`);
      checks.push(`${name}→${state.page}`);
    };
    await run('项目 4', '.project-name', 3, 2);
    await run('校园经历', '.campus-name', 0, 2);
    await run('荣誉第 19 项', '.honor-input', 18, 2);
    await run('证书第 16 项', '.cert-input', 15, 3);
    await run('自我评价', '#self-intro', 0, 3);
    return checks.join('，');
  });

  await testRich('编辑重排保持当前页', async () => {
    await call('gotoPage', 2);
    const focused = await call('focusField', '.project-description', 4);
    expect(focused.page === 2, `聚焦第 5 个项目应到第 2 页，实际第 ${focused.page} 页`);
    const marker = `定位回归标记-${Date.now()}`;
    await evaluate(`(() => {
      const field = document.querySelectorAll('#form-panel .project-description')[4];
      field.value += '${marker}';
      field.dispatchEvent(new Event('input', { bubbles: true }));
    })()`);
    await sleep(900);
    const state = await call('state');
    expect(state.page === 2, `编辑重排后应保持第 2 页，实际第 ${state.page} 页`);
    const rendered = await evaluate('document.getElementById("preview-canvas").textContent');
    expect(includes(rendered, marker), '编辑后的项目描述未出现在预览中');
    return `项目描述编辑后仍在第 ${state.page} 页，预览已更新`;
  });

  await testRich('左侧聚焦跨页条目留在当前页', async () => {
    await call('gotoPage', 2);
    const stayed = await call('focusField', '.project-description', 2);
    expect(stayed.page === 2, `聚焦跨页项目描述应留在第 2 页，实际第 ${stayed.page} 页`);
    expect(stayed.previewFlash, '留在当前页也应高亮预览');

    await call('gotoPage', 1);
    const stayedFirst = await call('focusField', '.project-description', 2);
    expect(stayedFirst.page === 1, `第 1 页聚焦同一跨页项目应留在第 1 页，实际第 ${stayedFirst.page} 页`);
    expect(stayedFirst.previewFlash, '第 1 页聚焦应高亮预览');

    const jumped = await call('focusField', '.campus-name', 0);
    expect(jumped.page === 2, `聚焦仅在第 2 页的校园经历应跳到第 2 页，实际第 ${jumped.page} 页`);
    return `第 2 页聚焦跨页项目→留页，第 1 页聚焦同条目→留页，仅后页条目→跳页`;
  });

  await testRich('头像：快照分离存储、导出完整、关自动保存清理', async () => {
    await evaluate(`(() => {
      const toggle = document.getElementById('autosave-toggle');
      if (!toggle.checked) toggle.click();
    })()`);
    await waitUntil(`document.getElementById('autosave-toggle').checked === true`, 4000);

    const avatarInput = await send('Runtime.evaluate', {
      expression: 'document.getElementById("avatar-upload")',
      returnByValue: false
    });
    // 导入的夹具已带内嵌头像，先记录上传前各稿件头像键的值，用于定位“刚被换掉”的那一份
    const avatarKeysBefore = await evaluate(`(() => {
      const keys = Object.keys(localStorage).filter((key) => key.startsWith('resumecraft.avatar.'));
      const map = {};
      keys.forEach((key) => { map[key] = (localStorage.getItem(key) || '').length; });
      return map;
    })()`);
    await send('DOM.setFileInputFiles', {
      files: [join(projectRoot, 'test-img', '2-极简黑白灰-第1页.png')],
      objectId: avatarInput.result.objectId
    });
    await waitUntil(`(() => {
      const preview = document.getElementById('avatar-preview');
      return preview && !preview.classList.contains('hidden') &&
        (preview.getAttribute('src') || '').startsWith('data:image/jpeg');
    })()`, 5000);
    await waitUntil(`(() => {
      const before = ${JSON.stringify(avatarKeysBefore)};
      return Object.keys(localStorage)
        .filter((key) => key.startsWith('resumecraft.avatar.'))
        .some((key) => !(key in before) || String((localStorage.getItem(key) || '').length) !== String(before[key]));
    })()`, 8000);

    const separated = await evaluate(`(() => {
      const before = ${JSON.stringify(avatarKeysBefore)};
      const keys = Object.keys(localStorage).filter((key) => key.startsWith('resumecraft.avatar.'));
      const candidates = keys.filter((key) => !(key in before) || String((localStorage.getItem(key) || '').length) !== String(before[key]));
      const key = candidates[0] || '';
      const id = key.slice('resumecraft.avatar.'.length);
      const stored = JSON.parse(localStorage.getItem('resumecraft.workspace.v2') || '{}');
      const manuscript = (stored.manuscripts || []).find((item) => item.id === id) || {};
      return {
        id: id,
        avatarKeys: keys.length,
        storedAvatar: key ? (localStorage.getItem(key) || '') : '',
        snapshotAvatar: manuscript.data && manuscript.data.avatar ? manuscript.data.avatar : ''
      };
    })()`);
    expect(Boolean(separated.id), '应有一份稿件的头像键被写入/更新');
    expect(separated.storedAvatar.startsWith('data:image/jpeg'), '独立头像键应存 dataURL');
    expect(separated.snapshotAvatar === '', '快照内的头像应为空（分离存储）');

    const downloadDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-avatar-export-')));
    await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: downloadDir, eventsEnabled: true });
    await evaluate(`document.getElementById('save-draft-btn').click()`);
    let exported = null;
    for (let attempt = 0; attempt < 60 && !exported; attempt += 1) {
      await sleep(100);
      const files = readdirSync(downloadDir).filter((name) => name.endsWith('.json'));
      if (files.length) exported = JSON.parse(readFileSync(join(downloadDir, files[0]), 'utf8'));
    }
    try { rmSync(downloadDir, { recursive: true, force: true }); } catch {}
    expect(Boolean(exported), '导出 JSON 未生成');
    const exportedManuscript = (exported.manuscripts || []).find((item) => item.id === separated.id) || {};
    expect(
      String(exportedManuscript.data && exportedManuscript.data.avatar || '').startsWith('data:image/jpeg'),
      '导出 JSON 中头像应完整保留'
    );

    await evaluate(`document.getElementById('autosave-toggle').click()`);
    await waitUntil(`document.getElementById('confirm-modal') && !document.getElementById('confirm-modal').classList.contains('hidden')`, 3000);
    await evaluate(`document.getElementById('confirm-ok-btn').click()`);
    await waitUntil(`document.getElementById('confirm-modal').classList.contains('hidden') && document.getElementById('autosave-toggle').checked === false`, 3000);
    const cleaned = await evaluate(`(() => ({
      avatarKeys: Object.keys(localStorage).filter((key) => key.startsWith('resumecraft.avatar.')).length,
      snapshot: localStorage.getItem('resumecraft.workspace.v2')
    }))()`);
    expect(cleaned.avatarKeys === 0, `关闭自动保存后应清空头像键，实际剩 ${cleaned.avatarKeys} 个`);
    expect(cleaned.snapshot === null, '关闭自动保存后应删除快照');
    return '头像键分离存储 → 导出 JSON 完整携带 → 关自动保存全部清除';
  });

  async function importWorkspace(filePath, expectedCount) {
    await evaluate(`document.getElementById('import-draft-btn').click()`);
    await sleep(120);
    const input = await send('Runtime.evaluate', {
      expression: 'document.getElementById("draft-file-input")',
      returnByValue: false
    });
    await send('DOM.setFileInputFiles', { files: [filePath], objectId: input.result.objectId });
    await waitUntil(
      `document.getElementById('import-summary-title') && document.getElementById('import-summary-title').textContent.includes('${expectedCount}')`,
      3000
    );
    await evaluate(`(() => {
      const overwrite = document.querySelector('input[name="import-mode"][value="overwrite"]');
      if (overwrite) overwrite.click();
    })()`);
    await evaluate(`document.getElementById('import-confirm-btn').click()`);
    await waitUntil(
      `document.querySelectorAll('.manuscript-item').length === ${expectedCount} && document.getElementById('page-total').textContent !== '0'`,
      6000
    );
    await sleep(200);
  }

  await test('导入 v2 整包恢复 activeId', async () => {
    await importWorkspace(join(testsDir, 'fixtures', 'locator-activeid-workspace.json'), 2);
    const info = await evaluate(`(() => {
      const activeItem = document.querySelector('.manuscript-item.is-active .manuscript-name');
      return {
        activeName: document.getElementById('editor-manuscript-name').textContent.trim(),
        activeRail: activeItem ? activeItem.textContent.trim() : '',
        order: Array.from(document.querySelectorAll('.manuscript-item .manuscript-name')).map((el) => el.textContent.trim())
      };
    })()`);
    expect(info.activeName === '导入定位-第二份', `导入后应打开导出时正在编辑的第二份，实际为 ${info.activeName}`);
    expect(info.activeRail === '导入定位-第二份', `左栏高亮应同步第二份，实际为 ${info.activeRail}`);
    expect(
      info.order.length === 2 && info.order[0] === '导入定位-第一份' && info.order[1] === '导入定位-第二份',
      '导入顺序应保持导出顺序'
    );
    return `activeId 恢复为「${info.activeName}」（第 2 份），顺序保持`;
  });

  await test('重复文本荣誉/证书按条目索引定位', async () => {
    await importWorkspace(join(testsDir, 'fixtures', 'locator-duplicates-workspace.json'), 1);
    await call('gotoPage', 1);
    const honor = await call('clickBlock', { id: 'honors:2' });
    expect(includes(honor.activeClass, 'honor-input'), '应聚焦荣誉输入框');
    expect(honor.activeValue === '优秀员工', '应命中「优秀员工」输入框');
    const honorIndex = await evaluate(`Array.from(document.querySelectorAll('#form-panel .honor-input')).indexOf(document.activeElement)`);
    expect(honorIndex === 2, `第 3 个相同荣誉应聚焦第 3 个输入框，实际第 ${honorIndex + 1} 个`);

    const cert = await call('clickBlock', { id: 'certificates:1' });
    expect(includes(cert.activeClass, 'cert-input'), '应聚焦证书输入框');
    expect(cert.activeValue === 'CET-6', '应命中「CET-6」输入框');
    const certIndex = await evaluate(`Array.from(document.querySelectorAll('#form-panel .cert-input')).indexOf(document.activeElement)`);
    expect(certIndex === 1, `第 2 个相同证书应聚焦第 2 个输入框，实际第 ${certIndex + 1} 个`);
    return '相同文本的第 3 个荣誉与第 2 个证书均命中各自输入框';
  });

  await test('无 JavaScript 异常', async () => {
    expect(runtimeExceptions.length === 0, `捕获到 ${runtimeExceptions.length} 个异常：${runtimeExceptions[0] || ''}`);
    return '0 个运行时异常';
  });
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`ERROR ${message}`);
  process.exitCode = 1;
} finally {
  if (socket) {
    try { socket.close(); } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore', timeout: 5000 });
  await sleep(200);
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
}

const failed = results.filter((item) => !item.passed).length;
console.log('');
console.log(`${failed === 0 ? 'PASS' : 'FAIL'}  ${results.length - failed}/${results.length} locator tests`);
if (failed > 0 && !process.exitCode) process.exitCode = 1;
if (results.length === 0 && !process.exitCode) process.exitCode = 1;
process.exit(process.exitCode || 0);
