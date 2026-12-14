// 模板 8：松绿清新 —— 浅绿侧栏 + 白底主栏。
// 参考素材：五百丁/全民简历绿色左右分栏模板（浅绿信息栏、白底卡片、绿色章节），
// 以及爱办公绿色简约风单页简历；改为松绿主色 + 浅绿茶绿侧栏，避免与深蓝侧栏（模板1）重复。
// 设计要点：浅绿侧栏承载个人信息/荣誉/证书/自评；主栏图标方块章节 + 细线；续页保留左侧绿色带。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var FONT = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',sans-serif";

  var GREEN = '#2F7A55';
  var DEEP = '#1F3D2B';
  var SOFT = '#7FB894';
  var PALE = '#EAF4EC';
  var LINE = '#D5E7DA';
  var BODY = '#4A5D50';
  var MUTED = '#6B8F77';

  var SECTION_ICONS = {
    education: 'fa-graduation-cap', skills: 'fa-wrench', experience: 'fa-briefcase',
    projects: 'fa-folder-open', campus: 'fa-university', papers: 'fa-file-text-o',
    patents: 'fa-lightbulb-o', copyrights: 'fa-book', honors: 'fa-trophy',
    certificates: 'fa-certificate', selfIntro: 'fa-user', supplement: 'fa-plus-circle'
  };

  function sectionIcon(id) {
    return SECTION_ICONS[id] || 'fa-leaf';
  }

  function renderSection(block) {
    if (block.slot === 'sidebar') {
      return '<div class="resume-block mt-4 mb-2">' +
        '<div class="flex items-center gap-1.5">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[10px] flex-shrink-0" style="color:' + GREEN + ';"></i>' +
          '<h3 class="text-[11px] leading-4 font-bold tracking-[0.18em] flex-shrink-0" style="color:' + GREEN + ';">' +
            S.escapeHtml(block.title) +
          '</h3>' +
          '<span class="flex-1" style="height:1px;background:' + LINE + ';"></span>' +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2">' +
        '<span class="flex-shrink-0 inline-flex items-center justify-center" style="width:20px;height:20px;border-radius:6px;background:' + PALE + ';border:1px solid ' + LINE + ';">' +
          '<i class="fa ' + sectionIcon(block.sectionId) + ' text-[10px]" style="color:' + GREEN + ';"></i>' +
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
      ? '<div style="width:86px;height:86px;border-radius:50%;overflow:hidden;border:3px solid ' + GREEN + ';margin:0 auto 10px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '<div style="width:86px;height:86px;border-radius:50%;border:3px solid ' + GREEN + ';margin:0 auto 10px;background:#fff;display:flex;align-items:center;justify-content:center;">' +
          '<i class="fa fa-user text-3xl" style="color:' + SOFT + ';"></i>' +
        '</div>';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block text-center" style="border-bottom:1px solid ' + LINE + ';padding-bottom:12px;">' +
      avatar +
      '<h2 class="text-[21px] leading-[27px] font-bold break-words" style="color:' + DEEP + ';">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<div class="mt-1.5"><span class="inline-block max-w-full rounded-full px-3 py-0.5 text-[11.5px] leading-5 text-white break-words" style="background:' + GREEN + ';">' +
            S.escapeHtml(block.jobIntention) +
          '</span></div>'
        : '') +
      (meta.length
        ? '<div class="mt-1.5 text-[10px] leading-4 break-words" style="color:' + MUTED + ';">' +
            S.escapeHtml(meta.join(' · ')) +
          '</div>'
        : '') +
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
      return '<div class="flex items-start gap-2 text-[11px] leading-[17px]" style="color:' + BODY + ';">' +
        '<span class="flex-shrink-0 inline-flex items-center justify-center" style="width:18px;height:18px;border-radius:50%;background:#fff;border:1px solid ' + LINE + ';">' +
          '<i class="fa ' + icon + ' text-[9px]" style="color:' + GREEN + ';"></i>' +
        '</span>' +
        '<span class="min-w-0 flex-1 pt-0.5">' + value + '</span>' +
      '</div>';
    }).join('');
    return '<div class="resume-block mt-3 space-y-1.5">' + rows + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="color:' + GREEN + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0" style="color:' + MUTED + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div data-rs-font="entry" class="text-[13px] leading-[18px] font-bold min-w-0 flex-1 break-words" style="color:' + DEEP + ';">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    if (block.slot === 'sidebar') {
      var cardStyle = block.groupId === 'selfIntro'
        ? 'background:#fff;border:1px solid ' + LINE + ';border-radius:10px;padding:8px 10px;'
        : '';
      return '<div class="resume-block mb-2 text-[11px] leading-[17px]" style="color:' + BODY + ';' + cardStyle + '">' +
        S.continuedLabel(block, 'text-[#9DBBA6]') +
        '<div class="min-w-0 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' +
          S.multiline(block.text) +
        '</div>' +
      '</div>';
    }
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + SOFT + ';">•</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-[18px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-[#9DBBA6]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + GREEN + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-[#9DBBA6]') +
      '<div class="min-w-0 break-all" style="color:' + BODY + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#9DBBA6]') +
      '<div class="rounded-xl px-3 py-2 flex flex-wrap gap-1.5" style="background:#F4FAF5;border:1px solid ' + LINE + ';">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full rounded-full px-2.5 py-0.5 text-[10.5px] leading-4" style="background:#fff;border:1px solid #BFDBC7;color:' + GREEN + ';overflow-wrap:anywhere;word-break:break-word;">' +
            S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    var main = block.slot === 'main';
    return '<div class="resume-block mb-1 ' + (main ? 'text-[12px] leading-[18px]' : 'text-[11px] leading-[17px]') + '" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#9DBBA6]') +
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
        '<div style="display:flex;height:100%;min-width:0;">' +
          '<aside style="width:32%;height:100%;min-width:0;padding:20px 16px;box-sizing:border-box;overflow:hidden;background:' + PALE + ';border-right:1px solid ' + LINE + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</aside>' +
          '<div class="resume-main" style="width:68%;height:100%;min-width:0;padding:22px 26px 24px 22px;box-sizing:border-box;overflow:hidden;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：左侧保留松绿色带，页眉叶形图标 + 姓名，呼应第一页侧栏
    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + FONT + ';">' +
      '<div style="display:flex;height:100%;min-width:0;">' +
        '<div style="width:12px;flex-shrink:0;background:linear-gradient(180deg,' + SOFT + ',' + GREEN + ');"></div>' +
        '<div style="flex:1;min-width:0;display:flex;flex-direction:column;height:100%;">' +
          '<header style="display:flex;align-items:center;justify-content:space-between;flex-shrink:0;padding:16px 28px 12px;border-bottom:1px solid ' + LINE + ';">' +
            '<span class="inline-flex items-center gap-2 min-w-0">' +
              '<span class="flex-shrink-0 inline-flex items-center justify-center" style="width:20px;height:20px;border-radius:6px;background:' + PALE + ';border:1px solid ' + LINE + ';">' +
                '<i class="fa fa-leaf text-[10px]" style="color:' + GREEN + ';"></i>' +
              '</span>' +
              '<span class="text-[13px] leading-5 font-bold break-words" style="color:' + DEEP + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '</span>' +
            '<span class="text-[10.5px] flex-shrink-0 ml-3" style="color:' + MUTED + ';">' + S.t('简历 · 续', 'Continued') + '</span>' +
          '</header>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 28px 16px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<footer style="flex-shrink:0;padding:10px 28px;text-align:right;border-top:1px solid ' + LINE + ';">' +
            '<span class="text-[10.5px]" style="color:' + MUTED + ';">' + S.pageText(model.number) + '</span>' +
          '</footer>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['8'] = {
    id: '8',
    name: '松绿清新',
    description: '浅绿茶绿侧栏与图标方块章节，清爽自然',
    colors: { main: '#2F7A55', accent: '#7FB894', light: '#EAF4EC', dark: '#1F3D2B' },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: ['honors', 'certificates', 'selfIntro']
    },
    renderPage: renderPage
  };
})();