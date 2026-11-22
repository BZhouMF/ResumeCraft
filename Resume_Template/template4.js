// 模板 4：墨金商务 —— 深海军蓝侧栏 + 金色细节点缀，稳重高级。
// 参考方向：企业高管/金融行业简历的保守深色系 + 金属点缀配色。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;

  var NAVY = '#14213D';
  var GOLD = '#C8A24B';
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mt-4 mb-2">' +
        '<div style="border-bottom:1px solid rgba(200,162,75,0.55);padding-bottom:4px;">' +
          '<h3 class="text-[11px] font-bold tracking-[0.2em] text-white" style="color:#EAD9A8;">' +
            S.escapeHtml(block.title) +
          '</h3>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2">' +
      '<div style="display:flex;align-items:center;border-bottom:1px solid #E5E7EB;padding-bottom:5px;">' +
        '<span style="width:3px;height:14px;background:' + GOLD + ';margin-right:8px;border-radius:2px;"></span>' +
        '<h2 class="text-[14px] leading-5 font-bold text-gray-900 tracking-wide">' +
          S.escapeHtml(block.title) +
        '</h2>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var avatar = block.avatar
      ? '<div style="width:96px;height:96px;border-radius:50%;overflow:hidden;border:2px solid ' + GOLD + ';margin:0 auto 10px;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="头像" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    return '<div class="resume-block text-center" style="border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:14px;margin-bottom:2px;">' +
      avatar +
      '<h2 class="text-[22px] leading-[28px] font-bold text-white break-words" style="font-family:' + SERIF + ';">' +
        S.escapeHtml(block.fullname || '姓名') +
      '</h2>' +
      (block.jobIntention
        ? '<p class="text-[12.5px] leading-5 mt-1 break-words" style="color:#EAD9A8;">' +
            S.escapeHtml(block.jobIntention) +
          '</p>'
        : '') +
      (block.age
        ? '<p class="text-[10.5px] leading-4 mt-0.5 text-white/60">' + S.escapeHtml(block.age) + ' 岁</p>'
        : '') +
      (block.politicalStatus
        ? '<p class="inline-block mt-1.5 px-2 py-0.5 rounded-full text-[10.5px] leading-4 text-white/85" style="background:rgba(200,162,75,0.18);border:1px solid rgba(200,162,75,0.45);">' +
            S.escapeHtml(block.politicalStatus) +
          '</p>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var rows = block.items.map(function(item) {
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/25 underline-offset-2 break-all">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-all">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-1.5 text-[11px] leading-[17px] text-white/85">' +
        '<span class="flex-shrink-0" style="color:' + GOLD + ';">·</span>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3">' +
      '<h3 class="text-[11px] font-bold tracking-[0.2em] mb-1.5" style="color:#EAD9A8;">联系方式</h3>' +
      '<div class="space-y-1">' + rows + '</div>' +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div class="text-[12px] leading-[18px] text-gray-500 break-words">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div class="text-[10.5px] leading-4 text-gray-400 text-right break-words max-w-[150px]">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + NAVY + ';">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var selfIntroStyle = block.groupId === 'selfIntro'
        ? 'background:rgba(255,255,255,0.06);border-left:2px solid ' + GOLD + ';border-radius:0 6px 6px 0;padding:6px 8px;'
        : '';
      return '<div class="resume-block mb-2 text-[11.5px] leading-[18px] text-white/85" style="' + selfIntroStyle + '">' +
        S.continuedLabel(block, 'text-white/50') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var textClass = block.muted ? 'text-gray-500' : 'text-gray-600';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + GOLD + ';">▸</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-5 ' + textClass + '">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="flex items-start gap-1.5">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.text);
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline break-all" style="color:' + NAVY + ';">' +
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
      '<div class="rounded-lg px-2.5 py-2 flex flex-wrap gap-1.5" style="background:#FAF6EC;border:1px solid #EFE5C8;">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-sm px-2 py-0.5 text-[10.5px] leading-4 border" style="background:#fff;border-color:#E5D9B8;color:#7A6A3A;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    var textClass = main
      ? 'text-[12px] leading-5 text-gray-600'
      : 'text-[11px] leading-[17px] text-white/85';
    return '<div class="resume-block mb-1 ' + textClass + '">' +
      S.continuedLabel(block, main ? 'text-gray-300' : 'text-white/50') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + GOLD + ';">·</span>' +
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

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside style="width:30%;height:100%;min-width:0;padding:24px 18px;box-sizing:border-box;overflow:hidden;background:' + NAVY + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              '<div style="height:4px;background:linear-gradient(90deg,' + GOLD + ',#E3CE8F);margin:0 0 14px;"></div>' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div class="resume-main" style="width:70%;height:100%;min-width:0;padding:26px 30px;box-sizing:border-box;overflow:hidden;">' +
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
        '<header style="display:flex;align-items:center;flex-shrink:0;padding:10px 30px;background:' + NAVY + ';">' +
          '<span class="text-[12px] font-medium text-white break-words">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-white/50 text-[10.5px] ml-2 flex-shrink-0">· 简历续页</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:26px 30px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:8px 30px;text-align:right;border-top:1px solid #E5E7EB;">' +
          '<span class="text-[10.5px] text-gray-400">第 ' + model.number + ' 页</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['4'] = {
    id: '4',
    name: '墨金商务',
    description: '海军蓝侧栏配金线点缀，沉稳有格调',
    colors: { main: '#14213D', accent: '#C8A24B', light: '#FAF6EC', dark: '#0C1729' },
    recommend: '金融、管理、咨询',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
