// 模板 6：杂志衬线 —— 米白纸感 + 居中大标题 + 宽字距章节 + 双线分隔。
// 参考素材：米色编辑风简历（居中超大姓名、副题点缀、细线章节、克制排版）。
// 设计要点：衬线字体贯穿全文；页眉页脚双线；续页居中页眉延续杂志刊头感。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";

  var PAPER = '#FBF8F2';
  var INK = '#2B2118';
  var RUST = '#9A3412';
  var MUTED = '#6B5D4F';
  var LINE = '#D8CCB8';
  var BODY = '#4B3F33';

  function renderSection(block) {
    return '<div class="resume-block mt-6 mb-2.5">' +
      '<div class="flex items-center gap-3">' +
        '<span class="flex-shrink-0" style="color:' + RUST + ';font-size:9px;">◆</span>' +
        '<h2 data-rs-accent="title" class="text-[13px] leading-5 font-bold tracking-[0.3em] flex-shrink-0" style="font-family:' + SERIF + ';color:' + INK + ';">' +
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
      ? '<div style="width:60px;height:60px;border-radius:50%;overflow:hidden;border:1px solid ' + LINE + ';margin:0 auto 8px;background:#fff;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="' + S.t('头像', 'Profile photo') + '" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    var meta = [];
    if (display.age !== false && block.age) meta.push(S.ageText(block.age));
    if (display.politicalStatus !== false && block.politicalStatus) meta.push(block.politicalStatus);
    return '<div class="resume-block text-center">' +
      avatar +
      '<h2 class="text-[27px] leading-[34px] font-bold break-words tracking-[0.1em]" style="font-family:' + SERIF + ';color:' + INK + ';">' +
        S.escapeHtml(block.fullname || S.t('姓名', 'Your Name')) +
      '</h2>' +
      (block.jobIntention
        ? '<div class="mt-1 text-[12px] leading-5 tracking-[0.28em] break-words" style="color:' + RUST + ';">' +
            '· ' + S.escapeHtml(block.jobIntention) + ' ·' +
          '</div>'
        : '') +
      (meta.length
        ? '<div class="mt-0.5 text-[10.5px] leading-4" style="color:' + MUTED + ';">' +
            S.escapeHtml(meta.join(' · ')) +
          '</div>'
        : '') +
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
        '<span style="color:' + RUST + ';">' + S.escapeHtml(item.label) + '</span>' + inner +
      '</span>';
    }).join('<span class="mx-2" style="color:' + LINE + ';">·</span>');
    return '<div class="resume-block mt-2 text-[11px] leading-4 flex flex-wrap justify-center gap-y-0.5">' + parts + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div data-rs-font="subtitle" class="text-[12px] leading-[18px] break-words" style="font-family:' + SERIF + ';color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div data-rs-font="subtitle" class="text-[10.5px] leading-4 text-right break-words max-w-[150px] flex-shrink-0 italic" style="color:#9A8B7A;">' + S.escapeHtml(block.date) + '</div>'
      : '';
    var timeline = Boolean(block.experienceTimeline);
    var dot = timeline
      ? '<span style="position:absolute;left:-22px;top:6px;width:7px;height:7px;border-radius:50%;background:' + RUST + ';"></span>'
      : '';
    return '<div class="resume-block mb-2"' + (timeline ? ' style="position:relative;"' : '') + '>' +
      dot +
      '<div class="flex justify-between items-start gap-3">' +
        '<div data-rs-font="entry" class="text-[13.5px] leading-[19px] font-bold min-w-0 flex-1 break-words" style="font-family:' + SERIF + ';color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + RUST + ';">—</span>'
      : '';
    return '<div class="resume-block mb-1.5 text-[12px] leading-6" style="font-family:' + SERIF + ';color:' + (block.muted ? MUTED : BODY) + ';">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline underline-offset-2 break-all" style="color:' + RUST + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
      '<div class="min-w-0 break-all" style="color:' + MUTED + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    if (block.chipStyle === 'columns') {
      return '<div class="resume-block mb-2">' +
        S.continuedLabel(block, 'text-[#B8A98F]') +
        '<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:20px;row-gap:4px;">' +
          block.items.map(function(item) {
            return '<span class="max-w-full text-[11.5px] leading-4" style="font-family:' + SERIF + ';color:' + BODY + ';overflow-wrap:anywhere;word-break:break-word;">' +
              '<span style="color:' + RUST + ';font-size:8px;">◆</span> ' + S.escapeHtml(item) +
            '</span>';
          }).join('') +
        '</div>' +
      '</div>';
    }
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
      '<div class="flex flex-wrap gap-x-4 gap-y-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full text-[11.5px] leading-4" style="font-family:' + SERIF + ';color:' + BODY + ';overflow-wrap:anywhere;word-break:break-word;">' +
            '<span style="color:' + RUST + ';font-size:8px;">◆</span> ' + S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-6" style="font-family:' + SERIF + ';color:' + BODY + ';">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
      '<div class="flex items-start gap-2">' +
        '<span class="flex-shrink-0" style="color:' + RUST + ';">·</span>' +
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
    var html = '';
    var timelineOpen = false;
    (blocks || []).forEach(function(block) {
      var timeline = Boolean(block.experienceTimeline);
      if (timeline && !timelineOpen) {
        html += '<div style="border-left:1px solid ' + LINE + ';padding-left:18px;margin-left:3px;">';
        timelineOpen = true;
      } else if (!timeline && timelineOpen) {
        html += '</div>';
        timelineOpen = false;
      }
      html += window.ResumeTemplateShared.annotateBlock(block, renderBlock(block));
    });
    if (timelineOpen) html += '</div>';
    return html;
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<div style="height:248px;flex-shrink:0;overflow:hidden;padding:22px 48px 14px;box-sizing:border-box;border-bottom:4px double ' + LINE + ';">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 48px 24px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    // 续页：居中刊头式页眉 + 双线，页脚居中页码，延续杂志感
    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="flex-shrink:0;padding:18px 48px 12px;text-align:center;border-bottom:4px double ' + LINE + ';">' +
          '<span class="text-[13px] font-bold tracking-[0.25em] break-words" style="color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10.5px] tracking-[0.2em] ml-3" style="color:#9A8B7A;">' + S.t('· 简历续刊 ·', '· CONTINUED ·') + '</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:10px 48px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:10px 48px;text-align:center;border-top:1px solid ' + LINE + ';">' +
          '<span class="text-[10.5px] tracking-[0.2em]" style="color:#9A8B7A;">— ' + S.pageText(model.number) + ' —</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['6'] = {
    id: '6',
    name: '杂志衬线',
    description: '米白纸感、居中刊头与双线分隔，文艺优雅',
    colors: { main: '#9A3412', accent: '#7C5C3E', light: '#F5EFE4', dark: '#2B2118' },
    features: { variants: { skillStyle: ['columns'], experienceLayout: ['timeline'] } },
    layout: {
      main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
