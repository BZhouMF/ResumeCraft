// ResumeCraft 量化成果提示（E5）
// 纯前端、无网络：检查经历/项目/校园/科研描述里是否出现数字、比例、规模或时长。
// 只返回提示结果，不修改简历正文，也不阻塞保存与导出。
(function(global) {
  'use strict';

  var FIELDS = [
    { kind: 'experience', field: 'description', selector: '.experience-description', labelKey: 'stats.field.experience' },
    { kind: 'projects', field: 'description', selector: '.project-description', labelKey: 'stats.field.project' },
    { kind: 'campus', field: 'description', selector: '.campus-description', labelKey: 'stats.field.campus' },
    { kind: 'research', field: 'description', selector: '.research-description', labelKey: 'stats.field.research' }
  ];

  // 太短的描述通常还在输入中，先不提示，避免每敲几个字就出现一条黄条。
  var MIN_LENGTH = 10;

  var NUMBER = '\\d+(?:\\.\\d+)?\\+?';
  var CN_NUMBER = '[一二三四五六七八九十百千万亿两数]+';
  var UNITS = [
    '人次', '人', '名', '位', '个', '项', '条', '次', '单', '笔', '台', '套', '家', '款', '页',
    '篇', '类', '种', '小时', '分钟', '毫秒', '秒', '天', '周', '个月', '年', '元', '块',
    '美元', '万', '亿', '千', '百', '倍', '成', 'GB', 'MB', 'TB', 'KB', 'QPS', 'TPS',
    'PV', 'UV', 'DAU', 'MAU', 'ms', 's'
  ].join('|');

  function compact(value) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
  }

  function findMetrics(value) {
    var text = compact(value);
    if (!text) return [];
    var found = [];
    var seen = {};
    function add(token) {
      var key = token.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      found.push(token);
    }

    var numeric = new RegExp('(' + NUMBER + ')\\s*多?\\s*(' + UNITS + ')', 'gi');
    var match;
    while ((match = numeric.exec(text)) !== null) {
      var number = parseFloat(match[1]);
      var unit = match[2];
      // 「2024 年」「2025 年」是时间，不是成果；3 年、10 年仍然算时长。
      if (unit === '年' && number >= 1900 && number <= 2099 && number % 1 === 0) continue;
      add(match[0]);
    }

    var percent = /(\d+(?:\.\d+)?\+?\s*(?:%|％|个百分点|percent))/gi;
    while ((match = percent.exec(text)) !== null) add(match[0]);

    var chinese = new RegExp('(' + CN_NUMBER + ')\\s*多?\\s*(' + UNITS + ')', 'g');
    while ((match = chinese.exec(text)) !== null) {
      // 「第一」「第二」没有单位，不会命中；这里只收带单位的数量。
      add(match[0]);
    }

    var ratios = /(\d+\s*[:：/]\s*\d+)/g;
    while ((match = ratios.exec(text)) !== null) {
      var parts = match[1].split(/[:：/]/);
      var left = Number(parts[0]);
      var right = Number(parts[1]);
      if (left >= 1900 && left <= 2099 && right >= 1 && right <= 12) continue;
      add(match[0]);
    }

    var english = /\b(?:\d+(?:\.\d+)?\s*(?:percent|users?|people|projects?|hours?|days?|weeks?|months?|years?|ms|seconds?|minutes?|k|m|bn))\b/gi;
    while ((match = english.exec(text)) !== null) add(match[0]);
    var words = /\b(?:double|triple|twice|half)\b/gi;
    while ((match = words.exec(text)) !== null) add(match[0]);

    return found;
  }

  function hasQuantified(value) {
    return findMetrics(value).length > 0;
  }

  function entryLabel(kind, record) {
    if (!record) return '';
    var parts;
    if (kind === 'experience') parts = [record.company, record.position];
    else parts = [record.name, record.role];
    return parts.filter(Boolean).join(' · ');
  }

  function analyze(data) {
    var root = data || {};
    var entries = [];
    FIELDS.forEach(function(config) {
      var list = Array.isArray(root[config.kind]) ? root[config.kind] : [];
      list.forEach(function(record, index) {
        // D16：隐藏条目不提示量化，也不计入统计。
        if (record && typeof record === 'object' && (record.hidden === true || record.hidden === 'true' || record.hidden === 1 || record.hidden === '1')) return;
        var text = String(record && record[config.field] || '').trim();
        if (text.length < MIN_LENGTH) return;
        var metrics = findMetrics(text);
        entries.push({
          kind: config.kind,
          field: config.field,
          selector: config.selector,
          labelKey: config.labelKey,
          index: index,
          entry: entryLabel(config.kind, record),
          length: text.length,
          quantified: metrics.length > 0,
          metricCount: metrics.length
        });
      });
    });
    var quantified = entries.filter(function(item) { return item.quantified; }).length;
    return {
      entries: entries,
      total: entries.length,
      quantified: quantified,
      missing: entries.length - quantified,
      score: entries.length ? Math.round((quantified / entries.length) * 100) : null
    };
  }

  global.ResumeQuantify = {
    analyze: analyze,
    findMetrics: findMetrics,
    hasQuantified: hasQuantified,
    fields: FIELDS
  };
})(window);
