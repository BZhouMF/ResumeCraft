(function() {
  'use strict';

  var PAGE_WIDTH = 800;
  var PAGE_HEIGHT = 1123;
  // 拟合容差取 0：scrollHeight/clientHeight 为取整值，若允许 1–2px 容差，
  // 实际溢出可达 3px，末行文字会越出槽位边界（逐元素检查容差为 2px）。
  var FIT_TOLERANCE = 0;

  var SECTION_TITLES = {
    education: '教育背景',
    skills: '专业技能',
    experience: '实习工作经历',
    projects: '项目经历',
    campus: '校园经历',
    papers: '论文',
    patents: '专利',
    copyrights: '著作权',
    honors: '荣誉证书',
    certificates: '技能证书',
    selfIntro: '自我评价'
  };

  var DEFAULT_LAYOUT = {
    main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights'],
    sidebar: ['honors', 'certificates', 'selfIntro']
  };

  function text(value) {
    return value == null ? '' : String(value).trim();
  }

  function hasText(value) {
    return text(value) !== '';
  }

  function normalizeList(input, fields) {
    if (!Array.isArray(input)) return [];
    return input
      .map(function(record) {
        var normalized = {};
        fields.forEach(function(field) {
          normalized[field] = text(record && record[field]);
        });
        return normalized;
      })
      .filter(function(record) {
        return fields.some(function(field) { return hasText(record[field]); });
      });
  }

  function normalizeResumeData(input) {
    var source = input || {};
    return {
      fullname: text(source.fullname),
      age: text(source.age),
      politicalStatus: text(source.politicalStatus),
      phone: text(source.phone),
      email: text(source.email),
      jobIntention: text(source.jobIntention),
      address: text(source.address),
      website: text(source.website),
      avatar: text(source.avatar),
      education: normalizeList(source.education, ['start', 'end', 'school', 'major', 'courses']),
      experience: normalizeList(source.experience, ['start', 'end', 'company', 'position', 'description']),
      projects: normalizeList(source.projects, ['name', 'start', 'end', 'role', 'description']),
      campus: normalizeList(source.campus, ['name', 'start', 'end', 'role', 'description']),
      papers: normalizeList(source.papers, ['title', 'journal', 'date', 'authorOrder', 'indexType', 'doi']),
      patents: normalizeList(source.patents, ['name', 'number', 'date', 'type', 'status', 'inventorOrder']),
      copyrights: normalizeList(source.copyrights, ['name', 'number', 'date']),
      skills: text(source.skills),
      honors: text(source.honors),
      certificates: text(source.certificates),
      selfIntro: text(source.selfIntro)
    };
  }

  function dateRange(start, end) {
    if (start && end) return start + ' - ' + end;
    return start || end || '';
  }

  function splitLines(value) {
    return text(value).split(/\r?\n+/).map(text).filter(Boolean);
  }

  function block(id, type, slot, properties) {
    return Object.assign({
      id: id,
      groupId: id,
      type: type,
      slot: slot,
      keepWithNext: false,
      splittable: false
    }, properties || {});
  }

  function sectionBlock(id, slot) {
    return block('section:' + id, 'section', slot, {
      sectionId: id,
      title: SECTION_TITLES[id],
      keepWithNext: true
    });
  }

  function bodyBlocks(groupId, description, contextLabel) {
    return splitLines(description).map(function(part, index) {
      return block(groupId + ':body:' + index, index === 0 && part.indexOf('•') === 0 ? 'bullet' : 'paragraph', 'main', {
        groupId: groupId,
        text: part,
        contextLabel: contextLabel,
        splittable: true
      });
    });
  }

  function buildSection(sectionId, data) {
    var blocks = [];
    var records;

    if (sectionId === 'education') {
      records = data.education;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.school || '教育经历',
          subtitle: record.major,
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        if (record.courses) {
          blocks.push(block(id + ':body', 'paragraph', 'main', {
            groupId: id,
            text: '主修课程：' + record.courses,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
      });
      return blocks;
    }

    if (sectionId === 'skills') {
      var skills = data.skills.split(/[,，\n]+/).map(text).filter(Boolean);
      if (!skills.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      blocks.push(block('skills:chips', 'chips', 'main', {
        groupId: 'skills',
        contextLabel: SECTION_TITLES.skills,
        items: skills,
        splittable: true
      }));
      return blocks;
    }

    if (sectionId === 'experience') {
      records = data.experience;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var title = record.company || record.position;
        if (!title && !record.description) return;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: title,
          subtitle: record.company ? record.position : '',
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, title));
      });
      return blocks;
    }

    if (sectionId === 'projects') {
      records = data.projects;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || '项目经历',
          subtitle: record.role,
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
      });
      return blocks;
    }

    if (sectionId === 'campus') {
      records = data.campus;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || '校园经历',
          subtitle: record.role,
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
      });
      return blocks;
    }

    if (sectionId === 'papers') {
      records = data.papers;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var meta = [record.journal, record.date, record.authorOrder, record.indexType].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.title || '论文',
          subtitle: meta,
          keepWithNext: Boolean(record.doi)
        }));
        if (record.doi) {
          blocks.push(block(id + ':link', 'link', 'main', {
            groupId: id,
            text: record.doi,
            contextLabel: record.title,
            splittable: true
          }));
        }
      });
      return blocks;
    }

    if (sectionId === 'patents') {
      records = data.patents;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var meta = [record.number, record.date, record.type, record.status, record.inventorOrder].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || '专利',
          subtitle: meta
        }));
      });
      return blocks;
    }

    if (sectionId === 'copyrights') {
      records = data.copyrights;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var meta = [record.number, record.date].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || '著作权',
          subtitle: meta
        }));
      });
      return blocks;
    }

    // 荣誉、证书、自我评价既可作为侧栏内容流，也可作为主栏正式板块。
    // 单栏模板通过 layout.main 引用它们，保证内容完整呈现。
    if (sectionId === 'honors') {
      var honorItems = splitLines(data.honors);
      if (!honorItems.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      honorItems.forEach(function(item, index) {
        blocks.push(block('honors:' + index, 'line', 'main', {
          groupId: 'honors',
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'certificates') {
      var certificateItems = splitLines(data.certificates);
      if (!certificateItems.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      certificateItems.forEach(function(item, index) {
        blocks.push(block('certificates:' + index, 'line', 'main', {
          groupId: 'certificates',
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'selfIntro' && data.selfIntro) {
      blocks.push(sectionBlock(sectionId, 'main'));
      blocks.push(block('selfIntro:0', 'paragraph', 'main', {
        groupId: 'selfIntro',
        text: data.selfIntro,
        contextLabel: SECTION_TITLES.selfIntro,
        splittable: true
      }));
    }

    return blocks;
  }

  function buildSidebarSection(sectionId, data) {
    var items = [];
    if (sectionId === 'honors') items = splitLines(data.honors);
    if (sectionId === 'certificates') items = splitLines(data.certificates);

    if (items.length) {
      var blocks = [sectionBlock(sectionId, 'sidebar')];
      items.forEach(function(item, index) {
        blocks.push(block(sectionId + ':' + index, 'line', 'sidebar', {
          groupId: sectionId,
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'selfIntro' && data.selfIntro) {
      return [
        sectionBlock(sectionId, 'sidebar'),
        block('selfIntro:0', 'paragraph', 'sidebar', {
          groupId: 'selfIntro',
          text: data.selfIntro,
          contextLabel: '自我评价',
          splittable: true
        })
      ];
    }

    return [];
  }

  function buildBlockPlan(data, template) {
    var layout = template.layout || DEFAULT_LAYOUT;
    var sidebar = [];
    var main = [];

    sidebar.push(block('profile', 'profile', 'sidebar', {
      fullname: data.fullname,
      age: data.age,
      jobIntention: data.jobIntention,
      politicalStatus: data.politicalStatus,
      avatar: data.avatar,
      keepWithNext: true
    }));

    var contactItems = [
      data.phone ? { label: '电话', value: data.phone } : null,
      data.email ? { label: '邮箱', value: data.email } : null,
      data.website ? { label: '网站', value: data.website, link: true } : null,
      data.address ? { label: '地址', value: data.address } : null
    ].filter(Boolean);
    if (contactItems.length) {
      sidebar.push(block('contact', 'contact', 'sidebar', {
        groupId: 'contact',
        items: contactItems,
        keepWithNext: true
      }));
    }

    (layout.sidebar || []).forEach(function(sectionId) {
      sidebar = sidebar.concat(buildSidebarSection(sectionId, data));
    });

    (layout.main || DEFAULT_LAYOUT.main).forEach(function(sectionId) {
      main = main.concat(buildSection(sectionId, data));
    });

    return { main: main, sidebar: sidebar };
  }

  function resolveTemplate(templateId) {
    var template = window.ResumeTemplates && window.ResumeTemplates[templateId];
    if (!template || typeof template.renderPage !== 'function') {
      throw new Error('未找到排版模板: ' + templateId);
    }
    return template;
  }

  function pageModel(number, mainBlocks, sidebarBlocks, fullname) {
    return {
      number: number,
      mainBlocks: mainBlocks || [],
      sidebarBlocks: sidebarBlocks || [],
      fullname: fullname || ''
    };
  }

  function createMeasurer(template) {
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PAGE_WIDTH +
      'px;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(host);

    return {
      warm: async function(plan, fullname) {
        host.innerHTML = template.renderPage(pageModel(1, plan.main, plan.sidebar, fullname));
        await new Promise(function(resolve) { setTimeout(resolve, 50); });
        // 续页预热：页眉/页脚与「（续）」标签的样式类必须在同步测量前
        // 由 Tailwind JIT 生成，否则续页会被按偏小的样式装填导致最终溢出。
        var sample = [];
        var seen = {};
        (plan.main || []).concat(plan.sidebar || []).forEach(function(block) {
          var labelTypes = { paragraph: 1, bullet: 1, link: 1, chips: 1, line: 1 };
          if (!labelTypes[block.type] || seen[block.type]) return;
          seen[block.type] = true;
          sample.push(Object.assign({}, block, { slot: 'main', continued: true, contextLabel: '样式预热' }));
          sample.push(Object.assign({}, block, { slot: 'sidebar', continued: true, contextLabel: '样式预热' }));
        });
        host.innerHTML = template.renderPage(pageModel(2, sample, [], fullname));
        await new Promise(function(resolve) { setTimeout(resolve, 50); });
        host.innerHTML = '';
      },
      fits: function(model, slot) {
        host.innerHTML = template.renderPage(model);
        var content = host.querySelector('[data-slot="' + slot + '"]');
        if (!content) throw new Error('模板缺少槽位: ' + slot);
        return content.scrollHeight <= content.clientHeight + FIT_TOLERANCE;
      },
      destroy: function() {
        host.remove();
      }
    };
  }

  function naturalBoundary(value, maxIndex) {
    var minimum = Math.floor(maxIndex * 0.6);
    var separators = '\n。！？；，,.!?; ';
    for (var index = maxIndex; index > minimum; index -= 1) {
      if (separators.indexOf(value.charAt(index - 1)) !== -1) return index;
    }
    return maxIndex;
  }

  function splitToFit(candidate, taken, fitsCandidate, pageNumber) {
    if (!candidate.splittable) return null;

    if (candidate.type === 'chips' && candidate.items && candidate.items.length > 1) {
      var low = 1;
      var high = candidate.items.length - 1;
      var best = 0;
      while (low <= high) {
        var middle = Math.floor((low + high) / 2);
        var chipsCandidate = Object.assign({}, candidate, {
          items: candidate.items.slice(0, middle)
        });
        if (fitsCandidate(taken.concat([chipsCandidate]))) {
          best = middle;
          low = middle + 1;
        } else {
          high = middle - 1;
        }
      }
      if (!best) return null;
      return [
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-a',
          items: candidate.items.slice(0, best)
        }),
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-b',
          items: candidate.items.slice(best),
          continued: true
        })
      ];
    }

    var original = text(candidate.text);
    if (!original) return null;
    var lowChar = 1;
    var highChar = original.length - 1;
    var bestChar = 0;
    while (lowChar <= highChar) {
      var middleChar = Math.floor((lowChar + highChar) / 2);
      var textCandidate = Object.assign({}, candidate, {
        text: original.slice(0, middleChar)
      });
      if (fitsCandidate(taken.concat([textCandidate]))) {
        bestChar = middleChar;
        lowChar = middleChar + 1;
      } else {
        highChar = middleChar - 1;
      }
    }
    if (!bestChar) return null;

    var boundary = naturalBoundary(original, bestChar);
    var prefix = original.slice(0, boundary).trimEnd();
    var remainder = original.slice(boundary).trimStart();
    if (!prefix || !remainder) return null;

    return [
      Object.assign({}, candidate, {
        id: candidate.id + ':part-' + pageNumber + '-a',
        text: prefix
      }),
      Object.assign({}, candidate, {
        id: candidate.id + ':part-' + pageNumber + '-b',
        text: remainder,
        continued: true
      })
    ];
  }

  function packPage(blocks, pageNumber, sidebarBlocks, fullname, template, measurer, slot) {
    var taken = [];
    var warnings = [];
    var cursor = 0;
    var remaining = blocks.slice();

    function fits(candidateBlocks) {
      var model = slot === 'main'
        ? pageModel(pageNumber, candidateBlocks, sidebarBlocks, fullname)
        : pageModel(pageNumber, sidebarBlocks, candidateBlocks, fullname);
      return measurer.fits(model, slot);
    }

    while (cursor < remaining.length) {
      var candidate = remaining[cursor];
      if (fits(taken.concat([candidate]))) {
        taken.push(candidate);
        cursor += 1;
        continue;
      }

      var split = splitToFit(candidate, taken, fits, pageNumber);
      if (split) {
        taken.push(split[0]);
        remaining.splice(cursor, 1, split[1]);
      }
      break;
    }

    remaining = remaining.slice(cursor);
    if (!taken.length && remaining.length) {
      var forced = remaining.shift();
      taken.push(forced);
      if (!fits(taken)) {
        warnings.push('第 ' + pageNumber + ' 页有无法继续拆分的内容，请检查字号或内容');
      }
    }

    while (taken.length && remaining.length && taken[taken.length - 1].keepWithNext) {
      remaining.unshift(taken.pop());
    }

    return {
      taken: taken,
      remaining: remaining,
      warnings: warnings
    };
  }

  function paginateMain(blocks, sidePage1, fullname, template, measurer) {
    var pages = [];
    var remaining = blocks.slice();
    var warnings = [];
    var pageNumber = 1;

    while (remaining.length || pageNumber === 1) {
      var sidebarBlocks = pageNumber === 1 ? sidePage1 : [];
      var packed = packPage(remaining, pageNumber, sidebarBlocks, fullname, template, measurer, 'main');

      if (packed.taken.length || sidebarBlocks.length || pageNumber === 1) {
        pages.push(pageModel(pageNumber, packed.taken, sidebarBlocks, fullname));
        warnings = warnings.concat(packed.warnings);
        remaining = packed.remaining;
        pageNumber += 1;
      } else {
        remaining = packed.remaining;
      }
    }

    return { pages: pages, warnings: warnings };
  }

  function appendSidebarOverflow(mainBlocks, overflowBlocks) {
    if (!overflowBlocks.length) return mainBlocks;
    var supplement = [block('supplement:title', 'section', 'main', {
      sectionId: 'supplement',
      title: '补充信息',
      keepWithNext: true
    })];

    overflowBlocks.forEach(function(item, index) {
      supplement.push(Object.assign({}, item, {
        id: 'supplement:' + index + ':' + item.id,
        slot: 'main',
        offsetInGroup: item.offsetInGroup || 0
      }));
    });
    return mainBlocks.concat(supplement);
  }

  async function waitForReady(avatar) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    if (avatar) {
      await new Promise(function(resolve) {
        var image = new Image();
        image.onload = resolve;
        image.onerror = resolve;
        image.src = avatar;
      });
    }
    await new Promise(function(resolve) {
      requestAnimationFrame(function() { requestAnimationFrame(resolve); });
    });
  }

  function toPageElements(models, template) {
    var host = document.createElement('div');
    return models.map(function(model, index) {
      host.innerHTML = template.renderPage(model);
      var element = host.firstElementChild;
      element.dataset.pageNum = String(model.number);
      element.dataset.slotSummary = '正文 ' + model.mainBlocks.length + ' 块 · 侧栏 ' + model.sidebarBlocks.length + ' 块';
      element.dataset.lastPage = index === models.length - 1 ? 'true' : 'false';
      return element;
    });
  }

  function validatePages(pageElements, template) {
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PAGE_WIDTH +
      'px;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(host);

    var warnings = [];
    try {
      pageElements.forEach(function(page) {
        host.replaceChildren(page.cloneNode(true));
        host.querySelectorAll('[data-slot]').forEach(function(slot) {
          if (slot.scrollHeight > slot.clientHeight + FIT_TOLERANCE) {
            warnings.push('第 ' + page.dataset.pageNum + ' 页存在异常溢出');
          }
        });
      });
    } finally {
      host.remove();
    }
    return warnings;
  }

  async function renderResume(options) {
    var startedAt = performance.now();
    var template = resolveTemplate(options.templateId);
    var data = normalizeResumeData(options.data);
    var blockPlan = buildBlockPlan(data, template);

    await waitForReady(data.avatar);
    var measurer = createMeasurer(template);
    var sidebarPage1;
    var sidebarOverflow;
    var warnings = [];

    try {
      await measurer.warm(blockPlan, data.fullname);
      var sidebarPacked = packPage(
        blockPlan.sidebar,
        1,
        [],
        data.fullname,
        template,
        measurer,
        'sidebar'
      );
      sidebarPage1 = sidebarPacked.taken;
      sidebarOverflow = sidebarPacked.remaining;
      warnings = warnings.concat(sidebarPacked.warnings);

      var mainWithSupplement = appendSidebarOverflow(blockPlan.main, sidebarOverflow);
      var paginated = paginateMain(mainWithSupplement, sidebarPage1, data.fullname, template, measurer);
      warnings = warnings.concat(paginated.warnings);

      var pages = toPageElements(paginated.pages, template);
      warnings = warnings.concat(validatePages(pages, template));

      return {
        pages: pages,
        warnings: warnings,
        stats: {
          durationMs: performance.now() - startedAt,
          mainBlocks: blockPlan.main.length,
          sidebarBlocks: blockPlan.sidebar.length,
          sidebarOverflowBlocks: sidebarOverflow.length
        }
      };
    } finally {
      measurer.destroy();
    }
  }

  window.ResumeLayout = {
    renderResume: renderResume,
    normalizeResumeData: normalizeResumeData
  };
})();
