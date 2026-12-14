// 模板 2：极简黑白灰 —— 白底编辑风。
// 参考素材：米色极简编辑风简历（大字号姓名 + 细分隔线 + 大留白），改为纯黑白灰。
// 设计要点：2px 粗黑页眉线确立层级；章节标题宽字距 + 细线；续页沿用同款页眉线。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  function renderSection(block) {
    return '<div class="resume-block mt-6 mb-2.5">' +
      '<div class="flex items-center gap-3">' +
        '<h2 data-rs-accent="title" class="text-[12px] leading-5 font-bold tracking-[0.3em] text-gray-900 flex-shrink-0">' +
          S.escapeHtml(block.title) +
        '</h2>' +
        '<span class="flex-1" style="height:1px;background:#E5E7EB;"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var showAvatar = display.avatar !== false;
    var avatar = !showAvatar
      ? ''
      : block.avatar
      ? '<div style="width:62px;height:62px;border-radius:50%;overflow:hidden;border:1px solid #D1D5DB;flex-shrink:0;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block flex items-center gap-5 min-w-0 flex-1">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[30px] leading-[38px] font-semibold tracking-[0.04em] text-gray-900 break-words">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-0.5 text-[13px] leading-5 tracking-[0.12em] text-gray-500 break-words">' +
              S.escapeHtml(block.jobIntention) +
            '</div>'
          : '') +
        (meta.length
          ? '<div class="mt-1 text-[10.5px] leading-4 text-gray-400 break-words">' +
              S.escapeHtml(meta.join(' · ')) +
            '</div>'
          : '') +
      '</div>' +
    '</div>';
  }

  function renderContact(block) {
    var rows = block.items.map(function(item) {
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="text-gray-600 break-all">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words text-gray-600">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-baseline gap-2 justify-end text-[11px] leading-[18px]">' +
        '<span class="text-gray-300 tracking-[0.15em] text-[9.5px] flex-shrink-0">' + S.escapeHtml(item.label) + '</span>' +
        '<span class="min-w-0">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block space-y-0.5 self-center flex-shrink-0" style="max-width:46%;">' + rows + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] text-gray-500 break-words">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-gray-400 text-right break-words max-w-[150px] flex-shrink-0">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-semibold min-w-0 flex-1 break-words text-gray-900">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var textClass = block.muted ? 'text-gray-400' : 'text-gray-600';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0 text-gray-400">–</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[19px] ' + textClass + '">' +
      S.continuedLabel(block, 'text-gray-300') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="text-gray-700 underline underline-offset-2 break-all">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="min-w-0 break-all">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    if (block.chipStyle === 'inline') {
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-gray-300') +
        '<div class="text-[11px] leading-5 text-gray-600" style="overflow-wrap:anywhere;word-break:break-word;">' +
          block.items.map(function(item) {
            return '<span>' + S.escapeHtml(item) + '</span>';
          }).join('<span class="mx-1.5 text-gray-300">·</span>') +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full border border-gray-200 bg-white px-2.5 py-0.5 text-[10.5px] leading-4 text-gray-600" style="overflow-wrap:anywhere;word-break:break-word;">' +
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
        '<span class="text-gray-300 flex-shrink-0">·</span>' +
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
          '<div style="height:196px;flex-shrink:0;overflow:hidden;border-bottom:2px solid #111827;padding:34px 48px 20px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;display:flex;justify-content:space-between;align-items:flex-start;gap:24px;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 48px 26px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：同款粗黑页眉线 + 宽字距页眉，保持第一页的编辑感
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:baseline;justify-content:space-between;flex-shrink:0;padding:20px 48px 12px;border-bottom:2px solid #111827;">' +
          '<span class="text-[13px] font-semibold tracking-[0.2em] text-gray-900 break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-gray-400 text-[10px] tracking-[0.3em] flex-shrink-0 ml-3">' + S.t('简历 · 续', 'Continued') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 48px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:10px 48px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #E5E7EB;">' +
          '<span class="text-[9.5px] tracking-[0.3em] text-gray-300">RESUME</span>' +
          '<span class="text-[10px] tracking-[0.2em] text-gray-400">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['2'] = {
    id: '2',
    name: '极简黑白灰',
    description: '白底编辑风，粗细分线与大留白，克制耐看',
    colors: { main: '#374151', accent: '#6B7280', light: '#F3F4F6', dark: '#111827' },
    features: { variants: { skillStyle: ['inline'] } },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
