// 模板 3：奶油暖棕 —— 圆角卡片侧栏 + 时间线正文。
// 参考素材：棕奶油双栏简历（圆角描边侧栏卡片、圆形头像、胶囊章节标题、经历时间线）。
// 设计要点：奶油纸底 + 暖棕描边卡片；正文用左侧时间线串联条目；续页保留左侧棕色带。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var PAPER = '#F6EFE7';
  var CARD = '#FFFDF9';
  var BROWN = '#6F4E37';
  var TAN = '#B08968';
  var INK = '#3E2C20';
  var BODY = '#5B4636';
  var LINE = '#EAD9C5';

  var SECTION_ICONS = {
    education: 'fa-graduation-cap', skills: 'fa-wrench', experience: 'fa-briefcase',
    projects: 'fa-folder-open', campus: 'fa-university', papers: 'fa-file-text-o',
    patents: 'fa-lightbulb-o', copyrights: 'fa-book', honors: 'fa-trophy',
    certificates: 'fa-certificate', selfIntro: 'fa-user', supplement: 'fa-plus-circle'
  };

  function sectionIcon(id) {
    return SECTION_ICONS[id] || 'fa-star';
  }

  function isTimelineGroup(block) {
    var group = String(block.groupId || '').split(':')[0];
    return group === 'experience' || group === 'projects' || group === 'campus' || group === 'education';
  }

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mt-4 mb-2">' +
        '<span data-rs-accent="band" class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] leading-4 font-bold text-white" style="background:' + BROWN + ';">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[10px]"></i>' +
          S.escapeHtml(block.title) +
        '</span>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<span data-rs-accent="band" class="inline-flex items-center gap-2 rounded-full px-3.5 py-1 text-[12.5px] leading-5 font-bold text-white" style="background:' + BROWN + ';">' +
        '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[11px]" style="color:#EAD9A8;"></i>' +
        S.escapeHtml(block.title) +
      '</span>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var showAvatar = display.avatar !== false;
    var avatar = !showAvatar
      ? ''
      : block.avatar
      ? '<div style="width:92px;height:92px;border-radius:50%;overflow:hidden;border:3px solid ' + TAN + ';margin:0 auto 10px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:92px;height:92px;border-radius:50%;border:3px solid ' + TAN + ';margin:0 auto 10px;background:' + PAPER + ';display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + TAN + ';"></i>' +
        '</div>';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block text-center" style="border-bottom:1px solid ' + LINE + ';padding-bottom:12px;">' +
      avatar +
      '<h2 class="text-[20px] leading-[26px] font-bold break-words" style="color:' + INK + ';">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<div class="mt-1.5"><span class="inline-block max-w-full rounded-full px-3 py-0.5 text-[11.5px] leading-5 text-white break-words" style="background:' + TAN + ';">' +
            S.escapeHtml(block.jobIntention) +
          '</span></div>'
        : '') +
      (meta.length
        ? '<div class="mt-1.5 text-[10px] leading-4 break-words" style="color:#8B7355;">' +
            S.escapeHtml(meta.join(' · ')) +
          '</div>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + BODY + ';text-decoration-color:' + TAN + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-2 text-[11px] leading-[17px]" style="color:' + BODY + ';">' +
        '<span class="flex-shrink-0 inline-flex items-center justify-center" style="width:18px;height:18px;border-radius:50%;background:#fff;border:1px solid ' + LINE + ';">' +
          '<i class="fa ' + icon + ' text-[9px]" style="color:' + TAN + ';"></i>' +
        '</span>' +
        '<span class="min-w-0 flex-1 pt-0.5">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3 space-y-1.5">' + rows + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="color:#8B7355;margin-left:15px;">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0" style="color:' + TAN + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-1.5">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="flex items-start gap-2 min-w-0 flex-1">' +
          '<span class="flex-shrink-0" style="width:7px;height:7px;border-radius:50%;background:' + TAN + ';margin-top:6px;"></span>' +
          '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
        '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var cardStyle = block.groupId === 'selfIntro'
        ? 'background:' + CARD + ';border:1px solid ' + LINE + ';border-radius:10px;padding:8px 10px;'
        : '';
      return '<div class="resume-block mb-2 text-[11px] leading-[17px]" style="color:' + BODY + ';' + cardStyle + '">' +
        S.continuedLabel(block, 'text-[#B49B7F]') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var timeline = isTimelineGroup(block);
    var wrapStyle = timeline
      ? 'margin-left:3px;padding-left:12px;border-left:2px solid ' + LINE + ';'
      : '';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + TAN + ';">•</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[19px]" style="color:' + (block.muted ? '#8B7355' : BODY) + ';' + wrapStyle + '">' +
      S.continuedLabel(block, 'text-[#B49B7F]') +
      '<div class="flex items-start gap-1.5">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.url || block.text);
    var timeline = isTimelineGroup(block);
    var wrapStyle = timeline
      ? 'margin-left:3px;padding-left:12px;border-left:2px solid ' + LINE + ';'
      : '';
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + BROWN + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4" style="' + wrapStyle + '">' +
      S.continuedLabel(block, 'text-[#B49B7F]') +
      '<div class="min-w-0 break-all" style="color:' + BODY + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#B49B7F]') +
      '<div class="rounded-xl px-3 py-2 flex flex-wrap gap-1.5" style="background:' + CARD + ';border:1px solid ' + LINE + ';">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full px-2.5 py-0.5 text-[10.5px] leading-4" style="background:#fff;border:1px solid #D9C3A9;color:' + BROWN + ';overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    return '<div class="resume-block mb-1 ' + (main ? 'text-[12px] leading-[19px]' : 'text-[11px] leading-[17px]') + '" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#B49B7F]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + TAN + ';">·</span>' +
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

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + PAPER + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside style="width:34%;height:100%;min-width:0;padding:16px 8px 16px 16px;box-sizing:border-box;overflow:hidden;">' +
            '<div style="height:100%;box-sizing:border-box;border:1.5px solid ' + TAN + ';border-radius:18px;background:' + CARD + ';padding:16px 14px;overflow:hidden;">' +
              '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
                renderBlocks(model.sidebarBlocks) +
              '</div>' +
            '</div>' +
          '</aside>' +
          '<div class="resume-main" style="width:66%;height:100%;min-width:0;padding:20px 26px 24px 18px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：左侧保留暖棕色带，页眉胶囊呼应第一页的章节胶囊
    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + PAPER + ';">' +
      '<div style="display:flex;height:100%;min-width:0;">' +
        '<div style="width:14px;flex-shrink:0;background:linear-gradient(180deg,' + TAN + ',' + BROWN + ');"></div>' +
        '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
          '<header style="display:flex;align-items:center;justify-content:space-between;flex-shrink:0;padding:16px 28px 12px;border-bottom:1px solid ' + LINE + ';">' +
            '<span class="inline-flex items-center gap-2 rounded-full px-3 py-1 text-[12px] leading-4 font-bold text-white" style="background:' + BROWN + ';">' +
              '<i class="fa fa-user text-[10px]" style="color:#EAD9A8;"></i>' +
              '<span class="break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '</span>' +
            '<span class="text-[10.5px] flex-shrink-0 ml-3" style="color:' + TAN + ';">' + S.t('简历 · 续', 'Continued') + '</span>' +
          '</header>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 28px 16px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<footer style="flex-shrink:0;padding:10px 28px;text-align:right;border-top:1px solid ' + LINE + ';">' +
            '<span class="text-[10.5px]" style="color:' + TAN + ';">' + S.pageText(model.number) + '</span>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['3'] = {
    id: '3',
    name: '奶油暖棕',
    description: '圆角卡片侧栏与经历时间线，温暖亲和',
    colors: { main: '#6F4E37', accent: '#B08968', light: '#F6EFE7', dark: '#3E2C20' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
