// 模板 3：青绿清新 —— 渐变页眉 + 圆角卡片 + 柔和青绿色，亲和有活力。
// 参考方向：现代双栏/横幅简历中的柔和渐变与卡片化技能标签设计。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;

  function renderSection(block) {
    return '<div class="resume-block mt-5 mb-2">' +
      '<div class="flex items-center gap-2">' +
        '<span style="width:26px;height:6px;border-radius:3px;background:linear-gradient(90deg,#0D9488,#10B981);"></span>' +
        '<h2 class="text-[14px] leading-5 font-bold text-emerald-800 tracking-wide">' +
          S.escapeHtml(block.title) +
        '</h2>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var avatar = block.avatar
      ? '<div style="width:78px;height:78px;border-radius:50%;overflow:hidden;border:3px solid rgba(255,255,255,0.45);flex-shrink:0;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="头像" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var chips = [];
    if (block.age) chips.push(block.age + ' 岁');
    if (block.politicalStatus) chips.push(block.politicalStatus);
    return '<div class="resume-block flex items-center gap-4">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[24px] leading-[30px] font-bold text-white break-words">' +
          S.escapeHtml(block.fullname || '姓名') +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-1 inline-block px-2.5 py-0.5 rounded-full bg-white/20 text-[12.5px] leading-5 text-white break-words max-w-full">' +
              S.escapeHtml(block.jobIntention) +
            '</div>'
          : '') +
        (chips.length
          ? '<div class="mt-1 text-[10.5px] leading-4 text-emerald-50/90 break-words">' +
              S.escapeHtml(chips.join(' · ')) +
            '</div>'
          : '') +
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
      return '<span class="inline-flex items-center gap-1.5 bg-white/15 rounded-full px-2.5 py-1 text-[11px] leading-4 text-white max-w-full">' +
        '<i class="fa ' + icon + ' text-emerald-100/80 text-[10px] flex-shrink-0"></i>' +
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
      ? '<div class="text-[10.5px] leading-4 text-emerald-700/80 text-right break-words max-w-[150px]">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2.5 rounded-lg bg-white border border-emerald-100 px-3 py-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words text-gray-800">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var textClass = block.muted ? 'text-gray-500' : 'text-gray-600';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0 mt-1.5" style="width:6px;height:6px;border-radius:50%;background:#34D399;"></span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-5 ' + textClass + '">' +
      S.continuedLabel(block, 'text-emerald-600/60') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="text-emerald-700 underline break-all">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-emerald-600/60') +
      '<div class="min-w-0 break-all">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-emerald-600/60') +
      '<div class="bg-emerald-50 rounded-xl px-3 py-2 flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[10.5px] leading-4 text-emerald-700" style="overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-5 text-gray-600">' +
      S.continuedLabel(block, 'text-emerald-600/60') +
      '<div class="flex items-start gap-2">' +
        '<span class="text-emerald-400 flex-shrink-0">•</span>' +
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
          '<div style="height:240px;flex-shrink:0;overflow:hidden;background:linear-gradient(120deg,#0F766E 0%,#0D9488 55%,#10B981 100%);border-radius:0 0 26px 26px;padding:28px 40px 22px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;display:flex;flex-direction:column;gap:10px;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 36px 24px;box-sizing:border-box;background:#FBFFFD;">' +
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
        '<header style="display:flex;align-items:center;flex-shrink:0;padding:8px 36px;background:linear-gradient(120deg,#0F766E,#10B981);">' +
          '<span class="text-[12px] font-medium text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-emerald-50/70 text-[10.5px] ml-2 flex-shrink-0">· 简历续页</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 36px 16px;box-sizing:border-box;background:#FBFFFD;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:8px 36px;text-align:right;background:#FBFFFD;">' +
          '<span class="text-[10.5px] text-emerald-700/70">第 ' + model.number + ' 页</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['3'] = {
    id: '3',
    name: '青绿清新',
    description: '青绿渐变页眉与圆角卡片，亲和有活力',
    colors: { main: '#0D9488', accent: '#10B981', light: '#ECFDF5', dark: '#134E4A' },
    recommend: '互联网、产品、运营',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
