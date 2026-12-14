// E3 端到端回归：日期选择器 + 非阻断校验
// 运行：node tests/run-validation-tests.mjs
// 覆盖：年月选择、可留空、至今、起止倒置、时间重叠、重复条目、
//       汇总入口、导出 JSON、英文提示、无 JS 异常。
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-validation-tests-')));
const shotDir = join(projectRoot, 'test-img', '日期校验');
const port = 20000 + Math.floor(Math.random() * 40000);
const sleep = (ms) => new Promise((resolveFn) => setTimeout(resolveFn, ms));
const results = [];
const consoleErrors = [];

if (!existsSync(chromePath)) {
  console.error(`找不到 Chrome：${chromePath}；可通过 CHROME_PATH 指定可执行文件`);
  process.exit(1);
}
mkdirSync(shotDir, { recursive: true });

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

async function screenshot(name) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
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
  await waitUntil(`Boolean(document.getElementById('welcome-create-btn') && document.body.dataset.appReady === '1')`, 20000);

  // 1. 新建一份空白稿件，避免测试稿里已有日期干扰
  await evaluate(`(async function () {
    document.getElementById('welcome-create-btn').click();
    await new Promise(function (resolve) { setTimeout(resolve, 220); });
    var name = document.getElementById('manuscript-name-input');
    name.value = '日期校验测试';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    if (!card) throw new Error('没有模板卡片');
    card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, true);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);

  record('新建表单日期默认空白且不产生校验提示',
    await evaluate(`(function () {
      var summary = document.getElementById('form-validation-summary');
      var warnings = document.querySelectorAll('#form-panel .form-warning:not(.hidden)');
      return summary.classList.contains('hidden') && warnings.length === 0 &&
        document.querySelectorAll('.education-item').length === 0;
    })()`, false));

  record('纯函数能识别年月、年份、至今并拒绝非法月份',
    await evaluate(`(function () {
      var v = window.ResumeValidation;
      var a = v.parseDate('2024.09');
      var b = v.parseDate('2024年9月');
      var c = v.parseDate('2024');
      var d = v.parseDate('至今');
      return a.year === 2024 && a.month === 9 && b.month === 9 &&
        c.precision === 'year' && d.present === true && v.parseDate('2024.13') === null;
    })()`, false));

  // 2. 添加一条教育经历，打开日期选择器
  await evaluate(`document.getElementById('add-education').click(); true`, false);
  await sleep(80);
  const opened = await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-start');
    input.click();
    var popover = document.getElementById('date-popover');
    return {
      readonly: input.readOnly,
      visible: !popover.classList.contains('hidden'),
      hasYear: document.getElementById('date-popover-year').options.length > 20,
      hasMonth: document.getElementById('date-popover-month').options.length === 13,
      presentHidden: document.getElementById('date-popover-present').classList.contains('hidden')
    };
  })()`, false);
  record('点击开始年月打开年月选择框，输入框不可手输',
    opened.readonly && opened.visible && opened.hasYear && opened.hasMonth && opened.presentHidden,
    JSON.stringify(opened));
  await screenshot('00-年月选择器.png');

  async function setDate(selector, year, month) {
    await evaluate(`(function () {
      var input = document.querySelector(${JSON.stringify(selector)});
      input.click();
      var y = document.getElementById('date-popover-year');
      var m = document.getElementById('date-popover-month');
      y.value = ${JSON.stringify(String(year))};
      y.dispatchEvent(new Event('change', { bubbles: true }));
      m.value = ${JSON.stringify(String(month).padStart(2, '0'))};
      document.getElementById('date-popover-apply').click();
      return true;
    })()`, false);
    await sleep(120);
  }

  await setDate('#education-container .education-start', 2024, 9);
  record('选择年月后写回 YYYY-MM，并自动关闭选择框',
    await evaluate(`(function () {
      var input = document.querySelector('#education-container .education-start');
      return input.value === '2024-09' && document.getElementById('date-popover').classList.contains('hidden');
    })()`, false));

  // 3. 结束早于开始 => 非阻断提示
  await setDate('#education-container .education-end', 2023, 6);
  await sleep(260);
  const orderWarning = await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-end');
    var warning = input.parentElement.querySelector('.date-warning');
    return {
      text: warning ? warning.textContent : '',
      visible: warning && !warning.classList.contains('hidden'),
      summary: document.getElementById('form-validation-text').textContent,
      summaryVisible: !document.getElementById('form-validation-summary').classList.contains('hidden'),
      canStillType: document.getElementById('fullname').disabled === false
    };
  })()`, false);
  record('结束早于开始显示黄色提示且不阻断表单',
    orderWarning.visible && orderWarning.text.includes('结束时间早于开始时间') && orderWarning.summaryVisible,
    JSON.stringify(orderWarning));
  await screenshot('01-日期选择与倒置提示.png');

  // 4. 修正后提示消失
  await setDate('#education-container .education-end', 2025, 6);
  await sleep(260);
  record('修正结束时间后提示自动清除',
    await evaluate(`(function () {
      var input = document.querySelector('#education-container .education-end');
      var warning = input.parentElement.querySelector('.date-warning');
      return warning.classList.contains('hidden') &&
        document.getElementById('form-validation-summary').classList.contains('hidden');
    })()`, false));

  // 5. 至今按钮位于年月选择框内
  const presentOpen = await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-end');
    input.click();
    var button = document.getElementById('date-popover-present');
    return {
      visible: !button.classList.contains('hidden'),
      label: button.textContent.trim()
    };
  })()`, false);
  await screenshot('04-至今按钮.png');
  const presentState = await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-end');
    var button = document.getElementById('date-popover-present');
    button.click();
    return {
      visible: !button.classList.contains('hidden'),
      active: button.classList.contains('is-active'),
      value: input.value,
      popoverHidden: document.getElementById('date-popover').classList.contains('hidden')
    };
  })()`, false);
  await sleep(260);
  record('结束日期在年月选择框内可点「至今」，值写回至今',
    presentOpen.visible && presentOpen.label.includes('至今') &&
      presentState.active && presentState.value === '至今' && presentState.popoverHidden,
    JSON.stringify({ open: presentOpen, result: presentState }));

  await evaluate(`(function () {
    var input = document.querySelector('#education-container .education-end');
    input.click();
    document.getElementById('date-popover-present').click();
    return true;
  })()`, false);
  await sleep(200);
  record('再次点击「至今」取消并清空日期，不强制填写',
    await evaluate(`document.querySelector('#education-container .education-end').value === ''`, false));

  // 6. 重复条目 + 时间重叠
  await evaluate(`(function () {
    var first = document.querySelector('#education-container .education-item');
    first.querySelector('.education-school').value = '浙江大学';
    first.querySelector('.education-major').value = '计算机';
    first.querySelector('.education-school').dispatchEvent(new Event('input', { bubbles: true }));
    document.getElementById('add-education').click();
    return true;
  })()`, false);
  await sleep(100);
  await setDate('#education-container .education-item:nth-child(1) .education-end', 2025, 6);
  await setDate('#education-container .education-item:nth-child(2) .education-start', 2024, 9);
  await setDate('#education-container .education-item:nth-child(2) .education-end', 2025, 6);
  await evaluate(`(function () {
    var second = document.querySelector('#education-container .education-item:nth-child(2)');
    second.querySelector('.education-school').value = '浙江大学';
    second.querySelector('.education-major').value = '计算机';
    second.querySelector('.education-school').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(320);
  const duplicateText = await evaluate(`(function () {
    var item = document.querySelector('#education-container .education-item:nth-child(2)');
    var warning = item.querySelector('.entry-warning');
    return warning ? warning.textContent : '';
  })()`, false);
  record('同校同专业同日期显示重复条目提示', duplicateText.includes('第 1 条'), duplicateText);

  await setDate('#education-container .education-item:nth-child(2) .education-start', 2024, 1);
  await setDate('#education-container .education-item:nth-child(2) .education-end', 2024, 12);
  await evaluate(`document.querySelector('#education-container .education-item:nth-child(2) .education-school').value = '另一学校';
    document.querySelector('#education-container .education-item:nth-child(2) .education-school').dispatchEvent(new Event('input', { bubbles: true })); true`, false);

  // 项目/教育里的并行很常见，重叠只对工作经历提示
  await evaluate(`(function () {
    document.getElementById('add-experience').click();
    document.getElementById('add-experience').click();
    var items = document.querySelectorAll('#experience-container .experience-item');
    items[0].querySelector('.experience-company').value = '甲公司';
    items[0].querySelector('.experience-position').value = '开发';
    items[1].querySelector('.experience-company').value = '乙公司';
    items[1].querySelector('.experience-position').value = '开发';
    items[0].querySelector('.experience-company').dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(100);
  await setDate('#experience-container .experience-item:nth-child(1) .experience-start', 2022, 1);
  await setDate('#experience-container .experience-item:nth-child(1) .experience-end', 2023, 12);
  await setDate('#experience-container .experience-item:nth-child(2) .experience-start', 2023, 6);
  await setDate('#experience-container .experience-item:nth-child(2) .experience-end', 2024, 6);
  await sleep(320);
  const overlapText = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item:nth-child(2)');
    var warning = item.querySelector('.experience-start').parentElement.querySelector('.date-warning');
    return warning && !warning.classList.contains('hidden') ? warning.textContent : '';
  })()`, false);
  record('工作经历时间重叠显示确认提示', overlapText.includes('时间重叠') && overlapText.includes('第 1 条'), overlapText);
  await evaluate(`document.getElementById('experience-container').scrollIntoView({ block: 'center' }); true`, false);
  await sleep(300);
  await screenshot('02-重复与时间重叠.png');

  // 7. 汇总入口定位第一条提示
  const jump = await evaluate(`(function () {
    var summary = document.getElementById('form-validation-summary');
    var before = document.getElementById('form-scroll').scrollTop;
    document.getElementById('form-validation-jump').click();
    return { visible: !summary.classList.contains('hidden'), before: before };
  })()`, false);
  await sleep(350);
  const jumpAfter = await evaluate(`document.getElementById('form-scroll').scrollTop`, false);
  record('校验汇总显示待确认数量并提供查看入口',
    jump.visible && Number.isFinite(jumpAfter) && jumpAfter !== jump.before,
    JSON.stringify({ before: jump.before, after: jumpAfter }));

  // 8. 导出保留选择值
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
  const activeName = await evaluate(`document.getElementById('editor-manuscript-name').textContent.trim()`, false);
  const entry = (draft.manuscripts || []).filter((item) => item.name === activeName)[0];
  const education = entry && entry.data && entry.data.education && entry.data.education[0];
  record('导出 JSON 保存年月选择结果',
    Boolean(education) && education.start === '2024-09' && education.end === '2025-06',
    JSON.stringify(education));

  // 9. 英文提示
  await evaluate(`document.querySelector('.lang-option[data-lang="en"]').click(); true`, false);
  await sleep(700);
  const english = await evaluate(`(function () {
    var item = document.querySelector('#experience-container .experience-item:nth-child(2)');
    var warning = item.querySelector('.experience-start').parentElement.querySelector('.date-warning');
    return {
      text: warning ? warning.textContent : '',
      summary: document.getElementById('form-validation-text').textContent,
      present: (function () {
        var input = document.querySelector('#education-container .education-item:nth-child(1) .education-end');
        input.click();
        var text = document.getElementById('date-popover-present').textContent.trim();
        document.getElementById('date-popover-close').click();
        return text;
      })()
    };
  })()`, false);
  const englishPicker = await evaluate(`(function () {
    document.querySelector('#education-container .education-start').click();
    var result = {
      year: document.getElementById('date-popover-year').options[0].textContent.trim(),
      month: document.getElementById('date-popover-month').options[0].textContent.trim()
    };
    document.getElementById('date-popover-close').click();
    return result;
  })()`, false);
  record('英文界面校验提示和「至今」标签同步翻译',
    /Overlaps with item/i.test(english.text) && /date or duplicate/i.test(english.summary) && /Present/i.test(english.present),
    JSON.stringify(english));
  record('英文界面年月选择框占位文案同步翻译',
    englishPicker.year === 'Year' && englishPicker.month === 'Month', JSON.stringify(englishPicker));
  await screenshot('03-英文校验提示.png');

  record('运行期间无 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));
} catch (error) {
  console.error('ERR', error && error.stack || error);
  results.push({ name: '脚本执行', ok: false });
} finally {
  if (socket) {
    try {
      const failures = results.filter((item) => !item.ok);
      console.log(`\n${results.length - failures.length}/${results.length} validation tests`);
      if (consoleErrors.length) console.log('console errors:', consoleErrors.slice(0, 3));
    } catch {}
  }
  spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' });
  await sleep(200);
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(results.every((item) => item.ok) ? 0 : 1);
}
