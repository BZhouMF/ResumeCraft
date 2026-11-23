import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = mkdtempSync(join(tmpdir(), 'resume-layout-tests-'));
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

      document.getElementById('fullname').value = '集成测试';
      document.getElementById('phone').value = '13800138000';
      document.getElementById('job-intention').value = '平台工程师';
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
