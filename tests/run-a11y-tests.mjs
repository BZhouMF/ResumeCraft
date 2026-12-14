// F1 无障碍回归：8 个弹窗的 dialog 语义、焦点进入/Tab 循环/Esc 返回、
// 背景 inert、叠加弹窗、下载忙碌、表单标签与错误关联、按钮名称、英文与 390px。
// 运行：node tests/run-a11y-tests.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { trackTempDir } from './temp-cleanup.mjs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = trackTempDir(mkdtempSync(join(tmpdir(), 'resume-a11y-')));
const shotDir = join(projectRoot, 'test-img', '无障碍');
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

async function waitUntil(expression, timeout = 15000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    const value = await evaluate(expression);
    if (value) return value;
    await sleep(80);
  }
  throw new Error(`等待超时：${expression}`);
}

function record(name, ok, detail) {
  results.push({ name, ok });
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
}

async function screenshot(name) {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 });
  await sleep(250);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(shotDir, name), Buffer.from(shot.data, 'base64'));
}

async function click(id) {
  await evaluate(`(function () {
    var el = document.getElementById(${JSON.stringify(id)});
    if (!el) throw new Error('缺少元素：${id}');
    try { el.focus(); } catch (error) { /* ignore */ }
    el.click();
    return true;
  })()`, false);
  await sleep(220);
}

async function dispatchKey(key, shiftKey = false) {
  await evaluate(`(function () {
    document.dispatchEvent(new KeyboardEvent('keydown', {
      key: ${JSON.stringify(key)},
      shiftKey: ${shiftKey ? 'true' : 'false'},
      bubbles: true,
      cancelable: true
    }));
    return true;
  })()`, false);
  await sleep(80);
}

async function activeState(modalId) {
  return evaluate(`(function () {
    var modal = document.getElementById(${JSON.stringify(modalId)});
    var panel = modal ? modal.querySelector('.modal-panel') : null;
    var active = document.activeElement;
    return {
      hidden: !modal || modal.classList.contains('hidden'),
      activeId: active ? active.id || '' : '',
      activeClass: active ? String(active.className || '') : '',
      activeTag: active ? active.tagName : '',
      activeText: active ? String(active.innerText || active.textContent || '').trim().slice(0, 40) : '',
      inside: Boolean(panel && active && panel.contains(active)),
      panelInert: Boolean(panel && panel.inert),
      appInert: Boolean(document.getElementById('app-shell').inert),
      welcomeInert: Boolean(document.getElementById('welcome-screen').inert)
    };
  })()`, false);
}

async function modalA11yState() {
  return evaluate(`(function () {
    var ids = ['create-modal', 'settings-modal', 'shortcut-modal', 'import-modal', 'download-modal', 'confirm-modal', 'rename-modal', 'template-modal'];
    return ids.map(function (id) {
      var modal = document.getElementById(id);
      var panel = modal ? modal.querySelector('.modal-panel') : null;
      var labelled = panel ? panel.getAttribute('aria-labelledby') : '';
      var described = panel ? panel.getAttribute('aria-describedby') : '';
      var labelEl = labelled ? document.getElementById(labelled) : null;
      var descEl = described ? document.getElementById(described) : null;
      return {
        id: id,
        role: panel ? panel.getAttribute('role') : '',
        ariaModal: panel ? panel.getAttribute('aria-modal') : '',
        tabIndex: panel ? panel.getAttribute('tabindex') : '',
        labelledBy: labelled,
        labelText: labelEl ? String(labelEl.innerText || labelEl.textContent || '').trim() : '',
        describedBy: described,
        descText: descEl ? String(descEl.innerText || descEl.textContent || '').trim().slice(0, 80) : ''
      };
    });
  })()`, false);
}

async function createBlank(name) {
  await evaluate(`(function () {
    var trigger = document.getElementById('app-shell').classList.contains('hidden')
      ? document.getElementById('welcome-create-btn')
      : document.getElementById('new-manuscript-btn');
    trigger.click();
    return true;
  })()`, false);
  await sleep(260);
  await evaluate(`(function () {
    var input = document.getElementById('manuscript-name-input');
    input.value = ${JSON.stringify(name)};
    input.dispatchEvent(new Event('input', { bubbles: true }));
    var card = document.querySelector('.create-card');
    if (card) card.click();
    document.getElementById('create-manuscript-confirm').click();
    return true;
  })()`, false);
  await waitUntil(`!document.getElementById('app-shell').classList.contains('hidden')`, 20000);
  await sleep(900);
}

async function openManuscriptMenu(action) {
  await evaluate(`(function () {
    var button = document.querySelector('.manuscript-item.is-active .manuscript-menu-btn') || document.querySelector('.manuscript-menu-btn');
    if (!button) throw new Error('缺少稿件菜单按钮');
    button.click();
    return true;
  })()`, false);
  await sleep(160);
  await evaluate(`(function () {
    var action = document.querySelector('#manuscript-menu [data-menu-action="${action}"]');
    if (!action) throw new Error('缺少菜单动作 ${action}');
    action.click();
    return true;
  })()`, false);
  await sleep(240);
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

  const modals = await modalA11yState();
  const modalFailures = modals.filter((modal) =>
    modal.role !== 'dialog' ||
    modal.ariaModal !== 'true' ||
    modal.tabIndex !== '-1' ||
    !modal.labelledBy ||
    !modal.labelText ||
    !modal.describedBy ||
    !modal.descText
  );
  record('8 个弹窗都具备 dialog 角色、标题与描述关联',
    modalFailures.length === 0,
    JSON.stringify(modalFailures));

  await click('welcome-create-btn');
  const createOpen = await activeState('create-modal');
  record('新建弹窗焦点进入稿件名称且背景 inert',
    !createOpen.hidden &&
      createOpen.activeId === 'manuscript-name-input' &&
      createOpen.inside &&
      !createOpen.panelInert &&
      createOpen.appInert &&
      createOpen.welcomeInert,
    JSON.stringify(createOpen));
  const closeSize = await evaluate(`(function () {
    var el = document.querySelector('#create-modal .modal-close');
    var box = el.getBoundingClientRect();
    return { width: box.width, height: box.height, visible: !document.getElementById('create-modal').classList.contains('hidden') };
  })()`, false);
  record('弹窗关闭按钮点击区达到 40px', closeSize.visible && closeSize.width >= 40 && closeSize.height >= 40, JSON.stringify(closeSize));
  await screenshot('01-新建弹窗焦点.png');

  await dispatchKey('Tab');
  const afterTab = await activeState('create-modal');
  await evaluate(`document.querySelector('#create-modal .modal-close').focus(); true`, false);
  await dispatchKey('Tab', true);
  const afterShiftTab = await activeState('create-modal');
  record('Tab 和 Shift+Tab 都被限制在弹窗内',
    afterTab.inside && afterShiftTab.inside &&
      afterTab.activeId !== 'manuscript-name-input' &&
      afterShiftTab.activeId !== 'manuscript-name-input',
    JSON.stringify({ afterTab, afterShiftTab }));

  await evaluate(`(function () {
    var panel = document.querySelector('#create-modal .modal-panel');
    var focusables = Array.from(panel.querySelectorAll('button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      .filter(function (el) { return el.getClientRects().length; });
    focusables[focusables.length - 1].focus();
    return true;
  })()`, false);
  await dispatchKey('Tab');
  const wrapped = await evaluate(`(function () {
    var active = document.activeElement;
    return { isClose: Boolean(active.closest('#create-modal .modal-close')), inside: Boolean(active.closest('#create-modal .modal-panel')) };
  })()`, false);
  record('Tab 从最后一个控件回到弹窗第一个控件',
    wrapped.inside && wrapped.isClose,
    JSON.stringify(wrapped));

  await dispatchKey('Escape');
  const createClosed = await activeState('create-modal');
  const createReturnFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('关闭新建弹窗后焦点回到触发按钮并解除背景 inert',
    createClosed.hidden && createReturnFocus === 'welcome-create-btn' && !createClosed.appInert && !createClosed.welcomeInert,
    JSON.stringify({ ...createClosed, focus: createReturnFocus }));

  await createBlank('无障碍测试稿');
  const createFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('创建稿件后焦点进入编辑器姓名字段', createFocus === 'fullname', createFocus);

  await click('settings-btn');
  const settingsOpen = await activeState('settings-modal');
  record('设置弹窗初始焦点落在自动保存开关',
    !settingsOpen.hidden &&
      settingsOpen.activeId === 'autosave-toggle' &&
      settingsOpen.inside &&
      settingsOpen.appInert,
    JSON.stringify(settingsOpen));
  await screenshot('02-设置弹窗焦点.png');
  await dispatchKey('Escape');
  const settingsFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('Esc 关闭设置后焦点回到设置按钮',
    (await activeState('settings-modal')).hidden && settingsFocus === 'settings-btn',
    settingsFocus);

  await click('shortcut-help-btn');
  const shortcutOpen = await activeState('shortcut-modal');
  record('快捷键弹窗初始焦点在面板内', !shortcutOpen.hidden && shortcutOpen.inside, JSON.stringify(shortcutOpen));
  await dispatchKey('Tab');
  await screenshot('03-快捷键弹窗焦点.png');
  await dispatchKey('Escape');
  const shortcutFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('Esc 关闭快捷键弹窗后焦点回到触发按钮',
    (await activeState('shortcut-modal')).hidden && shortcutFocus === 'shortcut-help-btn',
    shortcutFocus);

  await click('editor-template-chip');
  const templateOpen = await activeState('template-modal');
  record('切换模板弹窗初始焦点在面板内', !templateOpen.hidden && templateOpen.inside, JSON.stringify(templateOpen));
  await dispatchKey('Escape');
  const templateFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('Esc 关闭模板弹窗后焦点回到版式胶囊',
    (await activeState('template-modal')).hidden && templateFocus === 'editor-template-chip',
    templateFocus);

  await openManuscriptMenu('rename');
  const renameOpen = await activeState('rename-modal');
  const renameSelection = await evaluate(`(function () {
    var input = document.getElementById('rename-name-input');
    return { active: document.activeElement === input, start: input.selectionStart, end: input.selectionEnd, length: input.value.length };
  })()`, false);
  record('重命名弹窗聚焦并全选当前名称',
    !renameOpen.hidden &&
      renameOpen.activeId === 'rename-name-input' &&
      renameSelection.active &&
      renameSelection.start === 0 &&
      renameSelection.end === renameSelection.length,
    JSON.stringify({ ...renameOpen, ...renameSelection }));
  await dispatchKey('Escape');
  await sleep(180);

  await openManuscriptMenu('delete');
  const confirmOpen = await activeState('confirm-modal');
  record('确认弹窗初始焦点落在取消按钮',
    !confirmOpen.hidden && confirmOpen.activeId === 'confirm-cancel-btn' && confirmOpen.appInert,
    JSON.stringify(confirmOpen));
  await screenshot('04-确认弹窗焦点.png');
  await dispatchKey('Escape');
  const confirmClosed = await activeState('confirm-modal');
  record('Esc 取消确认弹窗后焦点回到可见控件', confirmClosed.hidden && !confirmClosed.appInert, JSON.stringify(confirmClosed));

  await click('download-pdf-btn');
  const downloadOpen = await activeState('download-modal');
  record('下载弹窗初始焦点落在全选按钮',
    !downloadOpen.hidden && downloadOpen.activeId === 'download-select-all',
    JSON.stringify(downloadOpen));
  await dispatchKey('Escape');
  const downloadFocus = await evaluate(`document.activeElement && document.activeElement.id`, false);
  record('Esc 关闭下载弹窗后焦点回到导出按钮',
    (await activeState('download-modal')).hidden && downloadFocus === 'download-pdf-btn',
    downloadFocus);

  await click('download-pdf-btn');
  await evaluate(`(function () {
    if (!window.__a11yOrigRender) window.__a11yOrigRender = window.ResumeLayout.renderResume;
    window.ResumeLayout.renderResume = function (options) {
      return new Promise(function (resolve, reject) {
        setTimeout(function () {
          try { resolve(window.__a11yOrigRender.call(window.ResumeLayout, options)); }
          catch (error) { reject(error); }
        }, 600);
      });
    };
    return true;
  })()`, false);
  const preZip = await evaluate(`(function () {
    return {
      zipDisabled: document.getElementById('download-zip-btn').disabled,
      selectText: document.getElementById('download-select-all').textContent.trim(),
      selection: document.getElementById('download-count') ? document.getElementById('download-count').textContent.trim() : ''
    };
  })()`, false);
  await evaluate(`document.getElementById('download-zip-btn').click(); true`, false);
  const postZip = await evaluate(`(function () {
    return {
      hidden: document.getElementById('download-modal').classList.contains('hidden'),
      zipDisabled: document.getElementById('download-zip-btn').disabled,
      progress: document.getElementById('download-progress').textContent.trim(),
      closeDisabled: document.querySelector('#download-modal .modal-close').disabled
    };
  })()`, false);
  await dispatchKey('Escape');
  const busyState = await activeState('download-modal');
  record('下载忙碌时 Esc 不关闭弹窗且焦点仍在其中',
    !busyState.hidden && busyState.inside,
    JSON.stringify({ preZip, postZip, busyState }));
  await waitUntil(`document.getElementById('download-modal').classList.contains('hidden')`, 30000);
  await evaluate(`(function () {
    if (window.__a11yOrigRender) window.ResumeLayout.renderResume = window.__a11yOrigRender;
    window.__a11yOrigRender = null;
    return true;
  })()`, false);

  await click('settings-btn');
  await evaluate(`document.getElementById('new-manuscript-btn').click(); true`, false);
  await sleep(240);
  const stacked = await evaluate(`(function () {
    var settingsPanel = document.querySelector('#settings-modal .modal-panel');
    var createPanel = document.querySelector('#create-modal .modal-panel');
    var active = document.activeElement;
    return {
      settingsVisible: !document.getElementById('settings-modal').classList.contains('hidden'),
      settingsInert: Boolean(settingsPanel.inert),
      createInert: Boolean(createPanel.inert),
      activeInsideCreate: Boolean(createPanel.contains(active)),
      activeId: active.id || ''
    };
  })()`, false);
  record('弹窗叠加时下层 inert，关闭上层后恢复下层焦点',
    stacked.settingsVisible && stacked.settingsInert && !stacked.createInert &&
      stacked.activeInsideCreate && stacked.activeId === 'manuscript-name-input',
    JSON.stringify(stacked));
  await dispatchKey('Escape');
  const stackRestored = await evaluate(`(function () {
    var settingsPanel = document.querySelector('#settings-modal .modal-panel');
    var createPanel = document.querySelector('#create-modal .modal-panel');
    return {
      settingsVisible: !document.getElementById('settings-modal').classList.contains('hidden'),
      settingsInert: Boolean(settingsPanel.inert),
      createHidden: document.getElementById('create-modal').classList.contains('hidden'),
      activeId: document.activeElement ? document.activeElement.id || '' : ''
    };
  })()`, false);
  record('关闭上层新建弹窗后设置弹窗恢复可操作',
    stackRestored.settingsVisible && !stackRestored.settingsInert && stackRestored.createHidden &&
      stackRestored.activeId === 'autosave-toggle',
    JSON.stringify(stackRestored));
  await dispatchKey('Escape');
  await sleep(200);

  const basicA11y = await evaluate(`(function () {
    var full = document.getElementById('fullname');
    var label = full.labels && full.labels.length ? full.labels[0] : null;
    var error = document.getElementById('fullname-error');
    var summary = document.getElementById('form-validation-summary');
    return {
      labels: full.labels ? full.labels.length : 0,
      labelFor: label ? label.getAttribute('for') : '',
      required: full.getAttribute('aria-required'),
      describedBy: full.getAttribute('aria-describedby'),
      errorRole: error ? error.getAttribute('role') : '',
      summaryLive: summary ? summary.getAttribute('aria-live') : '',
      summaryAtomic: summary ? summary.getAttribute('aria-atomic') : ''
    };
  })()`, false);
  record('基础字段有标签、必填与错误关联',
    basicA11y.labels === 1 && basicA11y.labelFor === 'fullname' &&
      basicA11y.required === 'true' && basicA11y.describedBy === 'fullname-error' &&
      basicA11y.errorRole === 'alert' && basicA11y.summaryLive === 'polite' && basicA11y.summaryAtomic === 'true',
    JSON.stringify(basicA11y));

  await evaluate(`(function () {
    var phone = document.getElementById('phone');
    phone.value = '123';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(160);
  const phoneInvalid = await evaluate(`(function () {
    var phone = document.getElementById('phone');
    var error = document.getElementById('phone-error');
    return {
      invalid: phone.getAttribute('aria-invalid'),
      describedBy: phone.getAttribute('aria-describedby'),
      errorVisible: error && !error.classList.contains('hidden')
    };
  })()`, false);
  await evaluate(`(function () {
    var phone = document.getElementById('phone');
    phone.value = '';
    phone.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()`, false);
  await sleep(120);
  const phoneValid = await evaluate(`document.getElementById('phone').getAttribute('aria-invalid')`, false);
  record('电话校验同步 aria-invalid 与错误描述',
    phoneInvalid.invalid === 'true' && phoneInvalid.describedBy === 'phone-error' && phoneInvalid.errorVisible && phoneValid === 'false',
    JSON.stringify({ phoneInvalid, phoneValid }));

  await click('add-education');
  await sleep(260);
  const dynamicA11y = await evaluate(`(function () {
    var input = document.querySelector('.education-school');
    var errorId = input ? input.getAttribute('aria-describedby') : '';
    var error = errorId ? document.getElementById(errorId) : null;
    return {
      label: input ? input.getAttribute('aria-label') : '',
      describedBy: errorId,
      errorText: error ? String(error.innerText || error.textContent || '').trim() : '',
      uniqueError: Boolean(errorId && document.querySelectorAll('#' + errorId).length === 1)
    };
  })()`, false);
  record('动态教育条目自动补标签与唯一错误描述',
    dynamicA11y.label === '学校名称' && dynamicA11y.describedBy &&
      dynamicA11y.errorText.indexOf('学校名称') !== -1 && dynamicA11y.uniqueError,
    JSON.stringify(dynamicA11y));

  const unnamedControls = await evaluate(`(function () {
    var controls = Array.from(document.querySelectorAll('#form-panel input, #form-panel textarea, #form-panel select'));
    return controls.filter(function (el) {
      if (!el.getClientRects().length) return false;
      if (el.type === 'hidden' || el.type === 'file') return false;
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
      if (el.labels && el.labels.length) return false;
      return true;
    }).map(function (el) { return { tag: el.tagName, id: el.id, cls: String(el.className || '').slice(0, 40), ph: el.getAttribute('placeholder') || '' }; });
  })()`, false);
  record('表单可见控件都有可读名称', unnamedControls.length === 0, JSON.stringify(unnamedControls));

  const unnamedButtons = await evaluate(`(function () {
    var buttons = Array.from(document.querySelectorAll('#app-shell button'));
    return buttons.filter(function (el) {
      if (!el.getClientRects().length) return false;
      if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
      var text = String(el.innerText || el.textContent || '').replace(/\\s+/g, ' ').trim();
      return text.length === 0;
    }).map(function (el) { return { id: el.id, cls: String(el.className || '').slice(0, 50) }; });
  })()`, false);
  record('可见图标按钮都有可读名称', unnamedButtons.length === 0, JSON.stringify(unnamedButtons));

  await click('settings-btn');
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="en"]').click(); true`, false);
  await sleep(650);
  const englishA11y = await evaluate(`(function () {
    var full = document.getElementById('fullname');
    var school = document.querySelector('.education-school');
    var label = full.labels && full.labels.length ? full.labels[0] : null;
    return {
      label: label ? String(label.innerText || label.textContent || '').trim() : '',
      schoolLabel: school ? school.getAttribute('aria-label') : ''
    };
  })()`, false);
  record('切换英文后基础标签和动态标签同步更新',
    englishA11y.label.indexOf('Name') !== -1 &&
      englishA11y.schoolLabel.toLowerCase().indexOf('school') !== -1,
    JSON.stringify(englishA11y));
  await dispatchKey('Escape');
  await sleep(200);

  await click('new-manuscript-btn');
  const englishCreate = await evaluate(`(function () {
    var panel = document.querySelector('#create-modal .modal-panel');
    var title = document.getElementById('create-modal-title');
    var input = document.getElementById('manuscript-name-input');
    return {
      title: String(title.innerText || title.textContent || '').trim(),
      active: document.activeElement === input,
      labelledBy: panel.getAttribute('aria-labelledby')
    };
  })()`, false);
  record('英文界面弹窗标题与焦点保持正确',
    englishCreate.title === 'New manuscript' && englishCreate.active && englishCreate.labelledBy === 'create-modal-title',
    JSON.stringify(englishCreate));
  await screenshot('05-英文弹窗.png');
  await dispatchKey('Escape');
  await sleep(180);

  await click('settings-btn');
  await evaluate(`document.querySelector('#settings-lang-switch [data-lang="zh"]').click(); true`, false);
  await sleep(650);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await sleep(350);
  const mobile = await evaluate(`(function () {
    var panel = document.querySelector('#settings-modal .modal-panel');
    return {
      bodyOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      panelOverflow: panel.scrollWidth - panel.clientWidth,
      activeInside: panel.contains(document.activeElement),
      closeSize: document.querySelector('#settings-modal .modal-close').getBoundingClientRect().width
    };
  })()`, false);
  record('390px 弹窗不横向溢出且焦点仍在其中',
    mobile.bodyOverflow <= 1 && mobile.panelOverflow <= 1 && mobile.activeInside && mobile.closeSize >= 40,
    JSON.stringify(mobile));
  await screenshot('06-移动端弹窗.png');
  await send('Emulation.setDeviceMetricsOverride', { width: 1500, height: 1200, deviceScaleFactor: 1, mobile: false });
  await sleep(300);
  await dispatchKey('Escape');
  await sleep(200);

  record('运行期间无 JS 异常', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));

  const passed = results.filter((item) => item.ok).length;
  console.log(`\n${passed}/${results.length} 通过`);
  socket.close();
  chrome.kill();
  process.exit(passed === results.length ? 0 : 1);
} catch (error) {
  console.error(error);
  try { socket && socket.close(); } catch {}
  try { chrome.kill(); } catch {}
  process.exit(1);
}
