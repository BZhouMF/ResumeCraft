// 模板 14：作品集 —— 暖纸底、深色头图、珊瑚色编号，项目优先并带 2 列配图。
// 适合设计、品牌、内容、产品等需要“看图”的岗位；配图只在声明 projectGallery 的此模板渲染。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var SANS = "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',Arial,sans-serif";
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";

  var PAPER = '#F7F4EF';
  var CARD = '#FFFFFF';
  var INK = '#171614';
  var BODY = '#4A443D';
  var MUTED = '#857C70';
  var LINE = '#E4DCCE';
  var ACCENT = '#E4572E';
  var DARK = '#1C1B19';

  var TITLES = {
    selfIntro: ['个人简介', 'Profile'],
    projects: ['精选项目', 'Selected Work'],
    experience: ['工作经历', 'Experience'],
    education: ['教育背景', 'Education'],
    skills: ['能力清单', 'Capabilities'],
    honors: ['奖项与荣誉', 'Recognition'],
    certificates: ['证书', 'Certifications'],
    campus: ['校园与社区', 'Campus & Community'],
    papers: ['论文', 'Publications'],
    patents: ['专利', 'Patents'],
    copyrights: ['著作权', 'Copyrights']
  };

  var NUMBERS = {
    projects: '01',
    experience: '02',
    education: '03',
    skills: '04',
    honors: '05',
    certificates: '06',
    campus: '07',
    papers: '08',
    patents: '09',
    copyrights: '10'
  };

  function sectionLabel(block) {
    var pair = TITLES[block.sectionId];
    return pair ? S.t(pair[0], pair[1]) : block.title;
  }

  function renderSection(block) {
    var number = block.sectionNumber
      ? (block.sectionNumber < 10 ? '0' + block.sectionNumber : String(block.sectionNumber))
      : (NUMBERS[block.sectionId] || '');
    var label = sectionLabel(block);
    if (block.sectionId === 'selfIntro') {
      return '<div class="resume-block mt-4 mb-2 flex items-center gap-2.5">' +
        '<span style="width:18px;height:3px;background:' + ACCENT + ';display:inline-block;"></span>' +
        '<span class="text-[10px] leading-4 font-bold tracking-[0.22em] uppercase" style="color:' + ACCENT + ';">' + S.escapeHtml(label) + '</span>' +
        '<span class="flex-1" style="height:1px;background:' + LINE + ';"></span>' +
      '</div>';
    }
    return '<div class="resume-block mt-4 mb-2 flex items-baseline gap-3">' +
      (number ? '<span class="flex-shrink-0 text-[17px] leading-5 font-bold" style="font-family:' + SERIF + ';color:' + ACCENT + ';">' + number + '</span>' : '') +
      '<h2 data-rs-accent="title" class="text-[12px] leading-4 font-bold tracking-[0.14em] uppercase flex-shrink-0" style="color:' + INK + ';">' + S.escapeHtml(label) + '</h2>' +
      '<span class="flex-1" style="height:1px;background:' + LINE + ';"></span>' +
    '</div>';
  }

  function renderProfile(block) {
    var display = block.display || {};
    var inMain = block.slot === 'main';
    var avatar = display.avatar === false
      ? ''
      : block.avatar
      ? '<div class="flex-shrink-0" style="width:104px;height:104px;border-radius:22px;overflow:hidden;border:2px solid ' + (inMain ? LINE : 'rgba(255,255,255,0.22)') + ';background:' + (inMain ? '#ECE5D9' : '#2B2926') + ';">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block flex items-center gap-5">' +
      '<div class="min-w-0 flex-1">' +
        '<div class="text-[9.5px] leading-4 font-bold tracking-[0.24em] uppercase" style="color:' + ACCENT + ';">PORTFOLIO / RESUME</div>' +
        '<h2 class="mt-1 text-[38px] leading-[42px] font-bold break-words tracking-[-0.02em]" style="font-family:' + SANS + ';color:' + (inMain ? INK : '#FFFFFF') + ';">' +
          S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
        '</h2>' +
        (block.jobIntention
          ? '<div class="mt-1 text-[13px] leading-5 break-words" style="color:' + (inMain ? BODY : 'rgba(255,255,255,0.86)') + ';">' + S.escapeHtml(block.jobIntention) + '</div>'
          : '') +
        (meta.length
          ? '<div class="mt-1 text-[10px] leading-4 break-words" style="color:' + (inMain ? MUTED : 'rgba(255,255,255,0.52)') + ';">' + S.escapeHtml(meta.join(' · ')) + '</div>'
          : '') +
      '</div>' +
      avatar +
    '</div>';
  }

  function renderContact(block) {
    var inMain = block.slot === 'main';
    var parts = block.items.map(function(item) {
      var inner = item.link && S.safeUrl(item.value)
        ? '<a href="' + S.escapeHtml(S.safeUrl(item.value)) + '" target="_blank" rel="noopener noreferrer" class="break-all underline decoration-1 underline-offset-2" style="color:' + (inMain ? BODY : 'rgba(255,255,255,0.82)') + ';">' + S.escapeHtml(item.value) + '</a>'
        : '<span class="break-words" style="color:' + (inMain ? BODY : 'rgba(255,255,255,0.82)') + ';">' + S.escapeHtml(item.value) + '</span>';
      return '<span class="inline-flex items-baseline gap-1.5 max-w-full">' +
        '<span class="flex-shrink-0 text-[9px] font-bold tracking-[0.12em] uppercase" style="color:' + ACCENT + ';">' + S.escapeHtml(item.label) + '</span>' +
        '<span class="text-[10px] leading-4">' + inner + '</span>' +
      '</span>';
    }).join('');
    return '<div class="resume-block mt-3 flex flex-wrap gap-x-5 gap-y-1">' + parts + '</div>';
  }

  function renderEntry(block) {
    var isProject = String(block.groupId || '').indexOf('projects:') === 0;
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 break-words" style="color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10px] leading-4 text-right break-words max-w-[140px] flex-shrink-0" style="color:' + MUTED + ';">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-1.5">' +
      '<div class="flex items-start gap-3">' +
        '<div class="min-w-0 flex-1">' +
          '<div data-rs-font="entry" class="' + (isProject ? 'text-[17px] leading-[23px]' : 'text-[13.5px] leading-[19px]') + ' font-bold break-words" style="color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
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
    return '<div class="resume-block mb-1 text-[11.5px] leading-[19px]" style="color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-[#A39A8D]') +
      '<div class="flex items-start gap-1.5">' + prefix +
        '<div class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderLink(block) {
    var href = S.safeUrl(block.url || block.text);
    var label = block.label || block.url || block.text;
    var content = S.escapeHtml(label);
    if (href) {
      content = '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="break-all" style="color:' + ACCENT + ';text-decoration:none;">' + content + '</a>';
    }
    return '<div class="resume-block mb-1.5" style="display:inline-flex;vertical-align:middle;margin-right:7px;">' +
      S.continuedLabel(block, 'text-[#A39A8D]') +
      '<span class="inline-flex items-center gap-1.5 max-w-full" style="border:1px solid rgba(228,87,46,0.4);background:rgba(228,87,46,0.06);border-radius:9999px;padding:2px 8px;font-size:9.5px;line-height:14px;">' +
        '<span style="color:' + ACCENT + ';">↗</span>' + content +
      '</span>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#A39A8D]') +
      '<div class="flex flex-wrap gap-1.5" style="background:' + CARD + ';border:1px solid ' + LINE + ';border-radius:12px;padding:9px 11px;">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full" style="font-size:10.5px;line-height:17px;color:' + BODY + ';border-bottom:1px solid rgba(228,87,46,0.28);overflow-wrap:anywhere;word-break:break-word;">' + S.escapeHtml(item) + '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[11px] leading-[18px]" style="color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#A39A8D]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + ACCENT + ';">▪</span>' +
        '<span class="min-w-0 flex-1 break-words" style="overflow-wrap:anywhere;word-break:break-word;">' + S.multiline(block.text) + '</span>' +
      '</div>' +
    '</div>';
  }

  function renderGallery(block) {
    var images = (block.images || []).filter(function(image) { return image && image.src; });
    if (!images.length) return '';
    var count = images.length;
    var cells = images.map(function(image, index) {
      var single = count === 1;
      var oddLast = count % 2 === 1 && index === count - 1;
      var height = single ? 140 : oddLast ? 116 : 92;
      var span = single || oddLast ? 'grid-column:span 2;' : '';
      var caption = image.caption
        ? '<div class="mt-1 text-[9.5px] leading-3 break-words" style="color:' + MUTED + ';">' + S.escapeHtml(image.caption) + '</div>'
        : '';
      return '<div class="min-w-0" style="' + span + '">' +
        '<div style="height:' + height + 'px;border-radius:12px;overflow:hidden;background:#E8E1D5;border:1px solid ' + LINE + ';">' +
          '<img src="' + S.escapeHtml(image.src) + '" alt="' + S.escapeHtml(image.caption || S.t('项目配图', 'Project image')) + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>' + caption +
      '</div>';
    }).join('');
    return '<div class="resume-block mb-3" style="margin-top:7px;">' +
      S.continuedLabel(block, 'text-[#A39A8D]') +
      '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;">' + cells + '</div>' +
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
      case 'gallery': return renderGallery(block);
      default: return '';
    }
  }

  function renderBlocks(blocks) {
    return (blocks || []).map(function(block) {
      return S.annotateBlock(block, renderBlock(block));
    }).join('');
  }

  function renderPage(model) {
    var content = '<div style="display:flex;flex-direction:column;height:100%;min-width:0;background:' + PAPER + ';">' +
      (model.number === 1
        ? '<header style="height:190px;flex-shrink:0;overflow:hidden;padding:20px 54px 14px;box-sizing:border-box;background:' + DARK + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' + renderBlocks(model.sidebarBlocks) + '</div>' +
          '</header>'
        : '<div style="flex-shrink:0;"><div style="height:6px;background:' + ACCENT + ';"></div>' +
          '<header style="height:48px;padding:0 54px;display:flex;justify-content:space-between;align-items:center;background:' + CARD + ';border-bottom:1px solid ' + LINE + ';">' +
            '<span class="text-[11px] font-bold break-words" style="color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
            '<span class="text-[9px] tracking-[0.2em] uppercase" style="color:' + ACCENT + ';">Portfolio / ' + S.escapeHtml(S.t('作品集', 'PORTFOLIO')) + '</span>' +
          '</header></div>') +
      '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:' + (model.number === 1 ? '18px 54px 0' : '18px 54px 0') + ';box-sizing:border-box;">' +
        '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' + renderBlocks(model.mainBlocks) + '</div>' +
      '</div>' +
      '<footer style="flex-shrink:0;height:36px;padding:0 54px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid ' + LINE + ';">' +
        '<span class="text-[9px] tracking-[0.08em]" style="color:' + MUTED + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
        '<span class="text-[9px] tracking-[0.16em]" style="color:' + MUTED + ';">' + S.pageText(model.number) + '</span>' +
      '</footer>' +
    '</div>';
    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + SANS + ';background:' + PAPER + ';">' + content + '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['14'] = {
    id: '14',
    name: '作品集',
    description: '暖纸底、珊瑚编号与项目配图，适合设计、品牌与内容岗位',
    colors: { main: '#E4572E', accent: '#857C70', light: '#F7F4EF', dark: '#171614' },
    features: { projectGallery: true },
    layout: {
      main: ['selfIntro', 'projects', 'research', 'experience', 'education', 'skills', 'languages', 'transition', 'honors', 'certificates', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
