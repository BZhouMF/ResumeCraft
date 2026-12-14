import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-layout-tests-')));
const port = 10000 + Math.floor(Math.random() * 50000);
const chrome = spawn(chromePath, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--allow-file-access-from-files',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profileDir}`,
  'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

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

try {
  const targets = await getJson('/json');
  const pageTarget = targets.find((target) => target.type === 'page');
  if (!pageTarget) throw new Error('Chrome page target was not found');

  const socket = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  let id = 0;
  const pending = new Map();
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const callback = pending.get(message.id);
    if (!callback) return;
    pending.delete(message.id);
    message.error ? callback.reject(message.error) : callback.resolve(message.result);
  });

  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const messageId = ++id;
    pending.set(messageId, { resolve, reject });
    socket.send(JSON.stringify({ id: messageId, method, params }));
  });

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1400,
    height: 1600,
    deviceScaleFactor: 1,
    mobile: false
  });
  await send('Page.navigate', {
    url: pathToFileURL(join(projectRoot, 'tests', 'layout-tests.html')).href
  });

  let result;
  for (let attempt = 0; attempt < 300; attempt += 1) {
    await sleep(100);
    const evaluated = await send('Runtime.evaluate', {
      expression: 'window.__resumeTestResult || null',
      returnByValue: true
    });
    result = evaluated.result.value;
    if (result) break;
  }

  if (!result) throw new Error('Tests did not finish within 30 seconds');

  console.log(
    result.failed === 0
      ? `PASS ${result.total - result.failed}/${result.total}`
      : `FAIL ${result.failed}/${result.total}`
  );
  for (const item of result.results) {
    console.log(`${item.passed ? 'PASS' : 'FAIL'}  ${item.name}: ${item.detail}`);
  }
  for (const fixture of result.fixtures || []) {
    console.log(
      `INFO  ${fixture.name}: ${fixture.pages} pages, ` +
      `${fixture.stats.mainBlocks} main blocks, ` +
      `${fixture.stats.sidebarBlocks} sidebar blocks, ` +
      `${fixture.stats.sidebarOverflowBlocks} sidebar overflow, ` +
      `${Math.round(fixture.stats.durationMs)}ms`
    );
  }

  if (process.argv.includes('--diagnose-long')) {
    const diagnosis = await send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const card = document.querySelector('[data-fixture="longDescription"]');
        if (!card) return { error: 'longDescription card not found' };
        return Array.from(card.querySelectorAll('.page-frame')).map((frame) => {
          const page = frame.querySelector('.resume-page');
          const slots = Array.from(page.querySelectorAll('[data-slot]')).map((slot) => {
            const slotRect = slot.getBoundingClientRect();
            const blocks = Array.from(slot.querySelectorAll('.resume-block'));
            const last = blocks[blocks.length - 1];
            const lastRect = last ? last.getBoundingClientRect() : null;
            return {
              slot: slot.dataset.slot,
              clientHeight: slot.clientHeight,
              scrollHeight: slot.scrollHeight,
              slotBottom: Math.round(slotRect.bottom),
              lastBottom: lastRect ? Math.round(lastRect.bottom) : null,
              lastText: last ? last.textContent.replace(/\\s+/g, ' ').trim().slice(-80) : ''
            };
          });
          return {
            page: page.dataset.pageNum,
            clientHeight: page.clientHeight,
            scrollHeight: page.scrollHeight,
            container: page.firstElementChild ? {
              display: getComputedStyle(page.firstElementChild).display,
              height: Math.round(page.firstElementChild.getBoundingClientRect().height),
              scrollHeight: page.firstElementChild.scrollHeight
            } : null,
            header: page.querySelector('header') ? Math.round(page.querySelector('header').getBoundingClientRect().height) : 0,
            footer: page.querySelector('footer') ? Math.round(page.querySelector('footer').getBoundingClientRect().height) : 0,
            main: page.querySelector('.resume-main') ? {
              height: Math.round(page.querySelector('.resume-main').getBoundingClientRect().height),
              flexGrow: getComputedStyle(page.querySelector('.resume-main')).flexGrow,
              marginTop: getComputedStyle(page.querySelector('.resume-main')).marginTop,
              marginBottom: getComputedStyle(page.querySelector('.resume-main')).marginBottom
            } : null,
            slots
          };
        });
      })()`
    });
    console.log('DIAGNOSTIC ' + JSON.stringify(diagnosis.result.value));
  }

  const screenshotArgument = process.argv.find((argument) => argument.startsWith('--screenshot='));
  if (screenshotArgument) {
    const fixtureArgument = process.argv.find((argument) => argument.startsWith('--screenshot-fixture='));
    if (fixtureArgument) {
      await send('Runtime.evaluate', {
        expression: `document.querySelector('[data-fixture="${fixtureArgument.slice('--screenshot-fixture='.length)}"]')?.scrollIntoView({ block: 'start' })`
      });
    }
    await sleep(200);
    const screenshot = await send('Page.captureScreenshot', {
      format: 'png',
      fromSurface: true
    });
    const screenshotPath = screenshotArgument.slice('--screenshot='.length);
    writeFileSync(screenshotPath, Buffer.from(screenshot.data, 'base64'));
    console.log(`SCREENSHOT ${screenshotPath}`);
  }

  await send('Page.navigate', {
    url: pathToFileURL(join(projectRoot, 'jianli.html')).href
  });
  let appReady = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    await sleep(100);
    const ready = await send('Runtime.evaluate', {
      expression: 'document.body.dataset.appReady === "1" && Boolean(document.getElementById("welcome-create-btn"))',
      returnByValue: true
    });
    if (ready.result.value) {
      appReady = true;
      break;
    }
  }
  if (!appReady) throw new Error('主应用启动页未在 8 秒内就绪');

  const appSmoke = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      document.getElementById('welcome-create-btn').click();
      await new Promise((resolve) => setTimeout(resolve, 200));
      const nameInput = document.getElementById('manuscript-name-input');
      nameInput.value = '集成测试稿件';
      nameInput.dispatchEvent(new Event('input', { bubbles: true }));
      const template = document.querySelector('.create-card');
      if (!template) throw new Error('模板卡片不存在');
      template.click();
      document.getElementById('create-manuscript-confirm').click();

      for (let attempt = 0; attempt < 80; attempt += 1) {
        if (!document.getElementById('app-shell').classList.contains('hidden')) break;
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      const initialEducation = document.querySelectorAll('#education-container .education-item').length;
      const initialExperience = document.querySelectorAll('#experience-container .experience-item').length;
      if (initialEducation || initialExperience) {
        throw new Error('新建稿件不应预生成教育/工作条目');
      }
      const experienceButton = document.getElementById('add-experience');
      const experienceContainer = document.getElementById('experience-container');
      if (experienceButton.getBoundingClientRect().top < experienceContainer.getBoundingClientRect().bottom - 1) {
        throw new Error('添加经历按钮应在条目列表下方');
      }

      document.getElementById('fullname').value = '集成测试';
      document.getElementById('phone').value = '13800138000';
      document.getElementById('job-intention').value = '平台工程师';
      document.getElementById('add-experience').click();
      if (document.querySelectorAll('#experience-container .experience-item').length !== 1) {
        throw new Error('点击添加经历后应只生成一条空条目');
      }
      if (experienceButton.getBoundingClientRect().top < experienceContainer.getBoundingClientRect().bottom - 1) {
        throw new Error('添加经历按钮应保持在条目列表下方');
      }
      document.querySelector('.experience-company').value = '排版验证公司';
      document.querySelector('.experience-position').value = '工程师';
      document.querySelector('.experience-description').value =
        '这是一段用于验证主应用接入统一排版引擎的长文本。'.repeat(120);
      document.querySelector('.experience-description').dispatchEvent(new Event('input', { bubbles: true }));

      for (let attempt = 0; attempt < 100; attempt += 1) {
        const total = Number(document.getElementById('page-total').textContent || 0);
        const pages = document.querySelectorAll('#preview-canvas .resume-page');
        if (total > 0 && pages.length > 0) {
          const stage = document.getElementById('preview-stage');
          const zoomLabel = document.getElementById('zoom-reset-btn');
          const zoomIn = document.getElementById('zoom-in-btn');
          const fitWidth = Math.round(document.getElementById('preview-frame').getBoundingClientRect().width);
          for (let step = 0; step < 8 && zoomLabel.textContent.trim() !== '100%'; step += 1) {
            zoomIn.click();
            await new Promise((resolve) => setTimeout(resolve, 60));
          }
          await new Promise((resolve) => setTimeout(resolve, 120));
          const zoomedWidth = Math.round(document.getElementById('preview-frame').getBoundingClientRect().width);
          const zoomedLabel = zoomLabel.textContent.trim();
          const scrollable = stage.scrollWidth > stage.clientWidth;
          const zoomOutEnabled = !document.getElementById('zoom-out-btn').disabled;
          document.getElementById('zoom-out-btn').click();
          await new Promise((resolve) => setTimeout(resolve, 120));
          const zoomedOutWidth = Math.round(document.getElementById('preview-frame').getBoundingClientRect().width);
          const zoomedOutLabel = zoomLabel.textContent.trim();
          document.getElementById('zoom-reset-btn').click();
          await new Promise((resolve) => setTimeout(resolve, 160));
          const resetWidth = Math.round(document.getElementById('preview-frame').getBoundingClientRect().width);
          const zoom = {
            fitWidth,
            zoomedWidth,
            zoomedOutWidth,
            resetWidth,
            zoomedLabel,
            zoomedOutLabel,
            scrollable,
            zoomOutEnabled,
            zoomed: zoomedWidth > fitWidth,
            zoomOutWorks: zoomedOutWidth < zoomedWidth && zoomedOutLabel !== zoomedLabel,
            reset: Math.abs(resetWidth - fitWidth) <= 1 && document.getElementById('zoom-out-btn').disabled
          };

          document.getElementById('form-scroll').scrollTop = 0;
          document.getElementById('next-page-btn').click();
          await new Promise((resolve) => setTimeout(resolve, 180));
          const page2Blocks = Array.from(document.querySelectorAll('#preview-canvas .resume-page [data-resume-block]'))
            .filter((block) => block.getAttribute('data-resume-group') === 'experience:0');
          const locatorBlock = page2Blocks[0];
          const locatorLeaf = locatorBlock
            ? (Array.from(locatorBlock.querySelectorAll('*')).find((el) => !el.children.length && el.textContent.trim().length > 2) || locatorBlock)
            : null;
          if (locatorLeaf) locatorLeaf.click();
          await new Promise((resolve) => setTimeout(resolve, 420));
          const pageAfterBlockClick = document.getElementById('page-select').value;
          const activeClass = String(document.activeElement && document.activeElement.className || '');
          const formScrolled = document.getElementById('form-scroll').scrollTop > 0;
          const fullname = document.getElementById('fullname');
          fullname.focus();
          fullname.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
          await new Promise((resolve) => setTimeout(resolve, 260));
          const pageAfterFullnameFocus = document.getElementById('page-select').value;
          const locatorFlash = Boolean(document.querySelector('#preview-canvas .preview-locate-flash'));
          const locator = {
            page2Blocks: page2Blocks.length,
            pageAfterBlockClick,
            activeClass,
            formScrolled,
            pageAfterFullnameFocus,
            locatorFlash,
            passed: Boolean(locatorBlock) && pageAfterBlockClick === '2' && activeClass.includes('experience-') &&
              formScrolled && pageAfterFullnameFocus === '1' && locatorFlash
          };

          return {
            passed: total >= 2 && zoom.zoomed && zoom.zoomOutWorks && zoom.scrollable && zoom.zoomOutEnabled && zoom.reset && locator.passed,
            pages: total,
            textPresent: document.getElementById('preview-canvas').textContent.includes('排版验证公司'),
            zoom,
            locator
          };
        }
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
      throw new Error('主应用简历预览未生成');
    })()`
  });
  if (appSmoke.exceptionDetails || !appSmoke.result.value || !appSmoke.result.value.passed) {
    throw new Error('主应用集成测试失败: ' + JSON.stringify(appSmoke.exceptionDetails || appSmoke.result.value));
  }
  console.log(
    `PASS  main app integration: ${appSmoke.result.value.pages} pages, ` +
    `content ${appSmoke.result.value.textPresent ? 'present' : 'missing'}, ` +
    `zoom ${appSmoke.result.value.zoom.fitWidth}px -> ${appSmoke.result.value.zoom.zoomedWidth}px -> ${appSmoke.result.value.zoom.resetWidth}px` +
    `${appSmoke.result.value.zoom.scrollable ? ', scrollable' : ''}, ` +
    `locator ${appSmoke.result.value.locator.pageAfterBlockClick}->${appSmoke.result.value.locator.pageAfterFullnameFocus}`
  );

  // 界面语言：默认中文、设置内切英文、动态文案与新建条目同步、偏好持久化、可切回中文
  const langSmoke = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const txt = (selector) => ((document.querySelector(selector) || {}).textContent || '').replace(/\\s+/g, ' ').trim();
      const checks = [];

      const push = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: String(detail || '') });
      const closeSettings = () => {
        const buttons = document.querySelectorAll('#settings-modal [data-close="settings-modal"]');
        const target = buttons[buttons.length - 1];
        if (target) target.click();
        return buttons.length;
      };

      push('默认中文', window.ResumeI18n && window.ResumeI18n.getLang() === 'zh' && document.documentElement.lang === 'zh-CN',
        txt('.rail-title') + ' / ' + document.documentElement.lang);
      push('默认中文文案', txt('.rail-title').includes('稿件') && txt('#save-draft-btn') === '保存草稿' && txt('#avatar-label') === '头像',
        txt('.rail-title') + ' | ' + txt('#save-draft-btn') + ' | ' + txt('#avatar-label'));

      document.getElementById('settings-btn').click();
      await wait(240);
      document.querySelector('#settings-lang-switch [data-lang="en"]').click();
      await wait(900);
      push('设置内切英文', window.ResumeI18n.getLang() === 'en' && document.documentElement.lang === 'en' && localStorage.getItem('resumecraft.lang') === 'en',
        document.documentElement.lang + ' / ' + localStorage.getItem('resumecraft.lang'));
      const previewText = () => txt('#preview-canvas');
      push('外壳文案转英文', txt('.rail-title').includes('Manuscripts') && txt('#save-draft-btn') === 'Save draft' && txt('#editor-template-name') === 'Professional Sidebar',
        txt('.rail-title') + ' | ' + txt('#save-draft-btn') + ' | ' + txt('#editor-template-name'));
      push('表单文案转英文', txt('#avatar-label') === 'Photo' && (document.getElementById('fullname').getAttribute('placeholder') === 'Your full name'),
        txt('#avatar-label') + ' / ' + document.getElementById('fullname').getAttribute('placeholder'));
      const autosaveStateEn = document.getElementById('settings-autosave-state').textContent.trim();
      push('预览与设置文案转英文', txt('.preview-head .pane-title') === 'Live preview' && txt('.page-counter').startsWith('Page') &&
        (autosaveStateEn === 'On' || autosaveStateEn === 'Off') && txt('.settings-lang-copy strong') === 'Interface language',
        txt('.preview-head .pane-title') + ' / ' + txt('.page-counter') + ' / ' + autosaveStateEn);
      push('简历排版随界面语言转英文', previewText().includes('Experience') && !previewText().includes('实习工作经历'),
        previewText().slice(0, 160));
      push('英文简历正文保持用户原文', previewText().includes('排版验证公司'), previewText().slice(0, 160));

      push('英文后关闭设置弹窗', closeSettings() >= 2, document.getElementById('settings-modal').classList.contains('hidden'));
      await wait(200);
      const emptySections = ['education', 'projects', 'campus', 'papers', 'patents', 'copyrights', 'qualifications', 'research']
        .filter((name) => document.querySelectorAll('#' + name + '-container .' + ({ projects: 'project', papers: 'paper', patents: 'patent', copyrights: 'copyright', qualifications: 'qualification' }[name] || name) + '-item').length === 0);
      const experienceCount = document.querySelectorAll('#experience-container .experience-item').length;
      push('新建表单默认无空白条目', emptySections.length === 8 && experienceCount === 1, emptySections.join(',') + ' | experience=' + experienceCount);
      document.getElementById('add-education').click();
      await wait(220);
      const entryLabels = () => Array.from(document.querySelectorAll('#education-container .education-item'))
        .map((item) => item.querySelector('label').textContent.trim());
      push('新建条目用英文', entryLabels().includes('Start'), entryLabels().join(','));

      document.getElementById('settings-btn').click();
      await wait(220);
      document.querySelector('#settings-lang-switch [data-lang="zh"]').click();
      await wait(900);
      push('切回中文文案', window.ResumeI18n.getLang() === 'zh' && txt('.rail-title').includes('稿件') &&
        txt('#save-draft-btn') === '保存草稿' && txt('.page-counter').startsWith('第'),
        txt('.rail-title') + ' | ' + txt('#save-draft-btn') + ' | ' + txt('.page-counter'));
      push('简历排版同步切回中文', previewText().includes('实习工作经历') && !previewText().includes('Experience'),
        previewText().slice(0, 160));
      push('界面语言已合并、无独立简历语言控件', document.querySelectorAll('[data-resume-lang]').length === 0,
        String(document.querySelectorAll('[data-resume-lang]').length));
      push('英文模式下建的条目切回中文', entryLabels().includes('开始年月'), entryLabels().join(','));
      push('中文后关闭设置弹窗', closeSettings() >= 2, document.getElementById('settings-modal').classList.contains('hidden'));
      await wait(200);

      // 模拟历史数据：留一个独立的简历语言键，重载后应被合并清理
      localStorage.setItem('resumecraft.resumeLang', 'en');
      localStorage.setItem('resumecraft.lang', 'en');
      return { checks };
    })()`
  });
  if (langSmoke.exceptionDetails) throw new Error('界面语言测试失败: ' + JSON.stringify(langSmoke.exceptionDetails));
  const langChecks = langSmoke.result.value.checks;

  await send('Page.reload');

  // 重新加载后语言偏好保持英文，欢迎页可直接切回中文
  const reloadedReady = async () => {
    for (let attempt = 0; attempt < 80; attempt += 1) {
      const probe = await send('Runtime.evaluate', {
        returnByValue: true,
        expression: `Boolean(document.body && document.body.dataset.appReady === '1' && window.ResumeI18n)`
      });
      if (probe.result.value) return true;
      await sleep(100);
    }
    return false;
  };
  if (!(await reloadedReady())) throw new Error('重载后主应用未就绪');

  const langPersist = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const txt = (selector) => ((document.querySelector(selector) || {}).textContent || '').replace(/\\s+/g, ' ').trim();
      const checks = [];
      const push = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail: String(detail || '') });
      await wait(300);
      push('重载后保持英文', window.ResumeI18n.getLang() === 'en' && txt('.welcome-bg header .rounded-full span') === 'Local workspace · No server',
        txt('.welcome-bg header .rounded-full span'));
      push('旧简历语言键已清理', localStorage.getItem('resumecraft.resumeLang') === null,
        String(localStorage.getItem('resumecraft.resumeLang')));
      push('欢迎页文案英文', txt('.welcome-bg h1').includes('One résumé') && txt('#welcome-create-btn .welcome-action-title') === 'New résumé',
        txt('.welcome-bg h1'));
      document.querySelector('#welcome-lang-switch [data-lang="zh"]').click();
      await wait(300);
      push('欢迎页切回中文', window.ResumeI18n.getLang() === 'zh' && txt('.welcome-bg h1') === '一份简历，可以有很多种说法。' && txt('#welcome-create-btn .welcome-action-title') === '新建简历',
        txt('.welcome-bg h1') + ' | ' + txt('#welcome-create-btn .welcome-action-title'));
      push('切回后无英文残留', txt('.welcome-bg header .rounded-full span') === '本地工作台 · 无服务器' && txt('#welcome-local-note span').startsWith('内容只保存在'),
        txt('.welcome-bg header .rounded-full span'));
      return { checks };
    })()`
  });
  if (langPersist.exceptionDetails) throw new Error('界面语言持久化测试失败: ' + JSON.stringify(langPersist.exceptionDetails));

  const allLangChecks = langChecks.concat(langPersist.result.value.checks);
  const langFailed = allLangChecks.filter((item) => !item.ok);
  if (langFailed.length) {
    throw new Error('界面语言测试失败: ' + langFailed.map((item) => `${item.name}（${item.detail}）`).join('；'));
  }
  console.log(`PASS  界面语言（默认中文 / 设置内切换 / 偏好持久化）: ${allLangChecks.map((item) => item.name).join('、')}`);

  // 新建稿件空表单截图：工作经历初始 0 条，说明提示先点右下角添加
  const blankForm = await send('Runtime.evaluate', {
    awaitPromise: true,
    returnByValue: true,
    expression: `(async () => {
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      document.getElementById('welcome-create-btn').click();
      await wait(260);
      document.getElementById('manuscript-name-input').value = '空表单截图';
      document.getElementById('manuscript-name-input').dispatchEvent(new Event('input', { bubbles: true }));
      const card = document.querySelector('.create-card');
      if (!card) throw new Error('模板卡片不存在');
      card.click();
      document.getElementById('create-manuscript-confirm').click();
      for (let attempt = 0; attempt < 80; attempt += 1) {
        if (!document.getElementById('app-shell').classList.contains('hidden')) break;
        await wait(100);
      }
      const education = document.querySelectorAll('#education-container .education-item').length;
      const experience = document.querySelectorAll('#experience-container .experience-item').length;
      const research = document.querySelectorAll('#research-container .research-item').length;
      const cardEl = document.getElementById('experience-container').closest('.bg-white');
      if (cardEl) cardEl.scrollIntoView({ block: 'center' });
      await wait(300);
      return { education, experience, research };
    })()`
  });
  if (blankForm.exceptionDetails) throw new Error('空表单截图准备失败: ' + JSON.stringify(blankForm.exceptionDetails));
  if (blankForm.result.value.education !== 0 || blankForm.result.value.experience !== 0 || blankForm.result.value.research !== 0) {
    throw new Error('新建稿件仍出现默认条目: ' + JSON.stringify(blankForm.result.value));
  }
  const blankShotDir = join(projectRoot, 'test-img', '表单交互');
  mkdirSync(blankShotDir, { recursive: true });
  const blankShot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  const blankShotPath = join(blankShotDir, '01-新建表单空状态.png');
  writeFileSync(blankShotPath, Buffer.from(blankShot.data, 'base64'));
  console.log(`SCREENSHOT ${blankShotPath}`);

  if (!result.passed) process.exitCode = 1;
  socket.close();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try {
    rmSync(profileDir, { recursive: true, force: true });
  } catch {}
}

process.exit(process.exitCode || 0);
