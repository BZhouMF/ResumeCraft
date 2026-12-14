// 模板 9：朱砂稳重 —— 深红页眉色带 + 红色章节条，单栏正式风。
// 参考素材：熊猫办公红色党政风求职简历、千图简约红色行政岗位简历
// （顶部红色色带、方形证件照、红色章节横条），适合国企/行政/党务等正式场景。
// 设计要点：页眉红色渐变色带承载姓名与联系方式；章节为全宽红色横条；续页保留顶部红色带。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var RED = '#B02A30';
  var DARK = '#7E161B';
  var INK = '#262626';
  var BODY = '#454545';
  var MUTED = '#8C8C8C';
  var LINE = '#E8CFCF';
  var PALE = '#FBF3F3';
  var BAND = 'linear-gradient(120deg,#C43A3F,#9E1F26)';

  var SECTION_ICONS = {
    education: 'fa-graduation-cap', skills: 'fa-wrench', experience: 'fa-briefcase',
    projects: 'fa-folder-open', campus: 'fa-university', papers: 'fa-file-text-o',
    patents: 'fa-lightbulb-o', copyrights: 'fa-book', honors: 'fa-trophy',
    certificates: 'fa-certificate', selfIntro: 'fa-user', supplement: 'fa-plus-circle'
  };

  function sectionIcon(id) {
    return SECTION_ICONS[id] || 'fa-star';
  }

  function renderSection(block) {
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div data-rs-accent="band" class="flex items-center gap-2 rounded px-2.5 py-1" style="background:' + RED + ';">' +
        '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[10px] text-white flex-shrink-0"></i>' +
        '<h2 class="text-[12.5px] leading-5 font-bold tracking-[0.1em] text-white">' +
          S.escapeHtml(block.title) +
        '</h2>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var inHeader = block.slot !== 'main';
    var avatarBorder = inHeader ? 'rgba(255,255,255,.55)' : '#E3C2C2';
    var avatarBg = inHeader ? 'rgba(255,255,255,.12)' : '#FBF3F3';
    var avatarIconColor = inHeader ? 'rgba(255,255,255,.5)' : '#D9A5A5';
    var nameColor = inHeader ? '#FFFFFF' : DARK;
    var intentionColor = inHeader ? 'rgba(255,255,255,.9)' : RED;
    var metaColor = inHeader ? 'rgba(255,255,255,.7)' : MUTED;
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div style="width:80px;height:80px;border-radius:8px;overflow:hidden;border:2px solid ' + avatarBorder + ';flex-shrink:0;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:80px;height:80px;border-radius:8px;border:2px solid ' + avatarBorder + ';flex-shrink:0;background:' + avatarBg + ';display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + avatarIconColor + ';"></i>' +
        '</div>';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block flex items-center justify-between gap-6 min-w-0">' +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[27px] leading-[34px] font-bold tracking-[0.06em] break-words" style="color:' + nameColor + ';">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-1 text-[13px] leading-5 break-words" style="color:' + intentionColor + ';">' +
              S.escapeHtml(block.jobIntention) +
            '</div>'
          : '') +
        (meta.length
          ? '<div class="mt-1 text-[10.5px] leading-4 break-words" style="color:' + metaColor + ';">' +
              S.escapeHtml(meta.join(' · ')) +
            '</div>'
          : '') +
      '</div>' +
      avatar +
    '</div>';
  }

  function renderContact(block) {
    var inHeader = block.slot !== 'main';
    var iconColor = inHeader ? 'rgba(255,255,255,.6)' : RED;
    var textColor = inHeader ? 'rgba(255,255,255,.9)' : BODY;
    var linkDeco = inHeader ? 'rgba(255,255,255,.4)' : '#E3C2C2';
    var topBorder = inHeader ? 'rgba(255,255,255,.25)' : LINE;
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + textColor + ';text-decoration-color:' + linkDeco + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words" style="color:' + textColor + ';">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-1.5 text-[11px] leading-[17px] min-w-0">' +
        '<i class="fa ' + icon + ' text-[9px] flex-shrink-0" style="color:' + iconColor + ';margin-top:4px;"></i>' +
        '<span class="min-w-0">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-2 pt-2 flex flex-wrap gap-x-5 gap-y-1" style="border-top:1px solid ' + topBorder + ';">' +
      rows +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="color:' + DARK + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0" style="color:' + MUTED + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + RED + ';">•</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[18px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-[#C9A6A6]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + DARK + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-[#C9A6A6]') +
      '<div class="min-w-0 break-all" style="color:' + BODY + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#C9A6A6]') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded px-2.5 py-0.5 text-[10.5px] leading-4" style="background:' + PALE + ';border:1px solid #E3C2C2;color:' + DARK + ';overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-[18px]" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#C9A6A6]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + RED + ';">·</span>' +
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
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<div style="height:220px;flex-shrink:0;overflow:hidden;padding:22px 48px 18px;box-sizing:border-box;background:' + BAND + ';border-bottom:3px solid ' + DARK + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;display:flex;flex-direction:column;justify-content:center;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:8px 48px 24px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：顶部保留红色带，页眉姓名 + 细红线，页脚红色页码
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<div style="height:8px;flex-shrink:0;background:' + BAND + ';"></div>' +
        '<header style="display:flex;align-items:baseline;justify-content:space-between;flex-shrink:0;padding:16px 48px 10px;border-bottom:1px solid ' + LINE + ';">' +
          '<span class="text-[13px] font-bold tracking-[0.08em] break-words" style="color:' + DARK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10.5px] flex-shrink-0 ml-3" style="color:' + MUTED + ';">' + S.t('简历 · 续', 'Continued') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:8px 48px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:10px 48px;text-align:right;border-top:1px solid ' + LINE + ';">' +
          '<span class="text-[10.5px]" style="color:' + RED + ';">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['9'] = {
    id: '9',
    name: '朱砂稳重',
    description: '深红色带页眉与红色章节条，正式大气',
    colors: { main: '#B02A30', accent: '#D96C6C', light: '#FBF3F3', dark: '#7E161B' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();