// 模板 11：学术履历 —— 单栏、衬线、信息密度高，论文按编号列出，默认不喧哗。
// 适合学术 CV、研究岗、博士/教师申请：教育 → 研究经历 → 项目 → 教学 → 论文 → 专利/软著 → 荣誉 → 技能。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";

  var PAPER = '#FFFFFF';
  var INK = '#111827';
  var MUTED = '#4B5563';
  var SOFT = '#6B7280';
  var LINE = '#D1D5DB';
  var ACCENT = '#1F3A5F';

  var TITLES = {
    education: ['教育背景', 'Education'],
    experience: ['研究经历', 'Research Experience'],
    projects: ['研究项目', 'Research Projects'],
    research: ['科研基金与会议', 'Research Funding & Conferences'],
    campus: ['教学与服务', 'Teaching & Service'],
    papers: ['论文发表', 'Publications'],
    patents: ['专利', 'Patents'],
    copyrights: ['软件与著作权', 'Software & Copyrights'],
    honors: ['荣誉与奖项', 'Honors & Awards'],
    certificates: ['资质与证书', 'Certifications'],
    skills: ['技能', 'Skills'],
    selfIntro: ['研究简介', 'Research Statement']
  };

  function sectionLabel(block) {
    var pair = TITLES[block.sectionId];
    return pair ? S.t(pair[0], pair[1]) : block.title;
  }

  function renderSection(block) {
    return '<div class="resume-block mt-5 mb-2">' +
      '<div class="flex items-baseline gap-3">' +
        '<h2 data-rs-accent="title" class="text-[11.5px] leading-4 font-bold tracking-[0.18em] uppercase flex-shrink-0" style="font-family:' + SERIF + ';color:' + ACCENT + ';">' +
          S.escapeHtml(sectionLabel(block)) +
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
      ? '<div style="width:62px;height:62px;border-radius:50%;overflow:hidden;border:1px solid ' + LINE + ';margin-right:18px;flex-shrink:0;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block flex items-start">' +
      avatar +
      '<div class="min-w-0 flex-1">' +
        '<h2 class="text-[30px] leading-[36px] font-bold break-words tracking-[0.02em]" style="font-family:' + SERIF + ';color:' + INK + ';">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-0.5 text-[12.5px] leading-5 break-words" style="font-family:' + SERIF + ';color:' + ACCENT + ';">' + S.escapeHtml(block.jobIntention) + '</div>'
          : '') +
        (meta.length
          ? '<div class="mt-0.5 text-[10.5px] leading-4" style="color:' + SOFT + ';">' + S.escapeHtml(meta.join(' · ')) + '</div>'
          : '') +
      '</div>' +
    '</div>';
  }

  function renderContact(block) {
    var parts = block.items.map(function(item) {
      var inner = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="break-all underline decoration-1 underline-offset-2" style="color:' + MUTED + ';">' +
            S.escapeHtml(item.value) +
          '</a>'
        : '<span class="break-words" style="color:' + MUTED + ';">' + S.escapeHtml(item.value) + '</span>';
      return '<span class="inline-flex items-baseline gap-1 max-w-full">' +
        '<span class="flex-shrink-0" style="color:' + ACCENT + ';">' + S.escapeHtml(item.label) + '</span>' + inner +
      '</span>';
    }).join('<span class="mx-2" style="color:' + LINE + ';">|</span>');
    return '<div class="resume-block mt-2 text-[10.5px] leading-4 flex flex-wrap gap-y-0.5" style="font-family:' + SERIF + ';">' + parts + '</div>';
  }

  function paperNumber(block) {
    if (!block.groupId || block.groupId.indexOf('papers:') !== 0) return '';
    var index = Number(block.groupId.split(':')[1]);
    if (!isFinite(index)) return '';
    return '[' + (index + 1) + ']';
  }

  function renderEntry(block) {
    var number = paperNumber(block);
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-[16px] break-words" style="font-family:' + SERIF + ';color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10px] leading-4 text-right break-words max-w-[130px] flex-shrink-0" style="color:' + SOFT + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2">' +
      '<div class="flex items-start gap-2.5">' +
        (number ? '<span class="flex-shrink-0 text-[10px] leading-5" style="font-family:' + SERIF + ';color:' + ACCENT + ';">' + number + '</span>' : '') +
        '<div class="min-w-0 flex-1">' +
          '<div data-rs-font="entry" class="text-[12.5px] leading-[18px] font-semibold break-words" style="font-family:' + SERIF + ';color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
          subtitle +
        '</div>' +
        date +
      '</div>' +
    '</div>';
  }

  function renderParagraph(block) {
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + ACCENT + ';">·</span>'
      : '';
    return '<div class="resume-block mb-1 text-[11.5px] leading-[19px]" style="font-family:' + SERIF + ';color:' + (block.muted ? SOFT : MUTED) + ';">' +
      S.continuedLabel(block, 'text-[#9CA3AF]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + ACCENT + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1 text-[10px] leading-4">' +
      S.continuedLabel(block, 'text-[#9CA3AF]') +
      '<div class="min-w-0 break-all" style="font-family:' + SERIF + ';color:' + MUTED + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#9CA3AF]') +
      '<div class="flex flex-wrap gap-x-3 gap-y-1 text-[11px] leading-5" style="font-family:' + SERIF + ';color:' + MUTED + ';">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full" style="overflow-wrap:anywhere;word-break:break-word;">' +
            '<span style="color:' + ACCENT + ';">·</span> ' + S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[11px] leading-[18px]" style="font-family:' + SERIF + ';color:' + MUTED + ';">' +
      S.continuedLabel(block, 'text-[#9CA3AF]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + ACCENT + ';">▪</span>' +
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
      return S.annotateBlock(block, renderBlock(block));
    }).join('');
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page bg-white shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<header style="height:196px;flex-shrink:0;overflow:hidden;padding:34px 54px 14px;box-sizing:border-box;border-bottom:2px solid ' + INK + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</header>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:14px 54px 0;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
          '<footer style="flex-shrink:0;height:34px;padding:0 54px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
            '<span class="text-[9.5px]" style="color:' + SOFT + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '<span class="text-[9.5px]" style="color:' + SOFT + ';">' + S.pageText(model.number) + '</span>' +
          '</footer>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page bg-white shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="flex-shrink:0;height:46px;padding:0 54px;display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid ' + LINE + ';">' +
          '<span class="text-[11px] font-semibold break-words" style="color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[9.5px] tracking-[0.15em]" style="color:' + ACCENT + ';">' + S.t('学术履历', 'CURRICULUM VITAE') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:14px 54px 0;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;height:34px;padding:0 54px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
          '<span class="text-[9.5px]" style="color:' + SOFT + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[9.5px]" style="color:' + SOFT + ';">' + S.pageText(model.number) + '</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['11'] = {
    id: '11',
    name: '学术履历',
    description: '单栏衬线、论文编号与信息密度，适合学术 CV 与研究岗',
    colors: { main: '#1F3A5F', accent: '#4B5563', light: '#F3F4F6', dark: '#111827' },
    features: { variants: { dateStyle: ['dot', 'month'] } },
    layout: {
      main: ['education', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'skills', 'languages', 'transition', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
