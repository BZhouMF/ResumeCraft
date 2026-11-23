// 模板公共工具：HTML 转义、安全链接、多行文本与续段标签。
// 所有模板只负责视觉渲染，分页与测量由 js/resume-layout.js 统一处理。
(function() {
  'use strict';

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
      escapeHtml(block.contextLabel) + '（续）</div>';
  }

  window.ResumeTemplateShared = {
    escapeHtml: escapeHtml,
    safeUrl: safeUrl,
    multiline: multiline,
    continuedLabel: continuedLabel,
    annotateBlock: annotateBlock
  };
})();
