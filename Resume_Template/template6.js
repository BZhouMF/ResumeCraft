// 模板 6：杂志衬线 —— 米白纸感 + 衬线字体 + 圆圈编号，优雅文艺。
// 参考方向：编辑部/学术简历的衬线排版与复古纸张质感设计。
(function() {
  'use strict';

  var S = window.ResumeTemplateShared;

  var INK = '#2B2118';
  var RUST = '#9A3412';
  var MUTED = '#6B5D4F';
  var PAPER = '#FBFAF7';
  var SERIF = "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif";

  var SECTION_NUMBERS = {
    education: 'Ⅰ', skills: 'Ⅱ', experience: 'Ⅲ', projects: 'Ⅳ',
    campus: 'Ⅴ', papers: 'Ⅵ', patents: 'Ⅶ', copyrights: 'Ⅷ',
    honors: 'Ⅸ', certificates: 'Ⅹ', selfIntro: 'Ⅺ', supplement: 'Ⅻ'
  };

  function renderSection(block) {
    var number = SECTION_NUMBERS[block.sectionId] || '';
    return '<div class="resume-block mt-5 mb-2.5">' +
      '<div class="flex items-center gap-2.5">' +
        (number
          ? '<span class="inline-flex items-center justify-center flex-shrink-0" style="width:20px;height:20px;border:1px solid ' + RUST + ';border-radius:50%;color:' + RUST + ';font-family:' + SERIF + ';font-size:11px;line-height:1;">' + number + '</span>'
          : '') +
        '<h2 class="text-[14px] leading-5 font-bold tracking-[0.18em]" style="font-family:' + SERIF + ';color:' + INK + ';">' +
          S.escapeHtml(block.title) +
        '</h2>' +
        '<span class="flex-1" style="height:1px;background:#E7DFD2;"></span>' +
      '</div>' +
    '</div>';
  }

  function renderProfile(block) {
    var meta = [];
    if (block.age) meta.push(block.age + ' 岁');
    if (block.politicalStatus) meta.push(block.politicalStatus);
    var avatar = block.avatar
      ? '<div style="width:56px;height:56px;border-radius:50%;overflow:hidden;border:1px solid #D8CCB8;margin:0 auto 8px;">' +
          '<img src="' + S.escapeHtml(block.avatar) + '" alt="头像" style="width:100%;height:100%;object-fit:cover;">' +
        '</div>'
      : '';
    return '<div class="resume-block text-center">' +
      avatar +
      '<h2 class="text-[27px] leading-[34px] font-bold break-words tracking-[0.06em]" style="font-family:' + SERIF + ';color:' + INK + ';">' +
        S.escapeHtml(block.fullname || '姓名') +
      '</h2>' +
      '<div class="mt-1.5 text-[13px] leading-5 break-words" style="color:' + RUST + ';">' +
        (block.jobIntention ? S.escapeHtml(block.jobIntention) : '') +
      '</div>' +
      (meta.length
        ? '<div class="mt-1 text-[10.5px] leading-4" style="color:' + MUTED + ';">' +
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
        : '<span class="break-all" style="color:' + MUTED + ';">' + S.escapeHtml(item.value) + '</span>';
      return '<span class="inline-flex items-baseline gap-1 max-w-full">' +
        '<span style="color:' + RUST + ';">' + S.escapeHtml(item.label) + '</span>' + inner +
      '</span>';
    }).join('<span class="mx-2" style="color:#D8CCB8;">·</span>');
    return '<div class="resume-block mt-2 text-[11px] leading-4 flex flex-wrap justify-center gap-y-0.5">' + parts + '</div>';
  }

  function renderEntry(block) {
    var subtitle = block.subtitle
      ? '<div class="text-[12px] leading-[18px] break-words" style="color:' + MUTED + ';">' + S.escapeHtml(block.subtitle) + '</div>'
      : '';
    var date = block.date
      ? '<div class="text-[10.5px] leading-4 text-right break-words max-w-[150px]" style="color:#9A8B7A;">' + S.escapeHtml(block.date) + '</div>'
      : '';
    return '<div class="resume-block mb-2.5">' +
      '<div class="flex justify-between items-start gap-3">' +
        '<div class="text-[13.5px] leading-[19px] font-bold min-w-0 flex-1 break-words" style="font-family:' + SERIF + ';color:' + INK + ';">' + S.escapeHtml(block.title) + '</div>' +
        date +
      '</div>' +
      subtitle +
    '</div>';
  }

  function renderParagraph(block) {
    var textClass = block.muted
      ? 'text-[12px] leading-6'
      : 'text-[12px] leading-6';
    var prefix = block.type === 'bullet'
      ? '<span class="flex-shrink-0" style="color:' + RUST + ';">—</span>'
      : '';
    return '<div class="resume-block mb-1.5 ' + textClass + '" style="color:' + (block.muted ? MUTED : '#4B3F33') + ';">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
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
      ? '<a href="' + S.escapeHtml(href) + '" target="_blank" rel="noopener noreferrer" class="underline break-all" style="color:' + RUST + ';">' +
          S.escapeHtml(block.text) +
        '</a>'
      : S.escapeHtml(block.text);
    return '<div class="resume-block mb-1.5 text-[11px] leading-4">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
      '<div class="min-w-0 break-all" style="color:' + MUTED + ';">' + content + '</div>' +
    '</div>';
  }

  function renderChips(block) {
    return '<div class="resume-block mb-2">' +
      S.continuedLabel(block, 'text-[#B8A98F]') +
      '<div class="flex flex-wrap gap-x-3 gap-y-1.5">' +
        block.items.map(function(item) {
          return '<span class="inline-block max-w-full text-[11px] leading-4" style="font-family:' + SERIF + ';color:#4B3F33;overflow-wrap:anywhere;word-break:break-word;">' +
            '<span style="color:' + RUST + ';">◆</span> ' + S.escapeHtml(item) +
          '</span>';
        }).join('') +
      '</div>' +
    '</div>';
  }

  function renderLine(block) {
    return '<div class="resume-block mb-1 text-[12px] leading-6" style="color:#4B3F33;">' +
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
    return (blocks || []).map(renderBlock).join('');
  }

  function renderPage(model) {
    if (model.number === 1) {
      return '<div class="resume-page shadow-lg" data-page-num="1" ' +
        'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
        '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
          '<div style="height:225px;flex-shrink:0;overflow:hidden;padding:24px 44px 16px;box-sizing:border-box;border-bottom:4px double #D8CCB8;">' +
            '<div class="resume-slot-content" data-slot="sidebar" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.sidebarBlocks) +
            '</div>' +
          '</div>' +
          '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:12px 44px 26px;box-sizing:border-box;">' +
            '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
              renderBlocks(model.mainBlocks) +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';
    }

    return '<div class="resume-page shadow-lg" data-page-num="' + model.number + '" ' +
      'style="width:800px;height:1123px;overflow:hidden;font-family:' + SERIF + ';background:' + PAPER + ';">' +
      '<div style="display:flex;flex-direction:column;height:100%;min-width:0;">' +
        '<header style="display:flex;align-items:baseline;flex-shrink:0;padding:10px 44px;border-bottom:1px solid #E7DFD2;">' +
          '<span class="text-[12px] font-bold break-words" style="color:' + INK + ';">' + S.escapeHtml(model.fullname || '') + '</span>' +
          '<span class="text-[10.5px] ml-2 flex-shrink-0" style="color:#9A8B7A;">· 简历续页</span>' +
        '</header>' +
        '<div class="resume-main" style="flex:1;min-height:0;overflow:hidden;padding:12px 44px 16px;box-sizing:border-box;">' +
          '<div class="resume-slot-content" data-slot="main" style="height:100%;min-width:0;overflow:visible;">' +
            renderBlocks(model.mainBlocks) +
          '</div>' +
        '</div>' +
        '<footer style="flex-shrink:0;padding:8px 44px;text-align:center;">' +
          '<span class="text-[10.5px]" style="color:#9A8B7A;">— 第 ' + model.number + ' 页 —</span>' +
        '</footer>' +
      '</div>' +
    '</div>';
  }

  window.ResumeTemplates = window.ResumeTemplates || {};
  window.ResumeTemplates['6'] = {
    id: '6',
    name: '杂志衬线',
    description: '米白纸感与衬线字体，罗马编号章节，文艺优雅',
    colors: { main: '#9A3412', accent: '#7C5C3E', light: '#F5EFE4', dark: '#2B2118' },
    recommend: '学术、编辑、文化',
    layout: {
      main: ['education', 'skills', 'experience', 'projects', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro'],
      sidebar: []
    },
    renderPage: renderPage
  };
})();
