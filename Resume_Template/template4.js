// 模板 4：墨金商务 —— 深海军蓝侧栏 + 金色点缀 + 图标章节 + 时间线正文。
// 参考素材：深蓝侧栏商务简历（白圈圆形头像、侧栏图标章节、正文图标方块标题、教育时间线）。
// 设计要点：侧栏通栏深蓝；正文标题带图标方块；续页保留左侧深蓝色带与金线。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var NAVY = '#14213D';
  var GOLD = '#C8A24B';
  var GOLD_LIGHT = '#EAD9A8';

  var SECTION_ICONS = {
    education: 'fa-graduation-cap', skills: 'fa-cogs', experience: 'fa-briefcase',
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
        '<div class="flex items-center gap-1.5" style="border-bottom:1px solid rgba(200,162,75,0.45);padding-bottom:5px;">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[10px]" style="color:' + GOLD + ';"></i>' +
          '<h3 class="text-[11px] leading-4 font-bold tracking-[0.2em]" style="color:' + GOLD_LIGHT + ';">' +
            S.escapeHtml(block.title) +
          '</h3>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2.5">' +
        '<span class="inline-flex items-center justify-center flex-shrink-0" style="width:24px;height:24px;border-radius:6px;background:' + NAVY + ';">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[11px]" style="color:' + GOLD_LIGHT + ';"></i>' +
        '</span>' +
        '<h2 data-rs-accent="title" class="text-[14px] leading-5 font-bold tracking-wide flex-shrink-0" style="color:' + NAVY + ';">' +
          S.escapeHtml(block.title) +
        '</h2>' +
        '<span class="flex-1" style="height:1px;background:#E5E7EB;"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div style="width:96px;height:96px;border-radius:50%;overflow:hidden;border:3px solid ' + GOLD + ';margin:0 auto 10px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:96px;height:96px;border-radius:50%;border:3px solid ' + GOLD + ';margin:0 auto 10px;background:rgba(255,255,255,0.08);display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl text-white/40"></i>' +
        '</div>';
    return '<div class="resume-block text-center" style="border-bottom:1px solid rgba(255,255,255,0.14);padding-bottom:14px;">' +
      avatar +
      '<h2 class="text-[21px] leading-[27px] font-bold text-white break-words">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<p class="text-[12.5px] leading-5 mt-1 break-words" style="color:' + GOLD_LIGHT + ';">' +
            S.escapeHtml(block.jobIntention) +
          '</p>'
        : '') +
      (display.age !== false && block.age
        ? '<p class="text-[10.5px] leading-4 mt-0.5 text-white/60">' + S.escapeHtml(S.ageText(block.age)) + '</p>'
        : '') +
      (display.politicalStatus !== false && block.politicalStatus
        ? '<p class="inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] leading-4 text-white/85 break-words" style="background:rgba(200,162,75,0.16);border:1px solid rgba(200,162,75,0.5);">' +
            S.escapeHtml(block.politicalStatus) +
          '</p>'
        : '') +
    '</div>';
  }

  function renderContact(block) {
    var icons = { phone: 'fa-phone', email: 'fa-envelope', website: 'fa-globe', address: 'fa-map-marker', preference: 'fa-briefcase', personal: 'fa-id-card' };
    var rows = block.items.map(function(item) {
      var icon = icons[item.kind] || 'fa-circle';
      var value = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="underline decoration-white/25 underline-offset-2 break-all">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words">' + S.escapeHtml(item.value) + '</span>';
      return '<div class="flex items-start gap-2 text-[11px] leading-[17px] text-white/85">' +
        '<i class="fa ' + icon + ' text-[10px] flex-shrink-0" style="color:' + GOLD + ';margin-top:3px;"></i>' +
        '<span class="min-w-0 flex-1">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3">' +
      '<div class="flex items-center gap-1.5 mb-1.5" style="border-bottom:1px solid rgba(200,162,75,0.45);padding-bottom:5px;">' +
        '<i class="fa fa-address-book-o text-[10px]" style="color:' + GOLD + ';"></i>' +
        '<h3 class="text-[11px] leading-4 font-bold tracking-[0.2em]" style="color:' + GOLD_LIGHT + ';">' + S.t('联系方式', 'Contact') + '</h3>' +
      '</div>' +
      '<div class="space-y-1.5">' + rows + '</div>' +
    '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] text-gray-500 break-words" style="margin-left:15px;">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-gray-400 text-right break-words max-w-[150px] flex-shrink-0">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-1.5">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="flex items-start gap-2 min-w-0 flex-1">' +
          '<span class="flex-shrink-0" style="width:7px;height:7px;border-radius:50%;background:' + GOLD + ';margin-top:6px;"></span>' +
          '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + NAVY + ';">' + S.escapeHtml(block.title) + '</div>' +
        '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var cardStyle = block.groupId === 'selfIntro'
        ? 'background:rgba(255,255,255,0.06);border-left:2px solid ' + GOLD + ';border-radius:0 8px 8px 0;padding:7px 9px;'
        : '';
      return '<div class="resume-block mb-2 text-[11px] leading-[17px] text-white/85" style="' + cardStyle + '">' +
        S.continuedLabel(block, 'text-white/45') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var timeline = isTimelineGroup(block);
    var wrapStyle = timeline
      ? 'margin-left:3px;padding-left:12px;border-left:2px solid #EFE5C8;'
      : '';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + GOLD + ';">▸</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[19px] ' + (block.muted ? 'text-gray-400' : 'text-gray-600') + '" style="' + wrapStyle + '">' +
      S.continuedLabel(block, 'text-gray-300') +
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
      ? 'margin-left:3px;padding-left:12px;border-left:2px solid #EFE5C8;'
      : '';
    var content = href
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + NAVY + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4" style="' + wrapStyle + '">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="min-w-0 break-all">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-gray-300') +
      '<div class="rounded-lg px-3 py-2 flex flex-wrap gap-1.5" style="background:#FAF6EC;border:1px solid #EFE5C8;">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded px-2 py-0.5 text-[10.5px] leading-4" style="background:#fff;border:1px solid #E5D9B8;color:#7A6A3A;overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    return '<div class="resume-block mb-1 ' + (main ? 'text-[12px] leading-[19px] text-gray-600' : 'text-[11px] leading-[17px] text-white/85') + '">' +
      S.continuedLabel(block, main ? 'text-gray-300' : 'text-white/45') +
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
    return (blocks || []).map(function(block) {
      return window.ResumeTemplateShared.annotateBlock(block, renderBlock(block));
    }).join('');
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside style="width:32%;height:100%;min-width:0;padding:24px 18px;box-sizing:border-box;overflow:hidden;background:' + NAVY + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div class="resume-main" style="width:68%;height:100%;min-width:0;padding:24px 28px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：左侧深蓝色带 + 金线，页眉金色点缀呼应第一页
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;height:100%;min-width:0;">' +
        '<div style="width:14px;flex-shrink:0;background:' + NAVY + ';border-right:2px solid ' + GOLD + ';"></div>' +
        '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
          '<header style="display:flex;align-items:baseline;justify-content:space-between;flex-shrink:0;padding:18px 28px 12px;border-bottom:1px solid #E5E7EB;">' +
            '<span class="text-[13px] font-bold break-words" style="color:' + NAVY + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '<span class="text-[10.5px] flex-shrink-0 ml-3" style="color:' + GOLD + ';">' + S.t('简历 · 续', 'Continued') + '</span>' +
          '</header>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 28px 16px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<footer style="flex-shrink:0;padding:10px 28px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid #E5E7EB;">' +
            '<span style="width:28px;height:2px;background:' + GOLD + ';"></span>' +
            '<span class="text-[10.5px] text-gray-400">' + S.pageText(model.number) + '</span>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['4'] = {
    id: '4',
    name: '墨金商务',
    description: '深蓝侧栏、图标章节与金色时间线，沉稳高级',
    colors: { main: '#14213D', accent: '#C8A24B', light: '#FAF6EC', dark: '#0C1729' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();
