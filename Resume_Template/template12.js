// 模板 12：高管摘要 —— 深墨绿侧栏放履历要素，右侧以「核心成就」开篇，再接管理经历时间线。
// 与模板 4（深蓝墨金）的区别在信息结构：摘要置顶、教育/证书/荣誉收进侧栏，正文留给业绩。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',Arial,sans-serif";
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";

  var INK = '#14201D';
  var BODY = '#374151';
  var MUTED = '#6B7280';
  var PAPER = '#FFFFFF';
  var GREEN = '#123B32';
  var GREEN_DEEP = '#0B2A23';
  var GOLD = '#C9A227';
  var GOLD_SOFT = '#F7F3E6';
  var LINE = '#E5E7EB';

  var TITLES = {
    education: ['教育背景', 'Education'],
    experience: ['管理经历', 'Experience'],
    projects: ['代表项目', 'Selected Projects'],
    skills: ['专业能力', 'Core Skills'],
    campus: ['社会活动', 'Affiliations'],
    certificates: ['资质认证', 'Certifications'],
    honors: ['荣誉奖项', 'Honors & Awards'],
    papers: ['论文', 'Publications'],
    patents: ['专利', 'Patents'],
    copyrights: ['著作权', 'Copyrights']
  };

  function sectionLabel(block) {
    var pair = TITLES[block.sectionId];
    return pair ? S.t(pair[0], pair[1]) : block.title;
  }

  function inSidebar(block) {
    return block.slot !== 'main';
  }

  function isSummarySection(block) {
    return block.sectionId === 'selfIntro';
  }

  function renderSection(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mt-5 mb-2">' +
        '<h2 class="text-[10.5px] leading-4 font-bold tracking-[0.18em] uppercase" style="color:' + GOLD + ';">' +
          S.escapeHtml(sectionLabel(block)) +
        '</h2>' +
        '<span class="block mt-1" style="width:26px;height:1px;background:rgba(201,162,39,0.55);"></span>' +
      '</div>';
    }
    if (isSummarySection(block)) {
      return '<div class="resume-block mb-1">' +
        '<div class="flex items-center gap-2">' +
          '<span class="flex-shrink-0" style="width:3px;height:13px;background:' + GOLD + ';"></span>' +
          '<h2 class="text-[11.5px] leading-4 font-bold tracking-[0.16em] uppercase" style="color:' + GREEN + ';">' +
            S.t('核心成就', 'Executive Summary') +
          '</h2>' +
          '<span class="flex-1" style="height:1px;background:' + LINE + ';"></span>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2">' +
      '<div class="flex items-baseline gap-3">' +
        '<h2 data-rs-accent="title" class="text-[11.5px] leading-4 font-bold tracking-[0.14em] uppercase flex-shrink-0" style="color:' + GREEN + ';">' +
          S.escapeHtml(sectionLabel(block)) +
        '</h2>' +
        '<span class="flex-1" style="height:1px;background:' + LINE + ';"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div style="width:78px;height:78px;border-radius:50%;overflow:hidden;border:2px solid rgba(201,162,39,0.65);margin-bottom:14px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block">' +
      avatar +
      '<h2 class="text-[27px] leading-[33px] font-bold break-words tracking-[0.02em]" style="font-family:' + SERIF + ';color:#FFFFFF;">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      '<span class="block mt-2 mb-2" style="width:34px;height:2px;background:' + GOLD + ';"></span>' +
      (block.jobIntention
        ? '<div class="text-[12px] leading-[17px] font-semibold break-words" style="color:' + GOLD + ';">' + S.escapeHtml(block.jobIntention) + '</div>'
        : '') +
      (meta.length
        ? '<div class="mt-1.5 text-[10.5px] leading-4 break-words" style="color:rgba(255,255,255,0.55);">' + S.escapeHtml(meta.join(' · ')) + '</div>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var rows = block.items.map(function(item) {
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/25 underline-offset-2 break-all" style="color:rgba(255,255,255,0.8);">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words" style="color:rgba(255,255,255,0.8);">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-1.5 mb-1 text-[10.5px] leading-4">' +
        '<span class="flex-shrink-0" style="color:' + GOLD + ';">—</span>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3">' + rows + '</div>';
  }

  function renderEntry(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-2.5">' +
        '<div data-rs-font="entry" class="text-[11.5px] leading-[16px] font-bold break-words" style="color:#FFFFFF;">' + S.escapeHtml(block.title) + '</div>' +
        (block.subtitle ? '<div data-rs-font="subtitle" class="text-[10px] leading-4 break-words" style="color:rgba(255,255,255,0.62);">' + S.escapeHtml(block.subtitle) + '</div>' : '') +
        (block.date ? '<div data-rs-font="subtitle" class="text-[9.5px] leading-4 break-words" style="color:rgba(201,162,39,0.85);">' + S.escapeHtml(block.date) + '</div>' : '') +
      '</div>';
    }
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10px] leading-4 text-right break-words max-w-[150px] flex-shrink-0" style="color:' + MUTED + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="min-w-0 flex-1">' +
          '<div data-rs-font="entry" class="text-[12.5px] leading-[18px] font-bold break-words" style="font-family:' + SERIF + ';color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
          (block.subtitle
            ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-[16px] font-semibold break-words" style="color:' + GREEN + ';">' + S.escapeHtml(block.subtitle) + '</div>'
            : '') +
        '</div>' +
        date +
      '</div>' +
    '</div>';
  }

  function renderParagraph(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-1.5 text-[10.5px] leading-[16px]" style="color:rgba(255,255,255,0.72);">' +
        S.continuedLabel(block, 'text-white/30') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</div>' +
      '</div>';
    }
    if (block.groupId === 'selfIntro' || block.groupId === 'selfIntro:0') {
      return '<div class="resume-block mb-1" style="padding:11px 14px;background:' + GOLD_SOFT + ';border-left:3px solid ' + GOLD + ';">' +
        S.continuedLabel(block, 'text-[#9CA3AF]') +
        '<div class="text-[12.5px] leading-[19px] break-words" style="color:' + GREEN_DEEP + ';overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var bullet = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + GOLD + ';">▪</span>'
      : '<span class="flex-shrink-0" style="width:3px;height:3px;background:' + GOLD + ';margin-top:8px;"></span>';
    return '<div class="resume-block mb-1.5 text-[11.5px] leading-[18px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-2">' + bullet +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.url || block.text);
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + GREEN + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[10px] leading-4">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="min-w-0 break-all" style="color:' + (inSidebar(block) ? 'rgba(255,255,255,0.72)' : MUTED) + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    if (inSidebar(block)) {
      if (block.chipStyle === 'inline') {
        return '<div class="resume-block mb-2">' +
          S.continuedLabel(block, 'text-white/30') +
          '<div class="text-[10px] leading-[17px] break-words" style="color:#E7D9A8;overflow-wrap:anywhere;word-break:break-word;">' +
            block.items.map(S.escapeHtml).join('<span style="color:rgba(201,162,39,0.6);"> · </span>') +
          '</div>' +
        '</div>';
      }
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-white/30') +
        '<div class="flex flex-wrap gap-1.5">' +
          block.items.map(function(item) {
            return '<span class="inline-block max-w-full px-1.5 py-0.5 text-[10px] leading-4 break-words" style="border:1px solid rgba(201,162,39,0.42);color:#E7D9A8;">' +
              S.escapeHtml(item) +
            '</span>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    if (block.chipStyle === 'inline') {
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-gray-300') +
        '<div class="text-[11px] leading-[18px] break-words" style="color:' + BODY + ';overflow-wrap:anywhere;word-break:break-word;">' +
          block.items.map(S.escapeHtml).join('<span style="color:' + GOLD + ';"> · </span>') +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full px-2.5 py-1 text-[10.5px] leading-4 font-semibold break-words" style="background:' + GOLD_SOFT + ';border:1px solid #E8DCB5;color:' + GREEN_DEEP + ';">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-1.5 text-[10px] leading-[15px]" style="color:rgba(255,255,255,0.78);">' +
        S.continuedLabel(block, 'text-white/30') +
        '<div class="flex items-start gap-1.5">' +
          '<span class="flex-shrink-0" style="color:' + GOLD + ';">·</span>' +
          '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</span>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-1.5 text-[11px] leading-[17px]" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + GOLD + ';">·</span>' +
        '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</span>' +
      '</div>' +
    '</div>';
  }

  function renderBlock(block) {
    switch (block.type) {
      case 'section': return renderSection(block);
      case 'profile': return renderProfile(block);
      case 'contact': return renderContact(block);
      case 'entry': return renderEntry(block);
      case 'paragraph':
      case 'bullet': return renderParagraph(block);
      case 'link': return renderLink(block);
      case 'chips': return renderChips(block);
      case 'line': return renderLine(block);
      default: return '';
    }
  }

  function renderBlocks(blocks) {
    return (blocks || []).map(function(block) {
      return S.annotateBlock(block, renderBlock(block));
    }).join('');
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside style="width:296px;height:100%;flex-shrink:0;min-width:0;padding:34px 26px;box-sizing:border-box;overflow:hidden;background:' + GREEN + ';border-right:4px solid ' + GOLD + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
            '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:32px 34px 0;box-sizing:border-box;">' +
              '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
                renderBlocks(model.mainBlocks) +
              '</div>' +
            '</div>' +
            '<footer style="flex-shrink:0;height:34px;padding:0 34px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
              '<span class="text-[9.5px]" style="color:' + MUTED + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
              '<span class="text-[9.5px] tracking-[0.12em]" style="color:' + GREEN + ';">' + S.pageText(model.number) + '</span>' +
            '</footer>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;height:100%;min-width:0;">' +
        '<div style="width:12px;height:100%;flex-shrink:0;background:' + GREEN + ';border-right:2px solid ' + GOLD + ';"></div>' +
        '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
          '<header style="flex-shrink:0;height:54px;padding:0 34px;display:flex;justify-content:space-between;align-items:center;">' +
            '<span class="text-[11.5px] font-bold break-words" style="font-family:' + SERIF + ';color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '<span class="text-[9.5px] tracking-[0.18em] uppercase" style="color:' + GREEN + ';">' + S.t('高管摘要 · 续页', 'EXECUTIVE BRIEF') + '</span>' +
          '</header>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:6px 34px 0;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<footer style="flex-shrink:0;height:34px;padding:0 34px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
            '<span class="text-[9.5px]" style="color:' + MUTED + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '<span class="text-[9.5px] tracking-[0.12em]" style="color:' + GREEN + ';">' + S.pageText(model.number) + '</span>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['12'] = {
    id: '12',
    name: '高管摘要',
    description: '墨绿金侧栏与置顶核心成就，正文突出管理业绩与时间线',
    colors: { main: '#123B32', accent: '#C9A227', light: '#F7F3E6', dark: '#0B2A23' },
    features: { variants: { skillStyle: ['inline'], dateStyle: ['dot', 'month'] } },
    layout: {
      main: ['selfIntro', 'experience', 'projects', 'research', 'skills', 'languages', 'transition', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: ['education', 'certificates', 'honors']
    },
    renderPage: renderPage
  };
})();
