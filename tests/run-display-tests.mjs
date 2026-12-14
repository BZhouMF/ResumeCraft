// C2 端到端回归：投递显示开关（照片 / 年龄 / 政治面貌 / 籍贯出生民族 + 可选板块）
// 运行：node tests/run-display-tests.mjs
// 覆盖：表单顶部入口、五项个人信息独立隐藏、国际投递预设、预览即时生效、
//       执业资质 / 学术成果 / 科研基金与会议 / 转行补充 / 校园经历 / 荣誉奖项 / 自我评价 / 推荐人八项板块开关、
//       每份稿件各自保存、导出 JSON 带 display、旧稿缺省默认全显示、中英文案。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const fixturePath = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const screenshotDir = join(projectRoot, 'test-img', '投递显示');
mkdirSync(screenshotDir, { recursive: true });
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-display-tests-')));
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

const firstScroll = JSON.parse(readFileSync(fixturePath, 'utf8')).manuscripts[0];
let AGE_TEXT = String(firstScroll.data.age) + ' 岁';
let PARTY_TEXT = String(firstScroll.data.politicalStatus);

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
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1500,
    height: 1200,
    deviceScaleFactor: 1,
    mobile: false
  });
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

  // 通用工具：等预览结束、读取 profile 块、切换稿件
    await evaluate(`window.__displayRenderCount = 0;
    (function () {
      var original = window.ResumeLayout.renderResume;
      window.ResumeLayout.renderResume = function () {
        window.__displayRenderCount += 1;
        return original.apply(this, arguments);
      };
    })();
    window.__displayWait = function () {
      return new Promise(function (res) {
        var started = Date.now();
        (function check() {
          var stage = document.getElementById('preview-stage');
          var canvas = document.getElementById('preview-canvas');
          if (window.__displayRenderCount > 0 && stage && !stage.classList.contains('is-rendering') &&
              canvas && canvas.children.length) {
            setTimeout(res, 100);
            return;
          }
          if (Date.now() - started > 8000) { res(); return; }
          setTimeout(check, 30);
        })();
      });
    };
    window.__displayProfile = function () {
      var block = document.querySelector('#preview-canvas .resume-block[data-resume-section="profile"]');
      if (!block) return null;
      return {
        images: block.querySelectorAll('img').length,
        icons: block.querySelectorAll('.fa-user').length,
        text: block.textContent.replace(/\\s+/g, ' ').trim()
      };
    };
    window.__displaySwitchTo = function (name) {
      return new Promise(function (res) {
        var items = Array.from(document.querySelectorAll('.manuscript-item'));
        var item = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() === name; })[0];
        if (!item) { res(false); return; }
        window.__displayRenderCount = 0;
        item.click();
        window.__displayWait().then(function () { res(true); });
      });
    };
    window.__displaySectionState = function () {
      var canvas = document.getElementById('preview-canvas');
      if (!canvas) return null;
      var text = canvas.textContent.replace(/\\s+/g, ' ').trim();
      return {
        summary: document.getElementById('display-summary').textContent.trim(),
        qualifications: Boolean(canvas.querySelector('[data-resume-group^="qualifications:"]')),
        academic: Boolean(canvas.querySelector('[data-resume-section="papers"], [data-resume-section="patents"], [data-resume-section="copyrights"]')),
        research: Boolean(canvas.querySelector('[data-resume-section="research"]')),
        transition: Boolean(canvas.querySelector('[data-resume-section="transition"]')),
        campus: Boolean(canvas.querySelector('[data-resume-section="campus"]')),
        honors: Boolean(canvas.querySelector('[data-resume-section="honors"]')),
        selfIntro: Boolean(canvas.querySelector('[data-resume-section="selfIntro"]')),
        referees: Boolean(canvas.querySelector('[data-resume-section="referees"]')),
        certificates: Boolean(canvas.querySelector('[data-resume-section="certificates"]')),
        hasCertificateText: text.indexOf('大学英语六级') !== -1,
        checks: ['display-section-qualifications', 'display-section-academic', 'display-section-research', 'display-section-transition', 'display-section-campus', 'display-section-honors', 'display-section-self-intro', 'display-section-referees'].map(function (id) {
          var box = document.getElementById(id);
          return box ? box.checked : null;
        })
      };
    };
    window.__displayProbe = async function (sections) {
      var data = {
        fullname: '显示测试',
        jobIntention: '前端工程师',
        phone: '13800138000',
        email: 'display@example.com',
        education: [{ school: '测试大学', major: '计算机', start: '2022-09', end: '2026-06' }],
        experience: [{ company: '测试公司', position: '实习生', start: '2025-06', end: '2025-09', description: '负责组件开发。' }],
        projects: [{ name: '测试项目', role: '开发', description: '完成页面。' }],
        campus: [{ name: '学生会', role: '干事', start: '2023-09', end: '2024-06', description: '组织活动。' }],
        research: [{ kind: 'grant', name: '测试基金', role: '主持人', organization: '测试基金委' }],
        papers: [{ title: '测试论文', journal: '测试会议', date: '2025-01', authorOrder: '第一作者' }],
        patents: [{ name: '测试专利', number: 'CN2025000001', date: '2025-01', type: '发明', status: '授权' }],
        copyrights: [{ name: '测试软件', number: '2025SR000001', date: '2025-01' }],
        qualifications: [{ name: '医师执业证书', title: '主治医师', number: '1101', issuer: '卫健委', validFrom: '2021-07', validUntil: '2026-07', scope: '内科' }],
        transitionSkills: ['测试技能'],
        trainings: [{ name: '测试培训', provider: '测试机构', start: '2024-01', end: '2024-03' }],
        careerGap: '测试空窗。',
        referees: [{ name: '推荐人测试', title: '技术总监', organization: '测试公司', relationship: '前上级' }],
        honors: '校级奖学金',
        certificates: '大学英语六级（CET-6）',
        selfIntro: '认真负责。',
        display: { avatar: true, age: true, politicalStatus: true, sections: sections }
      };
      var result = await window.ResumeLayout.renderResume({ data: data, templateId: '1', options: { lang: 'zh' } });
      var host = document.createElement('div');
      result.pages.forEach(function (page) { host.appendChild(page.cloneNode(true)); });
      var text = host.textContent.replace(/\\s+/g, ' ').trim();
      return {
        pages: result.pages.length,
        qualifications: Boolean(host.querySelector('[data-resume-group^="qualifications:"]')),
        academic: Boolean(host.querySelector('[data-resume-section="papers"], [data-resume-section="patents"], [data-resume-section="copyrights"]')),
        research: Boolean(host.querySelector('[data-resume-section="research"]')),
        transition: Boolean(host.querySelector('[data-resume-section="transition"]')),
        campus: Boolean(host.querySelector('[data-resume-section="campus"]')),
        honors: Boolean(host.querySelector('[data-resume-section="honors"]')),
        selfIntro: Boolean(host.querySelector('[data-resume-section="selfIntro"]')),
        referees: Boolean(host.querySelector('[data-resume-section="referees"]')),
        certificates: Boolean(host.querySelector('[data-resume-section="certificates"]')),
        hasCertificateText: text.indexOf('大学英语六级') !== -1
      };
    };
    true`, false);

  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  AGE_TEXT = await evaluate(`document.getElementById('age').value.trim() + ' 岁'`, false);
  PARTY_TEXT = await evaluate(`document.getElementById('political-status').value.trim()`, false);

  // 入口与初始状态
  const initial = await evaluate(`({
    hasButton: Boolean(document.getElementById('display-settings-btn')),
    popoverHidden: document.getElementById('display-popover').classList.contains('hidden'),
    summary: document.getElementById('display-summary').textContent.trim(),
    checks: ['display-avatar', 'display-age', 'display-political', 'display-civil-service'].map(function (id) { return document.getElementById(id).checked; }),
    sectionChecks: ['display-section-qualifications', 'display-section-academic', 'display-section-research', 'display-section-transition', 'display-section-campus', 'display-section-honors', 'display-section-self-intro', 'display-section-referees'].map(function (id) { return document.getElementById(id).checked; }),
    defaults: window.ResumeLayout.normalizeResumeData({ fullname: '旧稿' }).display
  })`, false);
  record('表单顶部有「投递显示」入口', initial.hasButton, '');
  record('默认四项个人信息全显示且面板收起', initial.popoverHidden && initial.summary === '全部显示' &&
    initial.checks.length === 4 && initial.checks.every(Boolean), initial.summary + ' / ' + initial.checks.join(','));
  record('默认八个可选板块全显示', initial.sectionChecks.length === 8 &&
    initial.sectionChecks.every(Boolean), initial.sectionChecks.join(','));
  record('旧稿缺少 display 时默认全显示', initial.defaults.avatar === true &&
    initial.defaults.age === true && initial.defaults.politicalStatus === true &&
    initial.defaults.civilService === true &&
    Object.keys(initial.defaults.sections).every(function (key) { return initial.defaults.sections[key] === true; }),
    JSON.stringify(initial.defaults));

  // 展开 / 收起
  await evaluate(`document.getElementById('display-settings-btn').click(); true`, false);
  await sleep(120);
  const opened = await evaluate(`!document.getElementById('display-popover').classList.contains('hidden')`, false);
  record('点击按钮展开显示设置面板', opened, '');
  await evaluate(`document.getElementById('display-settings-btn').click(); true`, false);
  await sleep(120);
  const closed = await evaluate(`document.getElementById('display-popover').classList.contains('hidden')`, false);
  record('再次点击收起面板', closed, '');

  // 全关
  await evaluate(`window.__displayRenderCount = 0; true`, false);
  await evaluate(`(() => {
    ['display-avatar', 'display-age', 'display-political'].forEach(function (id) {
      var box = document.getElementById(id);
      box.checked = false;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__displayWait()`, true);
  const hiddenState = await evaluate(`({
    profile: window.__displayProfile(),
    text: document.getElementById('preview-canvas').textContent,
    summary: document.getElementById('display-summary').textContent.trim()
  })`, false);
  record('隐藏照片后个人信息块不残留头像与占位', hiddenState.profile && hiddenState.profile.images === 0 &&
    hiddenState.profile.icons === 0 && hiddenState.profile.text.indexOf('+') === -1,
    JSON.stringify(hiddenState.profile));
  record('隐藏年龄与政治面貌后预览不再出现', hiddenState.text.indexOf(AGE_TEXT) === -1 &&
    hiddenState.text.indexOf(PARTY_TEXT) === -1,
    hiddenState.text.slice(0, 120));
  record('摘要显示已隐藏 3 项', hiddenState.summary === '已隐藏 3 项', hiddenState.summary);

  // 只勾回照片
  await evaluate(`window.__displayRenderCount = 0; true`, false);
  await evaluate(`(() => {
    var box = document.getElementById('display-avatar');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await evaluate(`window.__displayWait()`, true);
  const photoBack = await evaluate(`({
    profile: window.__displayProfile(),
    text: document.getElementById('preview-canvas').textContent
  })`, false);
  record('只勾回照片时头像恢复、年龄与面貌仍隐藏', photoBack.profile && photoBack.profile.images > 0 &&
    photoBack.text.indexOf(AGE_TEXT) === -1 &&
    photoBack.text.indexOf(PARTY_TEXT) === -1,
    'img=' + (photoBack.profile ? photoBack.profile.images : 'null'));

  // 国际投递预设
  await evaluate(`window.__displayRenderCount = 0; true`, false);
  await evaluate(`document.getElementById('display-intl-btn').click(); true`, false);
  await evaluate(`window.__displayWait()`, true);
  const intlState = await evaluate(`({
    checks: ['display-avatar', 'display-age', 'display-political', 'display-civil-service', 'display-section-referees'].map(function (id) { return document.getElementById(id).checked; }),
    profile: window.__displayProfile(),
    text: document.getElementById('preview-canvas').textContent,
    summary: document.getElementById('display-summary').textContent.trim()
  })`, false);
  record('「国际投递」一键关闭四项个人信息与推荐人', intlState.checks.length === 5 && intlState.checks.every(function (checked) { return !checked; }) &&
    intlState.summary === '已隐藏 5 项', intlState.checks.join(',') + ' / ' + intlState.summary);
  record('国际投递后预览同步隐藏', intlState.profile.images === 0 &&
    intlState.text.indexOf(AGE_TEXT) === -1 &&
    intlState.text.indexOf(PARTY_TEXT) === -1, '');

  // 每份稿件独立：切到另一份再切回
  const otherName = await evaluate(`(function () {
    var current = document.getElementById('editor-manuscript-name').textContent.trim();
    var items = Array.from(document.querySelectorAll('.manuscript-item'));
    var other = items.filter(function (el) { return el.querySelector('.manuscript-name').textContent.trim() !== current; })[0];
    return other ? other.querySelector('.manuscript-name').textContent.trim() : '';
  })()`, false);
  const switched = await evaluate(`window.__displaySwitchTo(${JSON.stringify(otherName)})`, true);
  const otherChecks = await evaluate(`['display-avatar', 'display-age', 'display-political', 'display-civil-service', 'display-section-referees'].map(function (id) { return document.getElementById(id).checked; })`, false);
  record('另一份稿件默认五项全显示（状态不串稿）', switched && otherChecks.every(Boolean), otherName + ' / ' + otherChecks.join(','));
  await evaluate(`window.__displaySwitchTo(${JSON.stringify(activeName)})`, true);
  const backChecks = await evaluate(`['display-avatar', 'display-age', 'display-political', 'display-civil-service', 'display-section-referees'].map(function (id) { return document.getElementById(id).checked; })`, false);
  record('切回原稿件恢复隐藏状态', backChecks.every(function (checked) { return !checked; }), backChecks.join(','));

  // 导出 JSON 携带 display
  await evaluate(`(function () {
    if (!window.__draftCaptureHooked) {
      window.__draftCaptureHooked = true;
      var original = URL.createObjectURL;
      URL.createObjectURL = function (blob) {
        try {
          if (blob && blob.type === 'application/json') blob.text().then(function (text) { window.__capturedDraft = text; });
        } catch (error) {}
        return original.call(URL, blob);
      };
    }
    window.__capturedDraft = null;
    document.getElementById('save-draft-btn').click();
    return true;
  })()`, false);
  await waitUntil(`Boolean(window.__capturedDraft)`, 8000);
  const draft = JSON.parse(await evaluate(`window.__capturedDraft`, false));
  const activeEntry = draft.manuscripts.filter((item) => item.name === activeName)[0];
  const otherEntry = draft.manuscripts.filter((item) => item.name === otherName)[0];
  record('导出 JSON 保存当前稿的 display', Boolean(activeEntry) &&
    activeEntry.data.display.avatar === false &&
    activeEntry.data.display.age === false &&
    activeEntry.data.display.politicalStatus === false &&
    activeEntry.data.display.civilService === false &&
    activeEntry.data.display.sections.referees === false,
    JSON.stringify(activeEntry && activeEntry.data.display));
  record('导出 JSON 中其他稿仍为全显示', Boolean(otherEntry) && otherEntry.data.display.avatar === true &&
    otherEntry.data.display.age === true && otherEntry.data.display.politicalStatus === true &&
    otherEntry.data.display.civilService === true && otherEntry.data.display.sections.referees === true,
    JSON.stringify(otherEntry && otherEntry.data.display));

  // ---------- 可选板块：执业资质 / 学术成果 / 校园经历 / 荣誉奖项 / 自我评价 ----------
  const sectionTarget = otherName;
  const switchedToSection = await evaluate(`window.__displaySwitchTo(${JSON.stringify(sectionTarget)})`, true);
  record('切到含全部可选板块的长稿', switchedToSection, sectionTarget);
  await evaluate(`(function () {
    var panel = document.getElementById('display-popover');
    if (panel.classList.contains('hidden')) document.getElementById('display-settings-btn').click();
    document.getElementById('form-scroll').scrollTop = 0;
    document.getElementById('toast').classList.remove('show');
    return !panel.classList.contains('hidden');
  })()`, false);
  await sleep(300);

  const allOn = await evaluate(`window.__displaySectionState()`, false);
  record('长稿当前页显示资质、荣誉与自评', allOn && allOn.qualifications && allOn.honors &&
    allOn.selfIntro && allOn.certificates && allOn.hasCertificateText, JSON.stringify(allOn));

  const probes = await evaluate(`(async function () {
    var base = { qualifications: true, academic: true, research: true, transition: true, campus: true, honors: true, selfIntro: true, referees: true };
    function withOne(key, value) {
      var copy = Object.assign({}, base);
      copy[key] = value;
      return copy;
    }
    return {
      all: await window.__displayProbe(base),
      noQual: await window.__displayProbe(withOne('qualifications', false)),
      noAcademic: await window.__displayProbe(withOne('academic', false)),
      noResearch: await window.__displayProbe(withOne('research', false)),
      noTransition: await window.__displayProbe(withOne('transition', false)),
      noCampus: await window.__displayProbe(withOne('campus', false)),
      noHonors: await window.__displayProbe(withOne('honors', false)),
      noSelf: await window.__displayProbe(withOne('selfIntro', false)),
      noReferees: await window.__displayProbe(withOne('referees', false)),
      none: await window.__displayProbe({ qualifications: false, academic: false, research: false, transition: false, campus: false, honors: false, selfIntro: false, referees: false })
    };
  })()`, true);
  record('排版层默认八项全部渲染', probes.all.qualifications && probes.all.academic &&
    probes.all.research && probes.all.transition && probes.all.campus && probes.all.honors && probes.all.selfIntro && probes.all.referees && probes.all.certificates &&
    probes.all.hasCertificateText, JSON.stringify(probes.all));
  record('关闭执业资质只移除资质、保留普通证书', !probes.noQual.qualifications &&
    probes.noQual.certificates && probes.noQual.hasCertificateText, JSON.stringify(probes.noQual));
  record('关闭学术成果移除论文/专利/著作权', !probes.noAcademic.academic &&
    probes.noAcademic.qualifications && probes.noAcademic.honors, JSON.stringify(probes.noAcademic));
  record('关闭科研基金与会议只移除该板块', !probes.noResearch.research &&
    probes.noResearch.campus && probes.noResearch.qualifications, JSON.stringify(probes.noResearch));
  record('关闭转行补充只移除该板块', !probes.noTransition.transition &&
    probes.noTransition.campus && probes.noTransition.qualifications, JSON.stringify(probes.noTransition));
  record('关闭校园经历只移除校园板块', !probes.noCampus.campus &&
    probes.noCampus.honors && probes.noCampus.selfIntro, JSON.stringify(probes.noCampus));
  record('关闭荣誉奖项只移除荣誉板块', !probes.noHonors.honors &&
    probes.noHonors.campus && probes.noHonors.selfIntro, JSON.stringify(probes.noHonors));
  record('关闭自我评价只移除自评板块', !probes.noSelf.selfIntro &&
    probes.noSelf.honors && probes.noSelf.campus, JSON.stringify(probes.noSelf));
  record('关闭推荐人只移除推荐人板块', !probes.noReferees.referees &&
    probes.noReferees.honors && probes.noReferees.selfIntro && probes.noReferees.certificates, JSON.stringify(probes.noReferees));
  record('八项全关后内容全部消失、证书仍保留', !probes.none.qualifications &&
    !probes.none.academic && !probes.none.research && !probes.none.transition && !probes.none.campus && !probes.none.honors && !probes.none.selfIntro && !probes.none.referees &&
    probes.none.certificates && probes.none.hasCertificateText, JSON.stringify(probes.none));

  const shotOn = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  writeFileSync(join(screenshotDir, '01-板块开关-全显示.png'), Buffer.from(shotOn.data, 'base64'));

  await evaluate(`window.__displayRenderCount = 0; true`, false);
  await evaluate(`(() => {
    ['display-section-qualifications', 'display-section-academic', 'display-section-research', 'display-section-transition', 'display-section-campus', 'display-section-honors', 'display-section-self-intro', 'display-section-referees'].forEach(function (id) {
      var box = document.getElementById(id);
      box.checked = false;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__displayWait()`, true);
  await sleep(180);
  const allOff = await evaluate(`window.__displaySectionState()`, false);
  record('隐藏八项后当前页资质、荣誉、自评与推荐人不出现', allOff &&
    !allOff.qualifications && !allOff.honors && !allOff.selfIntro && !allOff.referees,
    JSON.stringify(allOff));
  record('只隐藏执业资质时普通证书仍保留', allOff && allOff.certificates && allOff.hasCertificateText,
    JSON.stringify({ certificates: allOff && allOff.certificates, text: allOff && allOff.hasCertificateText }));
  record('摘要累计八项板块隐藏', allOff && allOff.summary === '已隐藏 8 项', allOff && allOff.summary);

  await evaluate(`document.getElementById('toast').classList.remove('show'); true`, false);
  const shotOff = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  writeFileSync(join(screenshotDir, '02-板块开关-隐藏后.png'), Buffer.from(shotOff.data, 'base64'));

  // 每份稿件独立：切到短稿应回到全显示，再切回长稿恢复隐藏
  const switchedToOther = await evaluate(`window.__displaySwitchTo(${JSON.stringify(activeName)})`, true);
  await sleep(220);
  const otherSections = await evaluate(`window.__displaySectionState()`, false);
  record('另一份稿件的七项板块默认显示、推荐人保留自己稿件的关闭状态', switchedToOther &&
    otherSections && otherSections.checks.slice(0, 7).every(Boolean) && otherSections.checks[7] === false,
    JSON.stringify(otherSections && otherSections.checks));
  await evaluate(`window.__displaySwitchTo(${JSON.stringify(sectionTarget)})`, true);
  await sleep(220);
  const backOff = await evaluate(`window.__displaySectionState()`, false);
  record('切回长稿恢复八项隐藏状态', backOff && backOff.checks.every(function (checked) { return checked === false; }),
    JSON.stringify(backOff && backOff.checks));

  // 导出 JSON 携带 sections
  await evaluate(`window.__capturedDraft = null; document.getElementById('save-draft-btn').click(); true`, false);
  await waitUntil(`Boolean(window.__capturedDraft)`, 8000);
  const sectionDraft = JSON.parse(await evaluate(`window.__capturedDraft`, false));
  const sectionEntry = sectionDraft.manuscripts.filter((item) => item.name === sectionTarget)[0];
  record('导出 JSON 保存 sections 八项 false', Boolean(sectionEntry) &&
    sectionEntry.data.display.sections &&
    Object.keys(sectionEntry.data.display.sections).length === 8 &&
    Object.keys(sectionEntry.data.display.sections).every(function (key) { return sectionEntry.data.display.sections[key] === false; }),
    JSON.stringify(sectionEntry && sectionEntry.data.display.sections));

  // 单项恢复
  await evaluate(`window.__displayRenderCount = 0; (function () {
    var box = document.getElementById('display-section-honors');
    box.checked = true;
    box.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  })()`, false);
  await evaluate(`window.__displayWait()`, true);
  await sleep(150);
  const honorsBack = await evaluate(`window.__displaySectionState()`, false);
  record('只勾回荣誉时荣誉出现、其他板块仍隐藏', honorsBack && honorsBack.honors &&
    !honorsBack.qualifications && !honorsBack.academic && !honorsBack.transition && !honorsBack.campus && !honorsBack.selfIntro &&
    honorsBack.summary === '已隐藏 7 项', JSON.stringify(honorsBack));

  await evaluate(`window.__displayRenderCount = 0; (function () {
    ['display-section-qualifications', 'display-section-academic', 'display-section-research', 'display-section-transition', 'display-section-campus', 'display-section-honors', 'display-section-self-intro', 'display-section-referees'].forEach(function (id) {
      var box = document.getElementById(id);
      box.checked = true;
      box.dispatchEvent(new Event('change', { bubbles: true }));
    });
    return true;
  })()`, false);
  await evaluate(`window.__displayWait()`, true);
  await sleep(150);
  const restored = await evaluate(`window.__displaySectionState()`, false);
  record('八项全部勾回后开关恢复全显示', restored && restored.qualifications &&
    restored.honors && restored.selfIntro && restored.summary === '全部显示' &&
    restored.checks.every(Boolean),
    JSON.stringify(restored));

  // 中英文标签：走真实设置弹窗语言切换，让动态摘要也一起刷新
  await evaluate(`document.getElementById('settings-btn').click(); true`, false);
  await sleep(220);
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(500);
  const englishLabels = await evaluate(`({
    checks: Array.from(document.querySelectorAll('#display-popover .display-check')).map(function (el) {
      var label = el.closest('label');
      return label ? label.textContent.replace(/\\s+/g, ' ').trim() : '';
    }),
    summary: document.getElementById('display-summary').textContent.trim()
  })`, false);
  record('英文界面可选板块与开关标签同步翻译', englishLabels.checks.indexOf('Professional licenses') !== -1 &&
    englishLabels.checks.indexOf('Academic output') !== -1 &&
    englishLabels.checks.indexOf('Research funding & conferences') !== -1 &&
    englishLabels.checks.indexOf('Campus') !== -1 &&
    englishLabels.checks.indexOf('Honors') !== -1 &&
    englishLabels.checks.indexOf('Summary') !== -1 &&
    englishLabels.checks.indexOf('References') !== -1 &&
    englishLabels.summary === 'All shown', JSON.stringify(englishLabels));
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(350);
  await evaluate(`document.querySelector('#settings-modal [data-close="settings-modal"]').click(); true`, false);
  await sleep(150);

  record('无 JavaScript 异常', consoleErrors.length === 0, consoleErrors.join(' | '));

  const failed = results.filter((item) => !item.ok).length;
  console.log(`\n${results.length - failed}/${results.length} display tests`);
  process.exitCode = failed ? 1 : 0;
} catch (error) {
  console.error('FAILED:', error.message);
  console.log(consoleErrors.join('\n'));
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(process.exitCode || 0);
}
