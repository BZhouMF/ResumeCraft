// ResumeCraft 表单日期与重复条目校验
// 只做纯函数计算，不依赖 DOM；由 jianliscript.js 读取表单后调用。
(function() {
  'use strict';

  var PRESENT_WORDS = /^(至今|今|现在|目前|present|now|current|today)$/i;

  function text(value) {
    return value == null ? '' : String(value).trim();
  }

  function pad2(value) {
    return value < 10 ? '0' + value : String(value);
  }

  function isPresent(value) {
    return PRESENT_WORDS.test(text(value));
  }

  // 支持 2023、2023.09、2023-09、2023/09、2023年9月、2023.09.18；
  // 简历只关心年月，日会被忽略。无法识别的自由文本返回 null，不参与比较。
  function parseDate(value) {
    var raw = text(value);
    if (!raw) return null;
    if (isPresent(raw)) return { present: true, year: null, month: null, precision: 'present' };
    var match = /^(\d{4})\s*年?$/.exec(raw);
    if (!match) match = /^(\d{4})\s*[.\-/年]\s*(\d{1,2})\s*月?$/.exec(raw);
    if (!match) match = /^(\d{4})\s*[.\-/年]\s*(\d{1,2})\s*[.\-/月]\s*(\d{1,2})\s*日?$/.exec(raw);
    if (!match) return null;
    var year = parseInt(match[1], 10);
    if (year < 1900 || year > 2100) return null;
    var month = match[2] ? parseInt(match[2], 10) : null;
    if (month !== null && (month < 1 || month > 12)) return null;
    return {
      present: false,
      year: year,
      month: month,
      precision: month === null ? 'year' : 'month'
    };
  }

  function dateKey(value) {
    var parsed = parseDate(value);
    if (!parsed) return text(value).toLowerCase();
    if (parsed.present) return 'present';
    return String(parsed.year) + (parsed.month === null ? '' : '.' + pad2(parsed.month));
  }

  function compareDates(a, b) {
    if (!a || !b || a.present || b.present) return 0;
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== null && b.month !== null) return a.month - b.month;
    return 0;
  }

  function normalizeIdentity(value) {
    return text(value)
      .toLowerCase()
      .replace(/[\s\u3000\-—_·,，。.、/\\()（）[\]【】]/g, '');
  }

  function hasMonthPrecision(date) {
    return Boolean(date && !date.present && date.month !== null);
  }

  function dateForField(record, config, field) {
    if (config.permanentField && field === config.range[1] && record[config.permanentField]) {
      return { present: true, year: null, month: null, precision: 'present' };
    }
    return parseDate(record[field]);
  }

  function duplicateKey(record, config) {
    var identity = (config.identity || []).map(function(field) {
      return normalizeIdentity(record[field]);
    }).filter(Boolean).join('|');
    if (!identity) return '';
    var fields = config.range ? config.range.slice() : (config.date ? [config.date] : []);
    var values = fields.map(function(field) {
      if (config.permanentField && field === config.range[1] && record[config.permanentField]) {
        return 'present';
      }
      return dateKey(record[field]);
    });
    // 完全没有日期的条目不做重复判断，避免空白条目互相误伤
    if (!values.some(function(value) { return text(value); })) return '';
    return identity + '::' + values.join('|');
  }

  function validateRecords(records, config) {
    var warnings = [];
    var seen = {};
    var duplicatePairs = {};
    var rangeOrderIndexes = {};
    var list = Array.isArray(records) ? records : [];

    list.forEach(function(record, index) {
      if (config.range) {
        var start = dateForField(record, config, config.range[0]);
        var end = dateForField(record, config, config.range[1]);
        if (start && end && !start.present && !end.present && compareDates(start, end) > 0) {
          warnings.push({ type: 'rangeOrder', index: index, field: config.range[1] });
          rangeOrderIndexes[index] = true;
        }
      }

      var key = duplicateKey(record, config);
      if (!key) return;
      if (Object.prototype.hasOwnProperty.call(seen, key)) {
        var otherIndex = seen[key];
        warnings.push({
          type: 'duplicate',
          index: index,
          field: config.duplicateField || (config.identity && config.identity[0]) || '',
          otherIndex: otherIndex
        });
        duplicatePairs[index + ':' + otherIndex] = true;
        duplicatePairs[otherIndex + ':' + index] = true;
      } else {
        seen[key] = index;
      }
    });

    if (!config.range || list.length < 2 || !config.overlap) return warnings;

    for (var i = 1; i < list.length; i += 1) {
      if (rangeOrderIndexes[i]) continue;
      var currentStart = dateForField(list[i], config, config.range[0]);
      var currentEnd = dateForField(list[i], config, config.range[1]);
      if (!hasMonthPrecision(currentStart) || !hasMonthPrecision(currentEnd)) continue;
      for (var j = 0; j < i; j += 1) {
        if (rangeOrderIndexes[j] || duplicatePairs[i + ':' + j]) continue;
        var otherStart = dateForField(list[j], config, config.range[0]);
        var otherEnd = dateForField(list[j], config, config.range[1]);
        if (!hasMonthPrecision(otherStart) || !hasMonthPrecision(otherEnd)) continue;
        // 端点相接（6 月结束、6 月开始）通常视为接续，不算重叠
        if (compareDates(currentStart, otherEnd) < 0 && compareDates(otherStart, currentEnd) < 0) {
          warnings.push({
            type: 'overlap',
            index: i,
            field: config.range[0],
            otherIndex: j
          });
        }
      }
    }

    return warnings;
  }

  window.ResumeValidation = {
    parseDate: parseDate,
    isPresent: isPresent,
    dateKey: dateKey,
    compareDates: compareDates,
    validateRecords: validateRecords
  };
})();
