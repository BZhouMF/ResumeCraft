// 模板 13：技能工种 —— 深色侧栏放执照/证书/技能，右侧工作经历时间线。
// 面向蓝领、技工、护理、设备操作等岗位：证书优先、字号大、对比强，不追求学术式长段落。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',Arial,sans-serif";

  var INK = '#111827';
  var BODY = '#374151';
  var MUTED = '#6B7280';
  var PAPER = '#FFFFFF';
  var COAL = '#1F2937';
  var COAL_DEEP = '#111827';
  var ORANGE = '#F97316';
  var ORANGE_SOFT = '#FFF7ED';
  var LINE = '#E5E7EB';

  var TITLES = {
    education: ['教育背景', 'Education'],
    experience: ['工作经历', 'Experience'],
    projects: ['代表项目', 'Selected Projects'],
    campus: ['社会活动', 'Activities'],
    certificates: ['执照与证书', 'Licenses & Certifications'],
    skills: ['技能清单', 'Skills'],
    honors: ['荣誉奖项', 'Honors & Awards'],
    papers: ['论文', 'Publications'],
    patents: ['专利', 'Patents'],
    copyrights: ['著作权', 'Copyrights'],
    selfIntro: ['个人简介', 'Profile']
  };

  function sectionLabel(block) {
    var pair = TITLES[block.sectionId];
    return pair ? S.t(pair[0], pair[1]) : block.title;
  }

  function inSidebar(block) {
    return block.slot !== 'main';
  }

  function renderSection(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mt-5 mb-2">' +
        '<div class="flex items-center gap-2">' +
          '<span class="flex-shrink-0" style="width:3px;height:12px;background:' + ORANGE + ';"></span>' +
          '<h2 class="text-[11px] leading-4 font-bold tracking-[0.16em] uppercase" style="color:#FFFFFF;">' +
            S.escapeHtml(sectionLabel(block)) +
          '</h2>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2">' +
      '<div class="flex items-center gap-2">' +
        '<span class="flex-shrink-0" style="width:4px;height:14px;background:' + ORANGE + ';"></span>' +
        '<h2 data-rs-accent="title" class="text-[12px] leading-4 font-extrabold tracking-[0.12em] uppercase" style="color:' + INK + ';">' +
          S.escapeHtml(sectionLabel(block)) +
        '</h2>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div style="width:72px;height:72px;border-radius:12px;overflow:hidden;border:2px solid ' + ORANGE + ';margin-bottom:12px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block">' +
      avatar +
      '<h2 class="text-[25px] leading-[31px] font-extrabold break-words" style="color:#FFFFFF;">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<div class="mt-1 inline-block px-2 py-0.5 text-[12px] leading-5 font-bold break-words" style="background:' + ORANGE + ';color:#FFFFFF;">' +
            S.escapeHtml(block.jobIntention) +
          '</div>'
        : '') +
      (meta.length
        ? '<div class="mt-2 text-[10.5px] leading-4 break-words" style="color:rgba(255,255,255,0.58);">' + S.escapeHtml(meta.join(' · ')) + '</div>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/25 underline-offset-2 break-all" style="color:rgba(255,255,255,0.86);">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words" style="color:rgba(255,255,255,0.86);">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-2 mb-1 text-[10.5px] leading-4">' +
        '<i class="fa ' + (icons[item.kind] || 'fa-circle') + ' flex-shrink-0" style="width:11px;color:' + ORANGE + ';font-size:10px;line-height:16px;"></i>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3">' + rows + '</div>';
  }

  function renderEntry(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-2.5">' +
        '<div data-rs-font="entry" class="text-[12px] leading-[17px] font-bold break-words" style="color:#FFFFFF;">' + S.escapeHtml(block.title) + '</div>' +
        (block.subtitle ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 break-words" style="color:' + ORANGE + ';">' + S.escapeHtml(block.subtitle) + '</div>' : '') +
        (block.date ? '<div data-rs-font="subtitle" class="text-[10px] leading-4 break-words" style="color:rgba(255,255,255,0.52);">' + S.escapeHtml(block.date) + '</div>' : '') +
      '</div>';
    }
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[130px] flex-shrink-0 font-bold" style="color:' + ORANGE + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="min-w-0 flex-1">' +
          '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold break-words" style="color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
          (block.subtitle ? '<div data-rs-font="subtitle" class="text-[11px] leading-[16px] break-words" style="color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>' : '') +
        '</div>' +
        date +
      '</div>' +
    '</div>';
  }

  function renderParagraph(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-1.5 text-[11px] leading-[17px]" style="color:rgba(255,255,255,0.78);">' +
        S.continuedLabel(block, 'text-white/35') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</div>' +
      '</div>';
    }
    var bullet = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + ORANGE + ';">▪</span>'
      : '<span class="flex-shrink-0" style="width:3px;height:3px;background:' + ORANGE + ';margin-top:8px;"></span>';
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + ORANGE + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[10.5px] leading-4">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="min-w-0 break-all" style="color:' + (inSidebar(block) ? 'rgba(255,255,255,0.8)' : MUTED) + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    if (inSidebar(block)) {
      if (block.chipStyle === 'inline') {
        return '<div class="resume-block mb-2">' +
          S.continuedLabel(block, 'text-white/35') +
          '<div class="text-[10.5px] leading-[17px] break-words" style="color:#FDBA74;overflow-wrap:anywhere;word-break:break-word;">' +
            block.items.map(S.escapeHtml).join('<span style="color:rgba(249,115,22,0.6);"> · </span>') +
          '</div>' +
        '</div>';
      }
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-white/35') +
        '<div class="flex flex-wrap gap-1.5">' +
          block.items.map(function(item) {
            return '<span class="inline-block max-w-full px-2 py-0.5 text-[10.5px] leading-4 font-semibold break-words" style="border:1px solid rgba(249,115,22,0.55);color:#FDBA74;">' +
              S.escapeHtml(item) +
            '</span>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    if (block.chipStyle === 'inline') {
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-gray-300') +
        '<div class="text-[11px] leading-[18px] font-semibold break-words" style="color:#9A3412;overflow-wrap:anywhere;word-break:break-word;">' +
          block.items.map(S.escapeHtml).join('<span style="color:#FDBA74;"> · </span>') +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full px-2.5 py-1 text-[10.5px] leading-4 font-semibold break-words" style="background:' + ORANGE_SOFT + ';border:1px solid #FED7AA;color:#9A3412;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    if (inSidebar(block)) {
      return '<div class="resume-block mb-1.5 text-[10.5px] leading-[16px]" style="color:rgba(255,255,255,0.82);">' +
        S.continuedLabel(block, 'text-white/35') +
        '<div class="flex items-start gap-2">' +
          '<span class="flex-shrink-0" style="color:' + ORANGE + ';">▪</span>' +
          '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</span>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-1.5 text-[11px] leading-[17px]" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + ORANGE + ';">▪</span>' +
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
          '<aside style="width:272px;height:100%;flex-shrink:0;min-width:0;padding:30px 22px;box-sizing:border-box;overflow:hidden;background:' + COAL + ';border-right:5px solid ' + ORANGE + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
            '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:30px 30px 0;box-sizing:border-box;">' +
              '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
                renderBlocks(model.mainBlocks) +
              '</div>' +
            '</div>' +
            '<footer style="flex-shrink:0;height:34px;padding:0 30px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
              '<span class="text-[9.5px]" style="color:' + MUTED + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
              '<span class="text-[9.5px] font-semibold" style="color:' + ORANGE + ';">' + S.pageText(model.number) + '</span>' +
            '</footer>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<div style="flex-shrink:0;height:8px;background:' + COAL + ';border-bottom:3px solid ' + ORANGE + ';"></div>' +
        '<header style="flex-shrink:0;height:52px;padding:0 34px;display:flex;justify-content:space-between;align-items:center;">' +
          '<span class="text-[12px] font-extrabold break-words" style="color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[9.5px] font-semibold" style="color:' + ORANGE + ';">' + S.t('工作经历续页', 'EXPERIENCE · CONTINUED') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:8px 34px 0;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;height:34px;padding:0 34px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
          '<span class="text-[9.5px]" style="color:' + MUTED + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[9.5px] font-semibold" style="color:' + ORANGE + ';">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['13'] = {
    id: '13',
    name: '技能工种',
    description: '深色证书侧栏与橙色工作经历时间线，适合技工、护理与操作岗',
    colors: { main: '#F97316', accent: '#1F2937', light: '#FFF7ED', dark: '#111827' },
    features: { variants: { skillStyle: ['inline'] } },
    layout: {
      main: ['experience', 'education', 'languages', 'transition', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'selfIntro', 'referees'],
      sidebar: ['certificates', 'skills', 'honors']
    },
    renderPage: renderPage
  };
})();
