// 模板 7：极夜极简 —— 纯炭黑单色暗色简历。
// 参考素材：Dribbble「Free Elegant Dark Resume」（Nadia Quiva）：炭黑底、超大姓名、
// 细灰分隔线、无彩色强调，全靠字重与灰阶层次。
// 设计要点：去掉霓虹色，改为纯灰阶；右侧信息栏用更浅一档的炭黑区分；续页同款细线页眉。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var BG = '#18181B';
  var PANEL = '#202024';
  var LINE = '#3F3F46';
  var TEXT = '#E4E4E7';
  var BODY = '#C7C7CC';
  var MUTED = '#A1A1AA';
  var DIM = '#71717A';

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mt-5 mb-2">' +
        '<h3 class="text-[10.5px] leading-4 font-bold tracking-[0.3em]" style="color:' + MUTED + ';border-bottom:1px solid ' + LINE + ';padding-bottom:5px;">' +
          S.escapeHtml(block.title) +
        '</h3>' +
      '</div>';
    }
    return '<div class="resume-block mt-6 mb-2.5">' +
      '<div class="flex items-center gap-3">' +
        '<h2 data-rs-accent="title" class="text-[12px] leading-5 font-bold tracking-[0.3em] flex-shrink-0" style="color:' + TEXT + ';">' +
          S.escapeHtml(block.title) +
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
      ? '<div style="width:88px;height:88px;border-radius:50%;overflow:hidden;border:2px solid #52525B;margin:0 auto 10px;background:' + BG + ';">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:88px;height:88px;border-radius:50%;border:2px solid #52525B;margin:0 auto 10px;background:' + BG + ';display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + DIM + ';"></i>' +
        '</div>';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block text-center" style="border-bottom:1px solid ' + LINE + ';padding-bottom:14px;">' +
      avatar +
      '<h2 class="text-[22px] leading-[28px] font-bold text-white break-words tracking-[0.03em]">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<p class="text-[12.5px] leading-5 mt-1 break-words" style="color:' + MUTED + ';">' +
            S.escapeHtml(block.jobIntention) +
          '</p>'
        : '') +
      (meta.length
        ? '<p class="text-[10.5px] leading-4 mt-0.5 break-words" style="color:' + DIM + ';">' +
            S.escapeHtml(meta.join(' · ')) +
          '</p>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + TEXT + ';text-decoration-color:' + DIM + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-2 text-[11px] leading-[17px]" style="color:' + TEXT + ';">' +
        '<i class="fa ' + icon + ' text-[10px] flex-shrink-0" style="color:' + DIM + ';margin-top:3px;"></i>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-4">' +
      '<h3 class="text-[10.5px] leading-4 font-bold tracking-[0.3em] mb-2" style="color:' + MUTED + ';border-bottom:1px solid ' + LINE + ';padding-bottom:5px;">' + S.t('联系方式', 'Contact') + '</h3>' +
      '<div class="space-y-1.5">' + rows + '</div>' +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0" style="color:' + DIM + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-semibold min-w-0 flex-1 break-words text-white">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var cardStyle = block.groupId === 'selfIntro'
        ? 'background:rgba(255,255,255,0.04);border-left:2px solid #52525B;border-radius:0 8px 8px 0;padding:7px 9px;'
        : '';
      return '<div class="resume-block mb-2 text-[11px] leading-[17px]" style="color:' + BODY + ';' + cardStyle + '">' +
        S.continuedLabel(block, 'text-white/35') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + DIM + ';">–</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[19px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-white/35') +
      '<div class="flex items-start gap-2">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.url || block.text);
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + TEXT + ';text-decoration-color:' + DIM + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-white/35') +
      '<div class="min-w-0 break-all" style="color:' + MUTED + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-white/35') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full px-2.5 py-0.5 text-[10.5px] leading-4" style="border:1px solid ' + LINE + ';background:#26262A;color:#D4D4D8;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    return '<div class="resume-block mb-1 text-[12px] leading-[19px]" style="color:' + (main ? BODY : TEXT) + ';">' +
      S.continuedLabel(block, 'text-white/35') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + DIM + ';">·</span>' +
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
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + BG + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<div class="resume-main" style="width:66%;height:100%;min-width:0;padding:30px 30px 26px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<aside style="width:34%;height:100%;min-width:0;padding:28px 20px;box-sizing:border-box;overflow:hidden;background:' + PANEL + ';border-left:1px solid ' + LINE + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</div>';
    }

    // 续页：同款细灰线页眉页脚，纯灰阶保持安静
    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + BG + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:baseline;justify-content:space-between;flex-shrink:0;padding:20px 30px 12px;border-bottom:1px solid ' + LINE + ';">' +
          '<span class="text-[13px] font-semibold tracking-[0.15em] text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10px] tracking-[0.3em] flex-shrink-0 ml-3" style="color:' + DIM + ';">' + S.t('简历 · 续', 'CONTINUED') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 30px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:10px 30px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
          '<span class="text-[9.5px] tracking-[0.3em]" style="color:' + DIM + ';">RESUME</span>' +
          '<span class="text-[10px] tracking-[0.2em]" style="color:' + MUTED + ';">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['7'] = {
    id: '7',
    name: '极夜极简',
    description: '纯炭黑灰阶层次，细线分隔，安静高级',
    colors: { main: '#A1A1AA', accent: '#E4E4E7', light: '#26262A', dark: '#121214' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
