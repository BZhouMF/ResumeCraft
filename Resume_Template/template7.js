// 模板 7：深色暗夜 —— 深色页底 + 右侧信息栏 + 天蓝霓虹点缀，科技感强。
// 参考方向：深色主题简历 / 开发者偏好的暗色高对比界面设计。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;

  var BG = '#0F172A';
  var PANEL = '#16233B';
  var TEXT = '#E2E8F0';
  var MUTED = '#94A3B8';
  var SKY = '#38BDF8';

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mt-4 mb-2">' +
        '<h3 class="text-[11px] font-bold tracking-[0.2em] uppercase" style="color:' + SKY + ';border-left:2px solid ' + SKY + ';padding-left:8px;">' +
          S.escapeHtml(block.title) +
        '</h3>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2.5">' +
        '<span style="width:24px;height:3px;border-radius:2px;background:linear-gradient(90deg,' + SKY + ',#818CF8);"></span>' +
        '<h2 class="text-[14px] leading-5 font-bold text-white tracking-wide">' +
          S.escapeHtml(block.title) +
        '</h2>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var avatar = block.avatar
      ? '<div style="width:92px;height:92px;border-radius:50%;overflow:hidden;border:2px solid ' + SKY + ';margin:0 auto 10px;box-shadow:0 0 18px rgba(56,189,248,0.35);">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="头像" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    return '<div class="resume-block text-center" style="border-bottom:1px solid rgba(148,163,184,0.18);padding-bottom:12px;">' +
      avatar +
      '<h2 class="text-[22px] leading-[28px] font-bold text-white break-words">' +
        S.escapeHtml(block.fullname || '姓名') +
      '</h2>' +
      (block.jobIntention
        ? '<p class="text-[12.5px] leading-5 mt-1 break-words" style="color:' + SKY + ';">' +
            S.escapeHtml(block.jobIntention) +
          '</p>'
        : '') +
      '<div class="mt-1 text-[10.5px] leading-4" style="color:' + MUTED + ';">' +
        [block.age ? block.age + ' 岁' : '', block.politicalStatus ? block.politicalStatus : '']
          .filter(Boolean)
          .map(S.escapeHtml)
          .join(' · ') +
      '</div>' +
    '</div>';
  }

  function renderContact(block) {
    var icons = { '电话': 'fa-phone', '邮箱': 'fa-envelope', '网站': 'fa-globe', '地址': 'fa-map-marker' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.label] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/25 underline-offset-2 break-all">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-all">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-2 text-[11px] leading-[17px]" style="color:' + TEXT + ';">' +
        '<i class="fa ' + icon + ' text-[10px] mt-0.5 flex-shrink-0" style="color:' + SKY + ';"></i>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3">' +
      '<h3 class="text-[11px] font-bold tracking-[0.2em] mb-1.5 uppercase" style="color:' + SKY + ';">联系方式</h3>' +
      '<div class="space-y-1.5">' + rows + '</div>' +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div class="text-[12px] leading-[18px] break-words" style="color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div class="text-[10.5px] leading-4 text-right break-words max-w-[150px]" style="color:rgba(56,189,248,0.85);">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2.5">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words text-white">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var selfIntroStyle = block.groupId === 'selfIntro'
        ? 'background:rgba(148,163,184,0.08);border-left:2px solid ' + SKY + ';border-radius:0 6px 6px 0;padding:6px 8px;'
        : '';
      return '<div class="resume-block mb-2 text-[11.5px] leading-[18px]" style="color:' + TEXT + ';' + selfIntroStyle + '">' +
        S.continuedLabel(block, 'text-white/40') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var textClass = block.muted ? '' : '';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + SKY + ';">▹</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-5 ' + textClass + '" style="color:' + (block.muted ? MUTED : '#CBD5E1') + ';">' +
      S.continuedLabel(block, 'text-slate-500') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline break-all" style="color:' + SKY + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-slate-500') +
      '<div class="min-w-0 break-all" style="color:' + MUTED + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-slate-500') +
      '<div class="flex flex-wrap gap-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full border px-2.5 py-0.5 text-[10.5px] leading-4" style="border-color:#334155;background:#1E293B;color:#BAE6FD;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    return '<div class="resume-block mb-1 text-[12px] leading-5" style="color:' + (main ? '#CBD5E1' : TEXT) + ';">' +
      S.continuedLabel(block, main ? 'text-slate-500' : 'text-white/40') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + SKY + ';">·</span>' +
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
      return '<div class="resume-page shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + BG + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<div class="resume-main" style="width:68%;height:100%;min-width:0;padding:26px 30px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<aside style="width:32%;height:100%;min-width:0;padding:26px 18px;box-sizing:border-box;overflow:hidden;background:' + PANEL + ';border-left:1px solid rgba(148,163,184,0.15);">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';background:' + BG + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:center;flex-shrink:0;padding:10px 30px;background:' + PANEL + ';">' +
          '<span class="text-[12px] font-medium text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10.5px] ml-2 flex-shrink-0" style="color:#64748B;">· 简历续页</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:26px 30px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:8px 30px;text-align:right;border-top:1px solid rgba(148,163,184,0.12);">' +
          '<span class="text-[10.5px]" style="color:#64748B;">第 ' + model.number + ' 页</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['7'] = {
    id: '7',
    name: '深色暗夜',
    description: '深色页底、右侧信息栏与霓虹蓝点缀，科技氛围',
    colors: { main: '#38BDF8', accent: '#818CF8', light: '#1E293B', dark: '#0B1120' },
    recommend: '技术、设计（偏好深色）',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
