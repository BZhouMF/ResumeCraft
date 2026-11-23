(function() {
  'use strict';

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeUrl(value) {
    try {
      var url = new URL(value, window.location.href);
      return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
    } catch {
      return '';
    }
  }

  function multiline(value) {
    return escapeHtml(value).replace(/\n/g, '<br>');
  }

  function continuedLabel(block) {
    if (!block.continued || !block.contextLabel) return '';
    var tone = block.slot === 'sidebar' ? 'text-white/60' : 'text-slate-400';
    return '<div class="text-[10px] leading-4 ' + tone + ' mb-0.5">' +
      escapeHtml(block.contextLabel) + '（续）</div>';
  }

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mb-2 mt-1">' +
        '<h3 class="text-[11px] font-bold tracking-wider text-white/80 uppercase">' +
          escapeHtml(block.title) +
        '</h3></div>';
    }
    return '<div class="resume-block mt-1 mb-3">' +
      '<h2 class="text-[14px] leading-5 font-bold text-blue-800 border-b border-gray-300 pb-1.5 tracking-wide">' +
        escapeHtml(block.title) +
      '</h2></div>';
  }

  function renderProfile(block) {
    var avatar = block.avatar
      ? '<div class="w-28 h-28 mx-auto rounded-full overflow-hidden mb-3 border-4 border-white/20 flex-shrink-0">' +
          '<img src="' + escapeHtml(block.avatar) + '" alt="头像" class="w-full h-full object-cover">' +
        '</div>'
      : '<div class="w-28 h-28 mx-auto rounded-full bg-white/15 flex items-center justify-center mb-3 flex-shrink-0">' +
          '<span class="text-white/35 text-4xl">+</span>' +
        '</div>';
    return '<div class="resume-block text-center mb-4 border-b border-white/20 pb-3">' +
      avatar +
      '<h2 class="text-[24px] leading-[30px] font-bold mb-1 break-words">' + escapeHtml(block.fullname || '姓名') + '</h2>' +
      (block.age ? '<p class="text-[12px] leading-5 text-white/75">' + escapeHtml(block.age) + ' 岁</p>' : '') +
      (block.jobIntention ? '<p class="text-[13px] leading-5 text-white/90 mt-1 break-words">' + escapeHtml(block.jobIntention) + '</p>' : '') +
      (block.politicalStatus ? '<p class="inline-block mt-2 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] leading-5 text-white/85 break-words">' + escapeHtml(block.politicalStatus) + '</p>' : '') +
    '</div>';
  }

  function renderContact(block) {
    var rows = block.items.map(function(item) {
      var value = item.link && safeUrl(item.value)
        ? '<a href="' + escapeHtml(safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/30 underline-offset-2 break-all">' +
            escapeHtml(item.value) +
          '</a>'
        : '<span class="break-all">' + escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-1.5 text-[11px] leading-[17px] text-white/85">' +
        '<span class="text-white/35 flex-shrink-0">·</span>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mb-4">' +
      '<h3 class="text-[11px] font-bold tracking-wider text-white/65 uppercase mb-1.5">联系方式</h3>' +
      '<div class="space-y-1">' + rows + '</div>' +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div class="text-[12px] leading-[18px] text-blue-600 break-words">' + escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div class="text-[10.5px] leading-4 text-gray-500 text-right break-words max-w-[145px]">' + escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words">' + escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var sidebarTone = block.muted ? 'text-white/70' : 'text-white/90';
      var selfIntroStyle = block.groupId === 'selfIntro'
        ? 'bg-white/10 border-l-2 border-white/40 rounded-r-lg px-2.5 py-2'
        : '';
      return '<div class="resume-block mb-2 text-[11.5px] leading-[18px] ' + sidebarTone + ' ' + selfIntroStyle + '">' +
        continuedLabel(block) +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          multiline(block.text) +
        '</div>' +
      '</div>';
    }

    var textClass = block.muted ? 'text-gray-500' : 'text-gray-600';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0 text-blue-500">•</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[18px] ' + textClass + '">' +
      continuedLabel(block) +
      '<div class="flex items-start gap-1.5">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = safeUrl(block.text);
    var content = href
      ? '<a href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="text-blue-600 underline break-all">' +
          escapeHtml(block.text) +
        '</a>'
      : escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      continuedLabel(block) +
      '<div class="min-w-0 break-all">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      continuedLabel(block) +
      '<div class="bg-blue-50 rounded-lg px-2.5 py-2 flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full border border-blue-200 bg-white px-2 py-0.5 text-[10.5px] leading-[16px] text-blue-700" style="overflow-wrap:anywhere;word-break:break-word;">' +
            escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    var textClass = main
      ? 'text-[11.5px] leading-[18px] text-gray-600 bg-slate-50 rounded-lg px-3 py-1.5'
      : 'text-[11px] leading-[17px] text-white/85';
    var bulletClass = main ? 'text-blue-400' : 'text-white/35';
    return '<div class="resume-block mb-1 ' + textClass + '">' +
      continuedLabel(block) +
      '<div class="flex items-start gap-2">' +
        '<span class="' + bulletClass + ' flex-shrink-0">·</span>' +
        '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          multiline(block.text) +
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
        'style="width:800px;height:1123px;overflow:hidden;font-family:system-ui,-apple-system,BlinkMacSystemFont,\'Segoe UI\',\'PingFang SC\',\'Microsoft YaHei\',sans-serif;">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside class="bg-blue-600 text-white" style="width:33.3333%;height:100%;min-width:0;padding:20px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div class="resume-main" style="width:66.6667%;height:100%;min-width:0;padding:20px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:system-ui,-apple-system,BlinkMacSystemFont,\'Segoe UI\',\'PingFang SC\',\'Microsoft YaHei\',sans-serif;">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header class="bg-blue-600 text-white px-6 py-1.5" style="display:flex;align-items:center;flex-shrink:0;">' +
          '<span class="text-[12px] font-medium break-words">' + escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-white/50 text-[10.5px] ml-2 flex-shrink-0">· 简历续页</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;padding:20px;box-sizing:border-box;overflow:hidden;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer class="px-6 py-1.5 text-right text-[10.5px] text-gray-400 border-t border-gray-200" style="flex-shrink:0;">' +
          '第 ' + model.number + ' 页</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['1'] = {
    id: '1',
    name: '专业侧栏模板',
    description: '左侧信息栏，右侧内容区，支持长内容自动续页',
    colors: { main: '#2563EB', accent: '#3B82F6', light: '#DBEAFE', dark: '#1D4ED8' },
    recommend: '专业技术岗位',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
