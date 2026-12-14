// 双向定位端到端测试的浏览器侧工具。
// 由 tests/run-locator-tests.mjs 注入到正式应用页面，只通过公开 DOM 和交互操作验证。
(function() {
  'use strict';

  var RICH_NAME = '定位全字段 · 陈叙 · 专业侧栏';
  var KNOWN_SECTIONS = {
    profile: true,
    contact: true,
    education: true,
    experience: true,
    projects: true,
    campus: true,
    papers: true,
    patents: true,
    copyrights: true,
    research: true,
    languages: true,
    transition: true,
    skills: true,
    honors: true,
    certificates: true,
    selfIntro: true,
    referees: true,
    customSections: true,
    supplement: true
  };

  var sleep = function(ms) {
    return new Promise(function(resolve) { setTimeout(resolve, ms); });
  };

  function byId(id) {
    return document.getElementById(id);
  }

  async function waitFor(predicate, timeout, message) {
    var started = Date.now();
    while (Date.now() - started < timeout) {
      if (predicate()) return true;
      await sleep(40);
    }
    throw new Error(message || '等待超时');
  }

  function totalPages() {
    return Number(byId('page-total') ? byId('page-total').textContent : 0) || 0;
  }

  function currentPage() {
    var select = byId('page-select');
    return select ? Number(select.value) || 0 : 0;
  }

  function state() {
    var active = document.activeElement || document.body;
    var zoom = byId('zoom-reset-btn');
    var frame = byId('preview-frame');
    var previewFlash = document.querySelector('#preview-canvas .preview-locate-flash');
    return {
      page: currentPage(),
      total: totalPages(),
      activeId: active.id || '',
      activeClass: typeof active.className === 'string' ? active.className : '',
      activeTag: active.tagName || '',
      activeValue: typeof active.value === 'string' ? active.value : '',
      activeInForm: Boolean(active.closest && active.closest('#form-panel')),
      formFlash: Boolean(document.querySelector('#form-panel .form-locate-flash')),
      previewFlash: Boolean(previewFlash),
      previewFlashId: previewFlash ? previewFlash.getAttribute('data-resume-block') : '',
      zoomLabel: zoom ? zoom.textContent.trim() : '',
      zoomWidth: frame ? Math.round(frame.getBoundingClientRect().width) : 0,
      formScrollTop: Math.round(byId('form-scroll') ? byId('form-scroll').scrollTop : 0)
    };
  }

  function blocks() {
    return Array.from(document.querySelectorAll('#preview-canvas .resume-page [data-resume-block]'));
  }

  function manuscriptNames() {
    return Array.from(document.querySelectorAll('.manuscript-item .manuscript-name')).map(function(item) {
      return item.textContent.trim();
    });
  }

  async function resetContext(name) {
    var active = document.activeElement;
    if (active && typeof active.blur === 'function') active.blur();
    var formScroll = byId('form-scroll');
    if (formScroll) formScroll.scrollTop = 0;
    await switchTo(name || RICH_NAME);
    await gotoPage(1);
    await resetZoom();
    await sleep(120);
    return state();
  }

  async function switchTo(name) {
    var item = Array.from(document.querySelectorAll('.manuscript-item')).find(function(candidate) {
      var label = candidate.querySelector('.manuscript-name');
      return label && label.textContent.trim() === name;
    });
    if (!item) throw new Error('没有找到稿件：' + name);
    if (!item.classList.contains('is-active')) {
      item.click();
      await sleep(450);
    }
    await waitFor(function() {
      return byId('editor-manuscript-name') &&
        byId('editor-manuscript-name').textContent.trim() === name &&
        byId('preview-page-badge') &&
        byId('preview-page-badge').textContent.trim() !== '排版中…' &&
        document.querySelectorAll('#preview-canvas .resume-page').length > 0;
    }, 4000, '切换稿件超时：' + name);
    await sleep(120);
    return state();
  }

  async function gotoPage(page) {
    var select = byId('page-select');
    if (!select) throw new Error('页码选择器不存在');
    select.value = String(page);
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await sleep(180);
    await waitFor(function() {
      return currentPage() === page && document.querySelectorAll('#preview-canvas .resume-page').length === 1;
    }, 1800, '切换预览页超时：第 ' + page + ' 页');
    await sleep(80);
    return state();
  }

  function findBlock(locator) {
    var list = blocks();
    return list.find(function(block) {
      if (locator.id && block.getAttribute('data-resume-block') !== locator.id) return false;
      if (locator.section && block.getAttribute('data-resume-section') !== locator.section) return false;
      if (locator.group && block.getAttribute('data-resume-group') !== locator.group) return false;
      if (locator.textIncludes && !block.textContent.includes(locator.textIncludes)) return false;
      return true;
    }) || null;
  }

  function leafByText(block, needle) {
    var leaves = Array.from(block.querySelectorAll('*')).filter(function(element) {
      return !element.children.length && element.textContent.trim();
    });
    var exact = leaves.find(function(element) { return element.textContent.trim() === needle; });
    if (exact) return exact;
    return leaves.find(function(element) { return element.textContent.includes(needle); }) || null;
  }

  async function clickBlock(locator, leafText) {
    var block = findBlock(locator);
    if (!block) throw new Error('没有找到预览块：' + JSON.stringify(locator));
    var target = leafText ? leafByText(block, leafText) : null;
    if (!target) target = block;
    target.click();
    await sleep(320);
    var result = state();
    result.blockId = block.getAttribute('data-resume-block');
    result.clickedText = target.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
    return result;
  }

  async function focusField(selector, index) {
    var fields = Array.from(document.querySelectorAll('#form-panel ' + selector));
    if (!fields.length) throw new Error('没有找到表单字段：' + selector);
    var field = fields[Number(index) || 0];
    if (!field) throw new Error('表单字段索引超出范围：' + selector + '[' + index + ']');
    field.focus();
    field.dispatchEvent(new FocusEvent('focusin', { bubbles: true, composed: true }));
    await sleep(330);
    var result = state();
    result.focusedValue = typeof field.value === 'string' ? field.value : '';
    return result;
  }

  async function zoom100() {
    var label = byId('zoom-reset-btn');
    if (!label) throw new Error('缩放控件不存在');
    for (var i = 0; i < 18 && label.textContent.trim() !== '100%'; i += 1) {
      byId('zoom-in-btn').click();
      await sleep(50);
    }
    await sleep(120);
    return state();
  }

  async function resetZoom() {
    if (byId('zoom-reset-btn')) byId('zoom-reset-btn').click();
    await sleep(140);
    return state();
  }

  async function prepareBlockClick(locator, leafText) {
    var block = findBlock(locator);
    if (!block) throw new Error('没有找到可点击预览块：' + JSON.stringify(locator));
    var stage = byId('preview-stage');
    if (!stage) throw new Error('预览容器不存在');
    var target = leafText ? leafByText(block, leafText) : block;
    if (!target) target = block;
    var stageRect = stage.getBoundingClientRect();
    var blockRect = target.getBoundingClientRect();
    if (blockRect.top < stageRect.top + 24) {
      stage.scrollTop += blockRect.top - stageRect.top - 40;
    } else if (blockRect.bottom > stageRect.bottom - 24) {
      stage.scrollTop += blockRect.bottom - stageRect.bottom + 40;
    }
    if (blockRect.left < stageRect.left + 24) {
      stage.scrollLeft += blockRect.left - stageRect.left - 40;
    } else if (blockRect.right > stageRect.right - 24) {
      stage.scrollLeft += blockRect.right - stageRect.right + 40;
    }
    await sleep(160);
    blockRect = target.getBoundingClientRect();
    var x = blockRect.left + blockRect.width / 2;
    var y = blockRect.top + blockRect.height / 2;
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
      throw new Error('预览块不在可视区域：' + JSON.stringify({ x: x, y: y, rect: blockRect.toJSON() }));
    }
    return {
      x: Math.round(x),
      y: Math.round(y),
      blockId: block.getAttribute('data-resume-block'),
      targetTag: target.tagName,
      targetClass: typeof target.className === 'string' ? target.className : '',
      rect: {
        left: Math.round(blockRect.left),
        top: Math.round(blockRect.top),
        right: Math.round(blockRect.right),
        bottom: Math.round(blockRect.bottom)
      }
    };
  }

  async function auditMetadata(names) {
    var failures = [];
    var unknownSections = [];
    var pagesAudited = 0;
    var blockCount = 0;
    var pageCounts = [];
    var namesSeen = manuscriptNames();
    if (namesSeen.length !== names.length) {
      failures.push('稿件数量应为 ' + names.length + '，实际为 ' + namesSeen.length);
    }
    for (var i = 0; i < names.length; i += 1) {
      await switchTo(names[i]);
      var total = totalPages();
      pageCounts.push(total);
      if (total < 1) {
        failures.push(names[i] + ' 没有生成预览页');
        continue;
      }
      for (var page = 1; page <= total; page += 1) {
        await gotoPage(page);
        var annotated = blocks();
        var allBlocks = document.querySelectorAll('#preview-canvas .resume-page .resume-block');
        if (annotated.length !== allBlocks.length) {
          failures.push(names[i] + ' 第 ' + page + ' 页有 ' + (allBlocks.length - annotated.length) + ' 个块未标注');
        }
        if (!annotated.length) {
          failures.push(names[i] + ' 第 ' + page + ' 页没有可定位内容块');
        }
        annotated.forEach(function(block) {
          var id = block.getAttribute('data-resume-block');
          var section = block.getAttribute('data-resume-section');
          var group = block.getAttribute('data-resume-group');
          var missing = [];
          if (!id) missing.push('block');
          if (!section) missing.push('section');
          if (!group) missing.push('group');
          if (!block.hasAttribute('data-resume-type')) missing.push('type');
          if (missing.length) {
            failures.push(names[i] + ' 第 ' + page + ' 页块 ' + (id || '(无 id)') + ' 缺少：' + missing.join('/'));
          }
          if (section && !KNOWN_SECTIONS[section] && unknownSections.indexOf(section) === -1) {
            unknownSections.push(section);
          }
        });
        pagesAudited += 1;
        blockCount += annotated.length;
      }
    }
    return {
      passed: failures.length === 0,
      names: namesSeen,
      pagesAudited: pagesAudited,
      blockCount: blockCount,
      pageCounts: pageCounts,
      failures: failures.slice(0, 20),
      unknownSections: unknownSections
    };
  }

  window.__ResumeLocatorTests = {
    richName: RICH_NAME,
    sleep: sleep,
    waitFor: waitFor,
    state: state,
    totalPages: totalPages,
    currentPage: currentPage,
    manuscriptNames: manuscriptNames,
    switchTo: switchTo,
    resetContext: resetContext,
    gotoPage: gotoPage,
    blocks: blocks,
    findBlock: findBlock,
    clickBlock: clickBlock,
    focusField: focusField,
    zoom100: zoom100,
    resetZoom: resetZoom,
    prepareBlockClick: prepareBlockClick,
    auditMetadata: auditMetadata
  };
})();
