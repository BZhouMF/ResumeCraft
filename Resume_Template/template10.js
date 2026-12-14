// 模板 10：青瓷经典 —— 青蓝图标章节 + 白底单栏，HR 经典风。
// 参考素材：超级简历 WonderCV「社会招聘通用简历模板」等 HR 推荐经典单栏
// （姓名居左、证件照居右、联系方式横排、青蓝色圆形图标章节标题 + 细线）。
// 设计要点：白底高可读性；圆形描边图标章节；续页沿用青蓝粗页眉线。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var TEAL = '#0E7490';
  var DEEP = '#164E63';
  var INK = '#1F2937';
  var BODY = '#4B5563';
  var MUTED = '#9CA3AF';
  var LINE = '#CDE7EA';
  var PALE = '#F0FAFB';
  var SOFT = '#67C3CF';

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
      '<div class="flex items-center gap-2">' +
        '<span class="flex-shrink-0 inline-flex items-center justify-center" style="width:20px;height:20px;border-radius:50%;border:1.5px solid ' + TEAL + ';background:#fff;">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[9px]" style="color:' + TEAL + ';"></i>' +
        '</span>' +
        '<h2 data-rs-accent="title" class="text-[13.5px] leading-5 font-bold flex-shrink-0" style="color:' + DEEP + ';">' +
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
      ? '<div style="width:76px;height:76px;border-radius:50%;overflow:hidden;border:2px solid ' + LINE + ';flex-shrink:0;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:76px;height:76px;border-radius:50%;border:2px solid ' + LINE + ';flex-shrink:0;background:' + PALE + ';display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + SOFT + ';"></i>' +
        '</div>';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block flex items-center justify-between gap-6 min-w-0">' +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[27px] leading-[34px] font-bold break-words" style="color:' + INK + ';">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-1 text-[13px] leading-5 font-medium break-words" style="color:' + TEAL + ';">' +
              S.escapeHtml(block.jobIntention) +
            '</div>'
          : '') +
        (meta.length
          ? '<div class="mt-1 text-[10.5px] leading-4 break-words" style="color:' + MUTED + ';">' +
              S.escapeHtml(meta.join(' · ')) +
            '</div>'
          : '') +
      '</div>' +
      avatar +
    '</div>';
  }

  function renderContact(block) {
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + BODY + ';text-decoration-color:' + SOFT + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-1.5 text-[11px] leading-[17px] min-w-0" style="color:' + BODY + ';">' +
        '<i class="fa ' + icon + ' text-[9px] flex-shrink-0" style="color:' + TEAL + ';margin-top:4px;"></i>' +
        '<span class="min-w-0">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-2.5 pt-2 flex flex-wrap gap-x-5 gap-y-1" style="border-top:1px solid #E5E7EB;">' +
      rows +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="color:' + TEAL + ';">' + S.escapeHtml(block.subtitle) + '</div>'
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
      ? '<span class="flex-shrink-0" style="color:' + TEAL + ';">•</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[18px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-[#A8CDD3]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + TEAL + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-[#A8CDD3]') +
      '<div class="min-w-0 break-all" style="color:' + BODY + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#A8CDD3]') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full px-2.5 py-0.5 text-[10.5px] leading-4" style="background:' + PALE + ';border:1px solid #BFE0E4;color:' + TEAL + ';overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-[18px]" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#A8CDD3]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + SOFT + ';">·</span>' +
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
          '<div style="height:208px;flex-shrink:0;overflow:hidden;padding:26px 48px 16px;box-sizing:border-box;border-bottom:2px solid ' + TEAL + ';">' +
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

    // 续页：同款青蓝粗页眉线 + 圆点姓名页眉，页脚细线页码
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:center;justify-content:space-between;flex-shrink:0;padding:18px 48px 12px;border-bottom:2px solid ' + TEAL + ';">' +
          '<span class="inline-flex items-center gap-2 min-w-0">' +
            '<span class="flex-shrink-0" style="width:8px;height:8px;border-radius:50%;background:' + TEAL + ';"></span>' +
            '<span class="text-[13px] font-bold break-words" style="color:' + DEEP + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '</span>' +
          '<span class="text-[10.5px] flex-shrink-0 ml-3" style="color:' + MUTED + ';">' + S.t('简历 · 续', 'Continued') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:8px 48px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:10px 48px;text-align:right;border-top:1px solid #E5E7EB;">' +
          '<span class="text-[10.5px]" style="color:' + TEAL + ';">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['10'] = {
    id: '10',
    name: '青瓷经典',
    description: '青蓝圆形图标章节与细线分隔，HR 经典单栏',
    colors: { main: '#0E7490', accent: '#67C3CF', light: '#F0FAFB', dark: '#164E63' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();