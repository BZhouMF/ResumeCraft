// 模板 5：活力橙黑 —— 炭黑页眉页脚色带 + 橙色强调 + 图标章节。
// 参考素材：深色页眉页脚 + 橙色点缀的现代简历（图标方块、技能高亮、上下色带包裹版面）。
// 设计要点：每一页都有炭黑页眉带与页脚带，长简历翻页后视觉完全一致。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var INK = '#2B3440';
  var ORANGE = '#F97316';
  var ORANGE_DEEP = '#C2410C';

  var SECTION_ICONS = {
    education: 'fa-graduation-cap', skills: 'fa-code', experience: 'fa-briefcase',
    projects: 'fa-rocket', campus: 'fa-university', papers: 'fa-file-text-o',
    patents: 'fa-lightbulb-o', copyrights: 'fa-book', honors: 'fa-trophy',
    certificates: 'fa-certificate', selfIntro: 'fa-user', supplement: 'fa-plus-circle'
  };

  function sectionIcon(id) {
    return SECTION_ICONS[id] || 'fa-star';
  }

  function renderSection(block) {
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2.5">' +
        '<span class="inline-flex items-center justify-center flex-shrink-0" style="width:24px;height:24px;border-radius:7px;background:' + ORANGE + ';">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[11px] text-white"></i>' +
        '</span>' +
        '<h2 data-rs-accent="title" class="text-[14.5px] leading-5 font-bold tracking-wide flex-shrink-0" style="color:' + INK + ';">' +
          S.escapeHtml(block.title) +
        '</h2>' +
        '<span class="flex-1" style="height:1px;background:#E2E8F0;"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var inHeader = block.slot !== 'main';
    var avatarBorder = inHeader ? 'rgba(255,255,255,0.35)' : '#FED7AA';
    var avatarBg = inHeader ? 'rgba(255,255,255,0.08)' : '#FFF7ED';
    var avatarIconColor = inHeader ? 'rgba(255,255,255,0.4)' : '#FDBA74';
    var nameColor = inHeader ? '#FFFFFF' : INK;
    var chipBg = inHeader ? 'rgba(255,255,255,0.12)' : '#FEF3E7';
    var chipColor = inHeader ? 'rgba(255,255,255,0.8)' : ORANGE_DEEP;
    var display = block.display || {};
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div style="width:84px;height:84px;border-radius:18px;overflow:hidden;border:2.5px solid ' + avatarBorder + ';flex-shrink:0;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:84px;height:84px;border-radius:18px;border:2.5px solid ' + avatarBorder + ';flex-shrink:0;background:' + avatarBg + ';display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + avatarIconColor + ';"></i>' +
        '</div>';
    var chips = [];
    if (display.age !== false && block.age) chips.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) chips.push(block.politicalStatus);
    return '<div class="resume-block flex items-center gap-5">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[28px] leading-[34px] font-extrabold break-words tracking-wide" style="color:' + nameColor + ';">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        '<div class="mt-1.5 flex flex-wrap items-center gap-1.5">' +
          (block.jobIntention
            ? '<span class="px-2.5 py-0.5 rounded-md text-[12.5px] leading-5 font-semibold text-white break-words" style="background:' + ORANGE + ';">' +
                S.escapeHtml(block.jobIntention) +
              '</span>'
            : '') +
          chips.map(function(chip) {
            return '<span class="px-2 py-0.5 rounded-md text-[10.5px] leading-4 break-words" style="background:' + chipBg + ';color:' + chipColor + ';">' +
              S.escapeHtml(chip) +
            '</span>';
          }).join('') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderContact(block) {
    var inHeader = block.slot !== 'main';
    var chipBg = inHeader ? 'rgba(255,255,255,0.09)' : '#FFF7ED';
    var textColor = inHeader ? 'rgba(255,255,255,0.9)' : INK;
    var linkDeco = inHeader ? 'rgba(255,255,255,0.3)' : '#FDBA74';
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var chips = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var inner = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="break-all underline underline-offset-2" style="color:' + textColor + ';text-decoration-color:' + linkDeco + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words" style="color:' + textColor + ';">' + S.escapeHtml(item.value) + '</span>';
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] leading-4 max-w-full" style="background:' + chipBg + ';">' +
        '<i class="fa ' + icon + ' text-[10px] flex-shrink-0" style="color:' + ORANGE + ';"></i>' +
        '<span class="min-w-0">' + inner + '</span>' +
      '</span>';
    }).join('');
    return '<div class="resume-block flex flex-wrap gap-1.5">' + chips + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] text-gray-500 break-words" style="margin-left:14px;">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0 font-medium" style="color:#94A3B8;">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="flex items-start gap-2 min-w-0 flex-1">' +
          '<span class="flex-shrink-0" style="width:6px;height:6px;background:' + ORANGE + ';margin-top:6px;border-radius:2px;"></span>' +
          '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
        '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + ORANGE + ';">▸</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[19px] ' + (block.muted ? 'text-gray-400' : 'text-gray-600') + '">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-1.5">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.url || block.text);
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + ORANGE_DEEP + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="min-w-0 break-all">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-md px-2.5 py-0.5 text-[10.5px] leading-4 font-medium" style="border:1px solid rgba(249,115,22,0.5);color:' + ORANGE_DEEP + ';background:#FFF7ED;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-[19px] text-gray-600">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + ORANGE + ';">▸</span>' +
        '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</span>' +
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
      return window.ResumeTemplateShared.annotateBlock(block, renderBlock(block));
    }).join('');
  }

  function footerBand(model) {
    return '<footer style="height:30px;flex-shrink:0;background:' + INK + ';display:flex;align-items:center;justify-content:space-between;padding:0 36px;box-sizing:border-box;">' +
      '<span class="text-[10px] tracking-[0.2em] text-white/50">' + S.escapeHtml(model.fullname || '') + '</span>' +
      '<span class="text-[10.5px] font-medium" style="color:' + ORANGE + ';">' + S.pageText(model.number) + '</span>' +
    '</footer>';
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<div style="height:224px;flex-shrink:0;overflow:hidden;background:' + INK + ';padding:26px 36px 20px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;display:flex;flex-direction:column;gap:12px;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div style="height:5px;flex-shrink:0;background:linear-gradient(90deg,' + ORANGE + ',#FBBF24);"></div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 36px 16px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          footerBand(model) +
        '</div>' +
      '</div>';
    }

    // 续页：同款炭黑页眉带 + 橙色渐变线 + 页脚带，翻页视觉一致
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="height:46px;flex-shrink:0;background:' + INK + ';display:flex;align-items:center;justify-content:space-between;padding:0 36px;box-sizing:border-box;">' +
          '<span class="text-[13px] font-bold text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10.5px] text-white/50 flex-shrink-0 ml-3">' + S.t('简历 · 续', 'Continued') + '</span>' +
        '</header>' +
        '<div style="height:4px;flex-shrink:0;background:linear-gradient(90deg,' + ORANGE + ',#FBBF24);"></div>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 36px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        footerBand(model) +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['5'] = {
    id: '5',
    name: '活力橙黑',
    description: '炭黑色带包裹版面，橙色图标章节，明快干练',
    colors: { main: '#F97316', accent: '#FBBF24', light: '#FFF7ED', dark: '#2B3440' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
