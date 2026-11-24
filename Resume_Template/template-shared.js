// 模板公共工具：HTML 转义、安全链接、多行文本与续段标签。
// 所有模板只负责视觉渲染，分页与测量由 js/resume-layout.js 统一处理。
(function() {
  'use strict';

  // 简历语言由排版引擎在每次 renderResume 时通过 setLang 同步，
  // 模板里的固定文案（页码、续页标记、联系方式标题、单位等）统一从这里取值。
  var lang = 'zh';

  function setLang(next) {
    lang = next === 'en' ? 'en' : 'zh';
    return lang;
  }

  function getLang() {
    return lang;
  }

  function t(zh, en) {
    return lang === 'en' ? en : zh;
  }

  // 页码：中文“第 3 页”，英文“Page 3”
  function pageText(number) {
    return lang === 'en' ? 'Page ' + number : '第 ' + number + ' 页';
  }

  // 年龄后缀：中文“28 岁”，英文“28 yrs”
  function ageText(age) {
    return lang === 'en' ? String(age) + ' yrs' : String(age) + ' 岁';
  }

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

  function blockSection(block) {
    if (block.sectionId) return block.sectionId;
    if (block.groupId) return String(block.groupId).split(':')[0];
    return '';
  }

  function annotateBlock(block, html) {
    if (!block || !html) return html || '';
    var section = blockSection(block);
    var group = block.groupId || section;
    var attrs = ' data-resume-block="' + escapeHtml(block.id || '') +
      '" data-resume-section="' + escapeHtml(section) +
      '" data-resume-group="' + escapeHtml(group) +
      '" data-resume-type="' + escapeHtml(block.type || '') + '"';
    return String(html).replace(/^(\s*<div)/, '$1' + attrs);
  }

  /** 跨页续段的上下文提示，mutedClass 由各模板按配色传入 */
  function continuedLabel(block, mutedClass) {
    if (!block.continued || !block.contextLabel) return '';
    return '<div class="text-[10px] leading-4 ' + mutedClass + ' mb-0.5">' +
      escapeHtml(block.contextLabel) + t('（续）', ' (cont.)') + '</div>';
  }

  window.ResumeTemplateShared = {
    setLang: setLang,
    getLang: getLang,
    t: t,
    pageText: pageText,
    ageText: ageText,
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    multiline: multiline,
    continuedLabel: continuedLabel,
    annotateBlock: annotateBlock
  };
})();
