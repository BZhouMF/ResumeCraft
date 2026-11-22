// 模板 5：撞色创意 —— 深墨色大页眉 + 橙紫撞色 + 编号章节，个性鲜明。
// 参考方向：2025 创意简历的大胆色块（color blocking）、醒目字体与编号分区设计。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;

  var INK = '#1E293B';
  var ORANGE = '#F97316';
  var VIOLET = '#7C3AED';

  var SECTION_NUMBERS = {
    education: '01', skills: '02', experience: '03', projects: '04',
    campus: '05', papers: '06', patents: '07', copyrights: '08',
    honors: '09', certificates: '10', selfIntro: '11', supplement: '12'
  };

  function renderSection(block) {
    var number = SECTION_NUMBERS[block.sectionId] || '00';
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2.5">' +
        '<span class="inline-flex items-center justify-center text-white font-bold flex-shrink-0" style="width:22px;height:22px;background:linear-gradient(135deg,' + ORANGE + ',' + VIOLET + ');font-size:10.5px;line-height:1;border-radius:6px;transform:rotate(-4deg);">' +
          number +
        '</span>' +
        '<h2 class="text-[15px] leading-5 font-bold tracking-wide" style="color:' + INK + ';">' +
          S.escapeHtml(block.title) +
        '</h2>' +
        '<span class="flex-1" style="height:2px;background:linear-gradient(90deg,' + ORANGE + ' 0%,' + VIOLET + ' 100%);opacity:0.25;"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var avatar = block.avatar
      ? '<div style="width:82px;height:82px;border-radius:20px;overflow:hidden;border:3px solid rgba(255,255,255,0.3);flex-shrink:0;transform:rotate(-3deg);">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="头像" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    return '<div class="resume-block flex items-center gap-5">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[30px] leading-[36px] font-extrabold text-white break-words tracking-wide">' +
          S.escapeHtml(block.fullname || '姓名') +
        '</h2>' +
        '<div class="mt-1.5 flex flex-wrap items-center gap-1.5">' +
          (block.jobIntention
            ? '<span class="px-2.5 py-0.5 rounded-md text-[12.5px] leading-5 font-medium text-white break-words" style="background:' + ORANGE + ';">' +
                S.escapeHtml(block.jobIntention) +
              '</span>'
            : '') +
          (block.age
            ? '<span class="px-2 py-0.5 rounded-md text-[10.5px] leading-4 text-white/80" style="background:rgba(255,255,255,0.12);">' +
                S.escapeHtml(block.age) + ' 岁' +
              '</span>'
            : '') +
          (block.politicalStatus
            ? '<span class="px-2 py-0.5 rounded-md text-[10.5px] leading-4 text-white/80 break-words" style="background:rgba(124,58,237,0.55);">' +
                S.escapeHtml(block.politicalStatus) +
              '</span>'
            : '') +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderContact(block) {
    var icons = { '电话': 'fa-phone', '邮箱': 'fa-envelope', '网站': 'fa-globe', '地址': 'fa-map-marker' };
    var chips = block.items.map(function(item) {
      var icon = icons[item.label] || 'fa-circle';
      var inner = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="break-all underline decoration-white/30 underline-offset-2">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-all">' + S.escapeHtml(item.value) + '</span>';
      return '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] leading-4 text-white/90 max-w-full" style="background:rgba(255,255,255,0.1);">' +
        '<i class="fa ' + icon + ' text-[10px] flex-shrink-0" style="color:' + ORANGE + ';"></i>' +
        '<span class="min-w-0">' + inner + '</span>' +
      '</span>';
    }).join('');
    return '<div class="resume-block flex flex-wrap gap-1.5">' + chips + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div class="text-[12px] leading-[18px] text-gray-500 break-words">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div class="text-[10.5px] leading-4 text-right break-words max-w-[150px] font-medium" style="color:' + VIOLET + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2.5">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + INK + ';">' +
          '<span class="inline-block align-middle mr-1.5 flex-shrink-0" style="width:7px;height:7px;background:' + ORANGE + ';transform:rotate(45deg);"></span>' +
          S.escapeHtml(block.title) +
        '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var textClass = block.muted ? 'text-gray-500' : 'text-gray-600';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0 mt-1" style="width:6px;height:6px;background:' + VIOLET + ';transform:rotate(45deg);"></span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-5 ' + textClass + '">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-2">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.text);
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline break-all" style="color:' + VIOLET + ';">' +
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
          return '<span class="inline-block max-w-full rounded-md border px-2 py-0.5 text-[10.5px] leading-4 font-medium" style="border-color:' + VIOLET + ';color:' + VIOLET + ';background:#FAF7FF;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-5 text-gray-600">' +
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
    return (blocks || []).map(renderBlock).join('');
  }

  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<div style="height:250px;flex-shrink:0;overflow:hidden;background:' + INK + ';padding:28px 36px 20px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;display:flex;flex-direction:column;gap:12px;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div style="height:6px;flex-shrink:0;background:linear-gradient(90deg,' + ORANGE + ' 0%,' + VIOLET + ' 50%,' + ORANGE + ' 100%);"></div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:12px 38px 24px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:center;flex-shrink:0;padding:10px 38px;background:' + INK + ';">' +
          '<span class="text-[12px] font-medium text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-white/50 text-[10.5px] ml-2 flex-shrink-0">· 简历续页</span>' +
        '</header>' +
        '<div style="height:3px;flex-shrink:0;background:linear-gradient(90deg,' + ORANGE + ',' + VIOLET + ');"></div>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:12px 38px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:8px 38px;text-align:right;border-top:1px solid #E2E8F0;">' +
          '<span class="text-[10.5px] text-gray-400">第 ' + model.number + ' 页</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['5'] = {
    id: '5',
    name: '撞色创意',
    description: '深墨页眉、橙紫撞色与编号章节，个性突出',
    colors: { main: '#F97316', accent: '#7C3AED', light: '#FFF3EA', dark: '#1E293B' },
    recommend: '设计、市场、新媒体',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
