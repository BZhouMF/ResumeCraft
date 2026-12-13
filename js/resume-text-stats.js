// ResumeCraft 字数统计与超长提示（E9）
// 只做纯数据计算：统计简历正文，给出分板块字数与描述类字段的建议上限。
// 字数口径：去除空白后的字符数（中文按字、英文按字符），不统计日期、联系方式、
// 图片地址、链接地址与编号等非正文内容。
(function(global) {
  'use strict';

  var SKIP_KEYS = {
    start: true, end: true, date: true, validFrom: true, validUntil: true,
    avatar: true, src: true, url: true,
    phone: true, email: true, website: true, address: true,
    politicalStatus: true, kind: true, gpa: true, rank: true,
    number: true, doi: true, degreeType: true,
    referees: true
  };

  var SECTIONS = [
    { key: 'basic', fields: ['fullname', 'jobIntention'] },
    { key: 'educationExperience', fields: ['education', 'experience'] },
    { key: 'projectsCampus', fields: ['projects', 'campus'] },
    { key: 'researchAcademic', fields: ['research', 'papers', 'patents', 'copyrights', 'qualifications'] },
    { key: 'skillsSummary', fields: ['skills', 'languages', 'transitionSkills', 'trainings', 'careerGap', 'honors', 'certificates', 'selfIntro', 'customSections'] }
  ];

  // 描述类字段的建议长度；超出只提示，不阻断输入与保存。
  var LONG_TEXT_FIELDS = [
    { kind: 'experience', field: 'description', selector: '.experience-description', limit: 300, labelKey: 'stats.field.experience' },
    { kind: 'projects', field: 'description', selector: '.project-description', limit: 240, labelKey: 'stats.field.project' },
    { kind: 'campus', field: 'description', selector: '.campus-description', limit: 200, labelKey: 'stats.field.campus' },
    { kind: 'research', field: 'description', selector: '.research-description', limit: 240, labelKey: 'stats.field.research' },
    { kind: 'education', field: 'courses', selector: '.education-courses', limit: 100, labelKey: 'stats.field.courses' },
    { kind: 'education', field: 'courseGrades', selector: '.education-course-grades', limit: 150, labelKey: 'stats.field.courseGrades' },
    { kind: 'self', field: 'selfIntro', selector: '#self-intro', limit: 220, labelKey: 'stats.field.selfIntro' }
  ];

  function count(value) {
    if (value == null) return 0;
    return Array.from(String(value).replace(/\s+/g, '')).length;
  }

  function isHidden(record) {
    if (!record || typeof record !== 'object') return false;
    var value = record.hidden;
    return value === true || value === 'true' || value === 1 || value === '1';
  }

  function countNode(value, key) {
    if (value == null) return 0;
    if (SKIP_KEYS[key]) return 0;
    if (typeof value === 'string') return count(value);
    if (Array.isArray(value)) {
      return value.reduce(function(sum, item) {
        // D16：隐藏条目不计入正文字数。
        return isHidden(item) ? sum : sum + countNode(item, key);
      }, 0);
    }
    if (typeof value === 'object') {
      return Object.keys(value).reduce(function(sum, childKey) {
        return sum + countNode(value[childKey], childKey);
      }, 0);
    }
    return 0;
  }

  function countResume(data) {
    var root = data || {};
    var sections = SECTIONS.map(function(section) {
      var value = section.fields.reduce(function(sum, key) {
        return sum + countNode(root[key], key);
      }, 0);
      return { key: section.key, count: value };
    });
    var total = sections.reduce(function(sum, section) { return sum + section.count; }, 0);
    return { total: total, sections: sections };
  }

  function entryLabel(kind, record) {
    if (!record) return '';
    var parts = [];
    if (kind === 'experience') {
      parts = [record.company, record.position];
    } else if (kind === 'projects' || kind === 'campus' || kind === 'research') {
      parts = [record.name, record.role];
    } else if (kind === 'education') {
      parts = [record.school, record.major];
    }
    return parts.filter(Boolean).join(' · ');
  }

  function longTextWarnings(data) {
    var root = data || {};
    var warnings = [];
    LONG_TEXT_FIELDS.forEach(function(config) {
      if (config.kind === 'self') {
        var selfLength = count(root.selfIntro);
        if (selfLength > config.limit) {
          warnings.push(warningFor(config, selfLength, 0, ''));
        }
        return;
      }
      var list = Array.isArray(root[config.kind]) ? root[config.kind] : [];
      list.forEach(function(record, index) {
        if (isHidden(record)) return;
        var length = count(record && record[config.field]);
        if (length > config.limit) {
          warnings.push(warningFor(config, length, index, entryLabel(config.kind, record)));
        }
      });
    });
    return warnings.sort(function(a, b) { return b.over - a.over; });
  }

  function warningFor(config, length, index, entry) {
    return {
      kind: config.kind,
      field: config.field,
      selector: config.selector,
      limit: config.limit,
      labelKey: config.labelKey,
      index: index,
      length: length,
      over: length - config.limit,
      entry: entry
    };
  }

  global.ResumeTextStats = {
    count: count,
    countResume: countResume,
    longTextWarnings: longTextWarnings,
    sections: SECTIONS,
    longTextFields: LONG_TEXT_FIELDS
  };
})(window);
