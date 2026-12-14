(function() {
  'use strict';

  var PAGE_WIDTH = 800;
  var PAGE_HEIGHT = 1123;
  // 拟合容差取 0：scrollHeight/clientHeight 为取整值，若允许 1–2px 容差，
  // 实际溢出可达 3px，末行文字会越出槽位边界（逐元素检查容差为 2px）。
  var FIT_TOLERANCE = 0;

  var SECTION_TITLES = {
    education: '教育背景',
    skills: '专业技能',
    languages: '语言能力',
    transition: '转行补充',
    experience: '实习工作经历',
    projects: '项目经历',
    research: '科研基金与会议',
    campus: '校园经历',
    papers: '论文',
    patents: '专利',
    copyrights: '著作权',
    honors: '荣誉证书',
    certificates: '证书与资质',
    selfIntro: '自我评价',
    referees: '推荐人'
  };

  // 简历语言（zh/en）由调用方通过 options.lang 传入，只影响模板骨架文案与日期排版，
  // 不翻译用户填写的姓名、公司、描述等正文内容。
  var SECTION_TITLES_EN = {
    education: 'Education',
    skills: 'Skills',
    languages: 'Languages',
    transition: 'Career Transition',
    experience: 'Experience',
    projects: 'Projects',
    research: 'Research Funding & Conferences',
    campus: 'Campus Experience',
    papers: 'Publications',
    patents: 'Patents',
    copyrights: 'Copyrights',
    honors: 'Honors',
    certificates: 'Certificates & Licenses',
    selfIntro: 'Summary',
    referees: 'References'
  };

  var RESUME_TEXT = {
    zh: {
      coursesPrefix: '主修课程：',
      courseGradesPrefix: '课程成绩：',
      rankPrefix: '排名',
      degreeTypeOpen: '（',
      degreeTypeClose: '）',
      degreeTypes: { regular: '统招', selfStudy: '自考', partTime: '在职' },
      secondDegreePrefix: '双学位：',
      minorPrefix: '辅修：',
      managementPrefix: '管理幅度：',
      teamLabel: '团队',
      reportsLabel: '汇报',
      budgetLabel: '预算',
      revenueLabel: '营收',
      educationFallback: '教育经历',
      projectFallback: '项目经历',
      researchGrantPrefix: '科研基金｜',
      researchConferencePrefix: '学术会议｜',
      researchGrantFallback: '科研基金',
      researchConferenceFallback: '学术会议',
      campusFallback: '校园经历',
      paperFallback: '论文',
      paperCitationPrefix: '引用：',
      correspondingAuthor: '通讯作者',
      patentFallback: '专利',
      copyrightFallback: '著作权',
      qualificationFallback: '执业资质',
      languageFallback: '语言能力',
      transferableSkills: '可迁移技能',
      trainingFallback: '培训经历',
      careerGapPrefix: '职业空窗说明：',
      qualificationNumberPrefix: '证书编号：',
      qualificationIssuerPrefix: '发证机构：',
      qualificationScopePrefix: '执业范围：',
      qualificationPermanent: '长期有效',
      supplement: '补充信息',
      phone: '电话',
      email: '邮箱',
      website: '网站',
      academicHomepage: '学术主页',
      address: '地址',
      jobPreference: '求职期望',
      nativePlace: '籍贯',
      birthDate: '出生年月',
      ethnicity: '民族',
      skillLevels: { expert: '精通', proficient: '熟练', familiar: '掌握', basic: '了解' },
      refereeFallback: '推荐人',
      customSectionFallback: '自定义栏目',
      notePrefix: '备注：',
      rangeSeparator: ' - '
    },
    en: {
      coursesPrefix: 'Courses: ',
      courseGradesPrefix: 'Course grades: ',
      rankPrefix: 'Rank',
      degreeTypeOpen: ' (',
      degreeTypeClose: ')',
      degreeTypes: { regular: 'Full-time', selfStudy: 'Self-taught', partTime: 'Part-time' },
      secondDegreePrefix: 'Double degree: ',
      minorPrefix: 'Minor: ',
      managementPrefix: 'Scope: ',
      teamLabel: 'Team',
      reportsLabel: 'Reports to',
      budgetLabel: 'Budget',
      revenueLabel: 'Revenue',
      educationFallback: 'Education',
      projectFallback: 'Project',
      researchGrantPrefix: 'Grant | ',
      researchConferencePrefix: 'Conference | ',
      researchGrantFallback: 'Research grant',
      researchConferenceFallback: 'Academic conference',
      campusFallback: 'Campus Experience',
      paperFallback: 'Publication',
      paperCitationPrefix: 'Citation: ',
      correspondingAuthor: 'Corresponding author',
      patentFallback: 'Patent',
      copyrightFallback: 'Copyright',
      qualificationFallback: 'Professional License',
      languageFallback: 'Language',
      transferableSkills: 'Transferable skills',
      trainingFallback: 'Training',
      careerGapPrefix: 'Career break: ',
      qualificationNumberPrefix: 'License no.: ',
      qualificationIssuerPrefix: 'Issued by: ',
      qualificationScopePrefix: 'Scope: ',
      qualificationPermanent: 'No expiry',
      supplement: 'Additional Information',
      phone: 'Phone',
      email: 'Email',
      website: 'Website',
      academicHomepage: 'Academic homepage',
      address: 'Address',
      jobPreference: 'Job preference',
      nativePlace: 'Native place',
      birthDate: 'Date of birth',
      ethnicity: 'Ethnicity',
      skillLevels: { expert: 'Expert', proficient: 'Proficient', familiar: 'Familiar', basic: 'Basic' },
      refereeFallback: 'Reference',
      customSectionFallback: 'Custom Section',
      notePrefix: 'Note: ',
      rangeSeparator: ' – '
    }
  };

  var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var PRESENT_WORDS = /^(至今|今|现在|present|now|current|today)$/i;
  var activeLang = 'zh';
  // 由 buildBlockPlan 按模板能力设置；空串表示沿用模板既有写法
  var activeDateStyle = '';

  function langText(lang) {
    return RESUME_TEXT[lang === 'en' ? 'en' : 'zh'];
  }

  function sectionTitles(lang) {
    return lang === 'en' ? SECTION_TITLES_EN : SECTION_TITLES;
  }

  function setLang(lang) {
    activeLang = lang === 'en' ? 'en' : 'zh';
    // 模板渲染时读取同一个语言状态（续段标签、页脚页码、联系方式标题等）
    if (window.ResumeTemplateShared && window.ResumeTemplateShared.setLang) {
      window.ResumeTemplateShared.setLang(activeLang);
    }
    return activeLang;
  }

  // 英文模式把常见的日期写法统一成 “Sep 2023” / “Jun 2021”；无法识别的写法原样保留。
  // 中文模式默认不改动用户输入；只有模板声明并选择了 dateStyle 时才统一格式。
  function formatDateBase(value, lang) {
    var raw = text(value);
    if (!raw || lang !== 'en') return raw;
    if (PRESENT_WORDS.test(raw)) return 'Present';
    var match = /^(\d{4})\s*[.\-/年]\s*(\d{1,2})(?:\s*[.\-/月]\s*(\d{1,2})\s*日?)?$/.exec(raw);
    if (!match) return raw;
    var month = parseInt(match[2], 10);
    if (!(month >= 1 && month <= 12)) return raw;
    return MONTH_NAMES[month - 1] + ' ' + match[1];
  }

  // dateStyle: dot → 2024.09；month → 2024年9月（英文 Sep 2024）；无法识别时保留原文
  function formatDateStyled(value, style, lang) {
    var raw = text(value);
    if (!raw) return '';
    if (PRESENT_WORDS.test(raw)) return lang === 'en' ? 'Present' : raw;
    var match = /^(\d{4})\s*[.\-/年]\s*(\d{1,2})(?:\s*[.\-/月]\s*(\d{1,2})\s*日?)?$/.exec(raw);
    if (!match) return raw;
    var year = match[1];
    var month = parseInt(match[2], 10);
    if (!(month >= 1 && month <= 12)) return raw;
    if (style === 'month') {
      return lang === 'en' ? MONTH_NAMES[month - 1] + ' ' + year : year + '年' + month + '月';
    }
    return year + '.' + (month < 10 ? '0' + month : String(month));
  }

  function formatDate(value, lang) {
    return activeDateStyle ? formatDateStyled(value, activeDateStyle, lang) : formatDateBase(value, lang);
  }

  var DEFAULT_LAYOUT = {
    main: ['education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'referees'],
    sidebar: ['honors', 'certificates', 'selfIntro']
  };

  function text(value) {
    return value == null ? '' : String(value).trim();
  }

  function hasText(value) {
    return text(value) !== '';
  }

  // D16：条目级“不投递”开关。旧稿没有 hidden 时按可见处理；
  // 只接受明确的布尔/字符串真值，避免把 'false' 当成隐藏。
  function isHidden(source) {
    if (!source || typeof source !== 'object') return false;
    var value = source.hidden;
    return value === true || value === 'true' || value === 1 || value === '1';
  }

  function visibleRecords(list) {
    return (Array.isArray(list) ? list : []).filter(function(record) {
      return !isHidden(record);
    });
  }

  function normalizeList(input, fields, options) {
    if (!Array.isArray(input)) return [];
    var withLinks = Boolean(options && options.links);
    return input
      .map(function(record) {
        var normalized = {};
        fields.forEach(function(field) {
          normalized[field] = text(record && record[field]);
        });
        if (withLinks) normalized.links = normalizeEntryLinks(record && record.links);
        normalized.hidden = isHidden(record);
        return normalized;
      })
      .filter(function(record) {
        return fields.some(function(field) { return hasText(record[field]); }) ||
          (withLinks && record.links.length);
      });
  }

  // D15：条目内多链接。兼容旧稿的字符串数组和 { label, url/href }，
  // 只保留有 URL 的行；协议安全由渲染层 safeUrl 统一兜底。
  function normalizeEntryLinks(input) {
    if (!Array.isArray(input)) return [];
    return input.map(function(link) {
      if (typeof link === 'string') return { label: '', url: text(link) };
      return {
        label: text(link && link.label),
        url: text(link && (link.url || link.href))
      };
    }).filter(function(link) { return link.url; });
  }

  function normalizeStringList(input) {
    if (!Array.isArray(input)) return [];
    return input.map(text).filter(Boolean);
  }

  function normalizePapers(input) {
    if (!Array.isArray(input)) return [];
    return input
      .map(function(record) {
        var source = record || {};
        var normalized = {
          title: text(source.title),
          journal: text(source.journal),
          date: text(source.date),
          authorOrder: text(source.authorOrder),
          indexType: text(source.indexType),
          doi: text(source.doi),
          citation: text(source.citation),
          partition: text(source.partition),
          impactFactor: text(source.impactFactor),
          corresponding: source.corresponding === true || source.corresponding === 'true' || source.corresponding === 1 || source.corresponding === '1',
          hidden: isHidden(source)
        };
        return normalized;
      })
      .filter(function(record) {
        return ['title', 'journal', 'date', 'authorOrder', 'indexType', 'doi', 'citation', 'partition', 'impactFactor'].some(function(field) {
          return hasText(record[field]);
        });
      });
  }

  // D2：技能详情与旧 skills 字符串并存。旧稿没有 skillDetails 时继续走原来的 chip 列表；
  // 一旦有详情，就以详情顺序为准，并补齐只填了技能名的条目，避免丢技能。
  function normalizeSkillLevel(value) {
    var key = text(value).toLowerCase();
    var aliases = {
      expert: 'expert', '精通': 'expert',
      proficient: 'proficient', '熟练': 'proficient',
      familiar: 'familiar', '掌握': 'familiar',
      basic: 'basic', '了解': 'basic'
    };
    return aliases[key] || '';
  }

  function splitSkillNames(value) {
    return text(value).split(/[,，、;；\n]+/).map(text).filter(Boolean);
  }

  function normalizeSkillDetails(input, skillsValue) {
    if (!Array.isArray(input) || !input.length) return [];
    var rows = normalizeList(input, ['name', 'category', 'level']);
    var names = splitSkillNames(skillsValue);
    var details = [];
    var count = Math.max(rows.length, names.length);
    for (var i = 0; i < count; i += 1) {
      var row = rows[i] || {};
      var name = text(row.name) || names[i] || '';
      if (!name) continue;
      details.push({
        name: name,
        category: text(row.category),
        level: normalizeSkillLevel(row.level)
      });
    }
    return details;
  }

  function skillChipLabels(data) {
    var T = langText(activeLang);
    var details = data.skillDetails || [];
    var labels = [];
    details.forEach(function(record) {
      var name = text(record && record.name);
      if (!name) return;
      var level = T.skillLevels[normalizeSkillLevel(record.level)] || '';
      labels.push([text(record.category), name, level].filter(Boolean).join(' · '));
    });
    if (!labels.length) labels = splitSkillNames(data.skills);
    return labels;
  }

  // D11：证书详情与旧 certificates 字符串并存。详情按证书名优先配对，
  // 名字对不上时按原顺序兜底，最后补齐只写在字符串里的证书，避免丢条目。
  function normalizeCertificateDetails(input, certificatesValue) {
    if (!Array.isArray(input) || !input.length) return [];
    var rows = normalizeList(input, ['name', 'issuer', 'number', 'year']);
    var remaining = splitLines(certificatesValue);
    var details = [];
    rows.forEach(function(row) {
      var name = text(row.name);
      var nameIndex = name ? remaining.indexOf(name) : -1;
      if (nameIndex !== -1) name = remaining.splice(nameIndex, 1)[0];
      else if (!name && remaining.length) name = remaining.shift();
      if (!name) return;
      details.push({
        name: name,
        issuer: text(row.issuer),
        number: text(row.number),
        year: text(row.year)
      });
    });
    remaining.forEach(function(name) {
      details.push({ name: name, issuer: '', number: '', year: '' });
    });
    return details;
  }

  function certificateChipLabels(data) {
    var details = data.certificateDetails || [];
    var labels = details.map(function(record) {
      return [text(record && record.name), text(record && record.issuer), text(record && record.year)]
        .filter(Boolean)
        .join(' · ');
    }).filter(Boolean);
    if (!labels.length) labels = splitLines(data.certificates);
    return labels;
  }

  // D6 科研基金 / 学术会议：两类共用一个数组，kind 只允许 grant / conference；
  // 空记录不进入排版，旧稿没有 research 时按空数组处理。
  function normalizeResearch(input) {
    if (!Array.isArray(input)) return [];
    return input
      .map(function(record) {
        var source = record && typeof record === 'object' ? record : {};
        return {
          kind: text(source.kind) === 'conference' ? 'conference' : 'grant',
          name: text(source.name),
          role: text(source.role),
          organization: text(source.organization),
          start: text(source.start),
          end: text(source.end),
          description: text(source.description),
          links: normalizeEntryLinks(source.links),
          hidden: isHidden(source)
        };
      })
      .filter(function(record) {
        return ['name', 'role', 'organization', 'start', 'end', 'description']
          .some(function(field) { return hasText(record[field]); }) || record.links.length;
      });
  }

  // D5 执业资质：每条记录包含证号、有效期、执业范围与职称；
  // 旧稿没有该数组时按空处理，未知字段不进入排版。
  function normalizeQualifications(input) {
    if (!Array.isArray(input)) return [];
    return input
      .map(function(record) {
        var source = record && typeof record === 'object' ? record : {};
        return {
          name: text(source.name),
          title: text(source.title),
          number: text(source.number),
          issuer: text(source.issuer),
          validFrom: text(source.validFrom),
          validUntil: text(source.validUntil),
          permanent: source.permanent === true || source.permanent === 'true',
          scope: text(source.scope),
          hidden: isHidden(source)
        };
      })
      .filter(function(record) {
        return ['name', 'title', 'number', 'issuer', 'validFrom', 'validUntil', 'scope']
          .some(function(field) { return hasText(record[field]); });
      });
  }

  function normalizeProjects(input) {
    if (!Array.isArray(input)) return [];
    return input
      .map(function(record) {
        var normalized = {};
        ['name', 'start', 'end', 'role', 'description'].forEach(function(field) {
          normalized[field] = text(record && record[field]);
        });
        normalized.images = Array.isArray(record && record.images)
          ? record.images.map(function(image) {
              if (typeof image === 'string') return { src: text(image), caption: '' };
              return {
                src: text(image && (image.src || image.url)),
                caption: text(image && image.caption)
              };
            }).filter(function(image) { return image.src; })
          : [];
        normalized.links = normalizeEntryLinks(record && record.links);
        normalized.hidden = isHidden(record);
        return normalized;
      })
      .filter(function(record) {
        return ['name', 'start', 'end', 'role', 'description'].some(function(field) {
          return hasText(record[field]);
        }) || record.images.length || record.links.length;
      });
  }

  function normalizeDisplay(input) {
    var source = input && typeof input === 'object' ? input : {};
    var sections = source.sections && typeof source.sections === 'object' ? source.sections : {};
    return {
      avatar: source.avatar === false ? false : true,
      age: source.age === false ? false : true,
      politicalStatus: source.politicalStatus === false ? false : true,
      civilService: source.civilService === false ? false : true,
      sections: {
        qualifications: sections.qualifications === false ? false : true,
        academic: sections.academic === false ? false : true,
        research: sections.research === false ? false : true,
        transition: sections.transition === false ? false : true,
        campus: sections.campus === false ? false : true,
        honors: sections.honors === false ? false : true,
        selfIntro: sections.selfIntro === false ? false : true,
        referees: sections.referees === false ? false : true
      }
    };
  }

  // 投递显示：整块隐藏只影响输出，不删除表单数据。
  // 论文 / 专利 / 著作权合成一个「学术成果」开关，避免面板过长。
  function sectionVisible(sectionId, display) {
    var sections = (display && display.sections) || {};
    if (sectionId === 'papers' || sectionId === 'patents' || sectionId === 'copyrights') {
      return sections.academic !== false;
    }
    if (sectionId === 'research') return sections.research !== false;
    if (sectionId === 'transition') return sections.transition !== false;
    if (sectionId === 'campus') return sections.campus !== false;
    if (sectionId === 'honors') return sections.honors !== false;
    if (sectionId === 'selfIntro') return sections.selfIntro !== false;
    if (sectionId === 'referees') return sections.referees !== false;
    return true;
  }

  // 分层字体：角色与预设都用稳定 ID 保存，CSS 字体栈由排版层统一控制。
  // 模板默认仍走自己的 FONT/SERIF；只有用户显式选择的角色才写入变量。
  var FONT_ROLE_IDS = ['name', 'heading', 'entry', 'subtitle', 'body'];
  var FONT_PRESET_CSS = {
    sans: "system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI','PingFang SC','Microsoft YaHei',Arial,sans-serif",
    serif: "Georgia,'Times New Roman','Songti SC','STSong','SimSun',serif",
    hei: "'Microsoft YaHei','PingFang SC','Segoe UI',Arial,sans-serif",
    song: "'Songti SC','STSong','SimSun','Times New Roman',serif",
    kai: "KaiTi,'Kaiti SC','STKaiti','Kaiti TC',serif",
    fangsong: "FangSong,'STFangsong','Fangsong SC',serif",
    mono: "Consolas,Menlo,'Courier New',monospace"
  };

  function normalizeFonts(input) {
    var source = input && typeof input === 'object' ? input : {};
    var result = {};
    FONT_ROLE_IDS.forEach(function(role) {
      var preset = text(source[role]);
      result[role] = Object.prototype.hasOwnProperty.call(FONT_PRESET_CSS, preset) ? preset : '';
    });
    return result;
  }

  // C10 样式自定义：只接受 #RRGGBB 强调色与 0.5–1.5 的字号缩放；
  // 非法值一律回落到「模板默认」，保证旧稿、坏数据与手工改过的 JSON 都能安全排版。
  function normalizeStyle(input) {
    var source = input && typeof input === 'object' ? input : {};
    var accent = text(source.accent).toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(accent)) accent = null;
    var scale = Number(source.fontScale);
    if (!isFinite(scale) || scale < 0.5 || scale > 1.5) scale = 1;
    scale = Math.round(scale * 100) / 100;
    return { accent: accent, fontScale: scale, fonts: normalizeFonts(source.fonts) };
  }

  // E1 页面目标：auto 自动分页；warn 目标一页只提示；fit 目标一页并使用
  // 单独记录的 fitScale 排版（不覆盖用户手动设置的字号）。旧稿缺字段时按 auto。
  function normalizePagePlan(input) {
    var source = input && typeof input === 'object' ? input : {};
    var mode = text(source.mode);
    if (mode !== 'auto' && mode !== 'warn' && mode !== 'fit') mode = 'auto';
    var fitScale = Number(source.fitScale);
    if (!isFinite(fitScale) || fitScale < 0.5 || fitScale > 1.5) fitScale = null;
    else fitScale = Math.round(fitScale * 100) / 100;
    if (mode !== 'fit') fitScale = null;
    if (mode === 'fit' && fitScale === null) mode = 'warn';
    return { mode: mode, fitScale: fitScale };
  }

  // 色带型标题（3/9 号模板）需要按底色亮度决定文字用白还是深色，否则浅色强调色会吃掉白字
  function accentInk(hex) {
    function channel(value) {
      var c = parseInt(value, 16) / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    }
    var luminance = 0.2126 * channel(hex.slice(1, 3)) +
      0.7152 * channel(hex.slice(3, 5)) + 0.0722 * channel(hex.slice(5, 7));
    return luminance > 0.18 ? '#1F2937' : '#FFFFFF';
  }

  // 把样式落到页根节点：强调色靠 CSS 变量 + .rs-accent 生效（不改版式）；
  // 字号靠 zoom + 反向补偿宽高，页面物理尺寸仍是 800×1123，但内部按比例重新排版。
  function applyPageStyle(element, style) {
    if (!element) return element;
    // 分页测量里的页节点尚未挂到 document 上，getComputedStyle 读不到 Tailwind
    // 的 margin-top；临时挂到离屏探针里量一次，量完再摘下来。
    var probe = null;
    if (!element.isConnected) {
      probe = document.createElement('div');
      probe.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PAGE_WIDTH +
        'px;visibility:hidden;pointer-events:none;z-index:-1;';
      probe.appendChild(element);
      document.body.appendChild(probe);
    }
    try {
      // 块级槽位首块的 margin-top 会穿透槽位、把 height:100% 的槽位整体推入页脚，
      // 造成末行被页脚裁切。把首块的上外边距改写成槽位的 padding-top：视觉位置不变，
      // 但槽位盒不再被推入页脚，分页也能通过 scrollHeight 发现真实溢出。这里不用
      // display:flow-root / overflow:hidden：html2canvas 对二者的布局还原与浏览器
      // 不一致，会让 PDF 的正文起点比预览低约 8px。flex 槽位保持原样。
      element.querySelectorAll('[data-slot]').forEach(function(slot) {
        if (slot.style.display) return;
        var first = slot.firstElementChild;
        if (!first) return;
        var slotStyle = window.getComputedStyle(slot);
        if (parseFloat(slotStyle.paddingTop) > 0 || parseFloat(slotStyle.borderTopWidth) > 0) return;
        var marginTop = parseFloat(window.getComputedStyle(first).marginTop) || 0;
        if (marginTop <= 0) return;
        slot.style.paddingTop = marginTop + 'px';
        first.style.marginTop = '0px';
      });
      var accent = style && style.accent;
      if (accent) {
        element.style.setProperty('--rs-accent', accent);
        element.style.setProperty('--rs-accent-ink', accentInk(accent));
        element.classList.add('rs-accent');
      }
      var fonts = normalizeFonts(style && style.fonts);
      FONT_ROLE_IDS.forEach(function(role) {
        if (!fonts[role]) return;
        element.style.setProperty('--rs-font-' + role, FONT_PRESET_CSS[fonts[role]]);
        element.classList.add('rs-font-' + role);
      });
      var scale = style && Number(style.fontScale);
      if (isFinite(scale) && scale > 0 && Math.abs(scale - 1) > 0.0001) {
        element.style.zoom = String(scale);
        element.style.width = (PAGE_WIDTH / scale) + 'px';
        element.style.height = (PAGE_HEIGHT / scale) + 'px';
      }
      return element;
    } finally {
      if (probe) {
        element.remove();
        probe.remove();
      }
    }
  }

  // 模板功能差异化（C10-A）：每项能力只在声明支持的模板里生效，
  // 取值非法或模板不支持时一律回落到模板自己的默认写法，保证旧稿输出不变。
  var FEATURE_VALUES = {
    skillStyle: ['inline', 'columns'],
    dateStyle: ['dot', 'month'],
    experienceLayout: ['timeline']
  };

  function normalizeFeatures(input) {
    var source = input && typeof input === 'object' ? input : {};
    var result = { skillStyle: '', dateStyle: '', experienceLayout: '' };
    Object.keys(FEATURE_VALUES).forEach(function(key) {
      var value = text(source[key]);
      if (FEATURE_VALUES[key].indexOf(value) !== -1) result[key] = value;
    });
    return result;
  }

  function templateVariants(template) {
    return (template && template.features && template.features.variants) || {};
  }

  // 用户选择的能力若不在该模板的 variants 清单里就丢弃（换模板后旧值不报错，只忽略）
  function resolveFeatures(input, template) {
    var normalized = normalizeFeatures(input);
    var variants = templateVariants(template);
    var resolved = { skillStyle: '', dateStyle: '', experienceLayout: '' };
    Object.keys(resolved).forEach(function(key) {
      var allowed = Array.isArray(variants[key]) ? variants[key] : [];
      if (normalized[key] && allowed.indexOf(normalized[key]) !== -1) resolved[key] = normalized[key];
    });
    return resolved;
  }

  // 只保留字符串板块名并去重；未知板块会被 buildBlockPlan 里的排序忽略（保留原相对顺序）
  function normalizeSectionOrder(input) {
    if (!Array.isArray(input)) return [];
    var seen = {};
    return input
      .map(function(item) { return text(item); })
      .filter(function(item) {
        if (!item || seen[item]) return false;
        seen[item] = true;
        return true;
      });
  }

  // 按用户给的顺序重排某个槽位的板块；未列出的板块排在最后并保持模板原顺序（sort 稳定）
  function orderSections(list, order) {
    var sections = (list || []).slice();
    if (!order || !order.length) return sections;
    var index = {};
    order.forEach(function(id, position) { index[id] = position; });
    return sections.sort(function(a, b) {
      var ia = Object.prototype.hasOwnProperty.call(index, a) ? index[a] : Number.MAX_SAFE_INTEGER;
      var ib = Object.prototype.hasOwnProperty.call(index, b) ? index[b] : Number.MAX_SAFE_INTEGER;
      return ia - ib;
    });
  }

  // 简历数据自身的结构版本，和导出包格式 DRAFT_VERSION 分开。
  // 旧稿没有版本号时按 0 处理，再逐级迁移到当前版本。
  var RESUME_SCHEMA_VERSION = 1;
  var RESUME_MIGRATIONS = {
    // v0 -> v1：旧稿没有 schemaVersion 字段；字段兼容仍由 normalizeResumeData 兜底。
    0: function(data) { return data; }
  };

  function normalizeSchemaVersion(value) {
    var version = Number(value);
    if (!isFinite(version) || version < 0) return 0;
    return Math.floor(version);
  }

  function migrateResumeData(input, fromVersion) {
    var source = input && typeof input === 'object' ? input : {};
    var startedAt = normalizeSchemaVersion(fromVersion);
    if (startedAt > RESUME_SCHEMA_VERSION) {
      return {
        data: source,
        fromVersion: startedAt,
        toVersion: startedAt,
        future: true,
        migrated: false
      };
    }
    var data = source;
    var version = startedAt;
    while (version < RESUME_SCHEMA_VERSION) {
      var step = RESUME_MIGRATIONS[version];
      if (!step) break;
      data = step(data) || {};
      version += 1;
    }
    return {
      data: data,
      fromVersion: startedAt,
      toVersion: version,
      future: false,
      migrated: version !== startedAt
    };
  }

  function normalizeResumeData(input) {
    var source = input || {};
    return {
      display: normalizeDisplay(source.display),
      // 用户自定义的板块顺序；为空数组时保持各模板自己声明的设计顺序（不重排）
      sectionOrder: normalizeSectionOrder(source.sectionOrder),
      // 强调色与字号缩放；缺省为模板默认，不写入导出
      style: normalizeStyle(source.style),
      // E1 页面目标；只影响 UI 提示与 fitScale 排版，不改分页算法
      pagePlan: normalizePagePlan(source.pagePlan),
      // 模板功能差异化选项；模板不支持则渲染时忽略
      features: normalizeFeatures(source.features),
      fullname: text(source.fullname),
      age: text(source.age),
      politicalStatus: text(source.politicalStatus),
      nativePlace: text(source.nativePlace),
      birthDate: text(source.birthDate),
      ethnicity: text(source.ethnicity),
      phone: text(source.phone),
      email: text(source.email),
      jobIntention: text(source.jobIntention),
      expectedCity: text(source.expectedCity),
      expectedSalary: text(source.expectedSalary),
      availableFrom: text(source.availableFrom),
      address: text(source.address),
      website: text(source.website),
      academicHomepage: text(source.academicHomepage),
      avatar: text(source.avatar),
      education: normalizeList(source.education, ['start', 'end', 'school', 'major', 'degreeType', 'secondDegree', 'minor', 'gpa', 'rank', 'courses', 'courseGrades']),
      experience: normalizeList(source.experience, ['start', 'end', 'company', 'position', 'description', 'teamSize', 'reportsTo', 'budget', 'revenue'], { links: true }),
      projects: normalizeProjects(source.projects),
      campus: normalizeList(source.campus, ['name', 'start', 'end', 'role', 'description'], { links: true }),
      research: normalizeResearch(source.research),
      papers: normalizePapers(source.papers),
      patents: normalizeList(source.patents, ['name', 'number', 'date', 'type', 'status', 'inventorOrder']),
      copyrights: normalizeList(source.copyrights, ['name', 'number', 'date']),
      qualifications: normalizeQualifications(source.qualifications),
      languages: normalizeList(source.languages, ['name', 'level', 'certificate']),
      transitionSkills: normalizeStringList(source.transitionSkills),
      trainings: normalizeList(source.trainings, ['name', 'provider', 'start', 'end', 'description']),
      careerGap: text(source.careerGap),
      referees: normalizeList(source.referees, ['name', 'title', 'organization', 'relationship', 'phone', 'email', 'note']),
      customSections: normalizeList(source.customSections, ['title', 'content']),
      skills: text(source.skills),
      skillDetails: normalizeSkillDetails(source.skillDetails, source.skills),
      honors: text(source.honors),
      certificates: text(source.certificates),
      certificateDetails: normalizeCertificateDetails(source.certificateDetails, source.certificates),
      selfIntro: text(source.selfIntro)
    };
  }

  function dateRange(start, end) {
    var lang = activeLang;
    // 中文默认完全保留用户写法；选了 dateStyle 时再统一格式
    if (lang !== 'en' && !activeDateStyle) {
      if (start && end) return start + ' - ' + end;
      return start || end || '';
    }
    // 一个输入框里写了完整区间（如 “2022.09 - 2026.06” / “2020至今”）时先拆开
    if (!end) {
      var combined = /^(.+?)\s*[-–—~至]\s*(.+)$/.exec(text(start));
      if (combined && /^\d{4}/.test(text(combined[1]).trim())) {
        start = combined[1];
        end = combined[2];
      }
    }
    var from = formatDate(start, lang);
    var to = formatDate(end, lang);
    var separator = lang === 'en' ? langText(lang).rangeSeparator : ' - ';
    if (from && to) return from + separator + to;
    return from || to || '';
  }

  function splitLines(value) {
    return text(value).split(/\r?\n+/).map(text).filter(Boolean);
  }

  function block(id, type, slot, properties) {
    return Object.assign({
      id: id,
      groupId: id,
      type: type,
      slot: slot,
      keepWithNext: false,
      splittable: false
    }, properties || {});
  }

  function sectionBlock(id, slot) {
    return block('section:' + id, 'section', slot, {
      sectionId: id,
      title: sectionTitles(activeLang)[id],
      keepWithNext: true
    });
  }

  function bodyBlocks(groupId, description, contextLabel, extra) {
    return splitLines(description).map(function(part, index) {
      return block(groupId + ':body:' + index, index === 0 && part.indexOf('•') === 0 ? 'bullet' : 'paragraph', 'main', Object.assign({
        groupId: groupId,
        text: part,
        contextLabel: contextLabel,
        splittable: true
      }, extra || {}));
    });
  }

  // D15：经历/项目/校园/科研共用链接块；链接排在正文之后，可随分页续到下一页。
  function entryLinkBlocks(groupId, links, contextLabel, extra) {
    return (links || []).map(function(link, index) {
      if (!link.url) return null;
      return block(groupId + ':link:' + index, 'link', 'main', Object.assign({
        groupId: groupId,
        text: link.label ? link.label + ' · ' + link.url : link.url,
        label: link.label,
        url: link.url,
        contextLabel: contextLabel,
        splittable: true
      }, extra || {}));
    }).filter(Boolean);
  }

  // 教育条目副标题：专业（学习形式） · GPA 3.8/4.0 · 排名 5/120；缺省字段自动省略
  function degreeTypeKey(value) {
    var key = text(value).toLowerCase();
    var aliases = {
      regular: 'regular', fulltime: 'regular', 'full-time': 'regular', '全日制': 'regular',
      '统招': 'regular', '普通全日制': 'regular',
      selfstudy: 'selfStudy', 'self-taught': 'selfStudy', 'self taught': 'selfStudy',
      '自考': 'selfStudy', '自学考试': 'selfStudy',
      parttime: 'partTime', 'part-time': 'partTime', '在职': 'partTime', '非全日制': 'partTime'
    };
    return aliases[key] || '';
  }

  function degreeTypeLabel(value, T) {
    var key = degreeTypeKey(value);
    return key ? T.degreeTypes[key] : '';
  }

  function educationSubtitle(record, T) {
    var parts = [];
    var major = record.major || '';
    var degreeType = degreeTypeLabel(record.degreeType, T);
    if (major || degreeType) {
      parts.push(major && degreeType ? major + T.degreeTypeOpen + degreeType + T.degreeTypeClose : (major || degreeType));
    }
    if (record.gpa) parts.push('GPA ' + record.gpa);
    if (record.rank) parts.push(T.rankPrefix + ' ' + record.rank);
    return parts.join(' · ');
  }

  // 双学位与辅修：单独一条浅色信息行，任一为空自动省略
  function educationExtra(record, T) {
    var parts = [];
    if (record.secondDegree) parts.push(T.secondDegreePrefix + record.secondDegree);
    if (record.minor) parts.push(T.minorPrefix + record.minor);
    return parts.join(' · ');
  }

  // 管理幅度：团队 / 汇报 / 预算 / 营收，空字段自动省略
  function managementText(record, T) {
    var parts = [];
    if (record.teamSize) parts.push(T.teamLabel + ' ' + record.teamSize);
    if (record.reportsTo) parts.push(T.reportsLabel + ' ' + record.reportsTo);
    if (record.budget) parts.push(T.budgetLabel + ' ' + record.budget);
    if (record.revenue) parts.push(T.revenueLabel + ' ' + record.revenue);
    return parts.length ? T.managementPrefix + parts.join(' · ') : '';
  }

  // 执业资质：证书名称作标题，职称作副标题，有效期放日期位，
  // 证号/发证机构与执业范围各占一行；任一空字段自动省略。
  function qualificationValidity(record, T) {
    if (record.permanent) return T.qualificationPermanent;
    return dateRange(record.validFrom, record.validUntil);
  }

  function qualificationBlocks(record, index, slot) {
    var T = langText(activeLang);
    var id = 'qualifications:' + index;
    var title = record.name || T.qualificationFallback;
    var meta = [];
    if (record.number) meta.push(T.qualificationNumberPrefix + record.number);
    if (record.issuer) meta.push(T.qualificationIssuerPrefix + record.issuer);
    var blocks = [block(id + ':header', 'entry', slot, {
      groupId: id,
      sectionId: 'certificates',
      title: title,
      subtitle: record.title || '',
      date: qualificationValidity(record, T),
      keepWithNext: Boolean(meta.length || record.scope)
    })];
    if (meta.length) {
      blocks.push(block(id + ':meta', 'paragraph', slot, {
        groupId: id,
        sectionId: 'certificates',
        text: meta.join(' · '),
        contextLabel: title,
        muted: true,
        splittable: true,
        keepWithNext: Boolean(record.scope)
      }));
    }
    if (record.scope) {
      blocks.push(block(id + ':scope', 'paragraph', slot, {
        groupId: id,
        sectionId: 'certificates',
        text: T.qualificationScopePrefix + record.scope,
        contextLabel: title,
        muted: true,
        splittable: true
      }));
    }
    return blocks;
  }

  function buildSection(sectionId, data, template, features, display) {
    var blocks = [];
    var records;
    var T = langText(activeLang);
    // template.features 是模板自身声明的固定能力（画廊等）；features 是本稿选择的变体
    var templateFeatures = (template && template.features) || {};

    if (sectionId === 'education') {
      records = data.education;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var extra = educationExtra(record, T);
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.school || T.educationFallback,
          subtitle: educationSubtitle(record, T),
          date: dateRange(record.start, record.end),
          keepWithNext: Boolean(extra || record.courses || record.courseGrades)
        }));
        if (extra) {
          blocks.push(block(id + ':extra', 'paragraph', 'main', {
            groupId: id,
            text: extra,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
        if (record.courses) {
          blocks.push(block(id + ':body', 'paragraph', 'main', {
            groupId: id,
            text: T.coursesPrefix + record.courses,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
        if (record.courseGrades) {
          blocks.push(block(id + ':grades', 'paragraph', 'main', {
            groupId: id,
            text: T.courseGradesPrefix + record.courseGrades,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
      });
      return blocks;
    }

    if (sectionId === 'skills') {
      var skills = skillChipLabels(data);
      if (!skills.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      blocks.push(block('skills:chips', 'chips', 'main', {
        groupId: 'skills',
        contextLabel: sectionTitles(activeLang).skills,
        items: skills,
        // 只有声明支持且用户选过的模板才带这个字段，其余模板渲染路径完全不变
        chipStyle: (features && features.skillStyle) || '',
        splittable: true
      }));
      return blocks;
    }

    if (sectionId === 'languages') {
      records = data.languages;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      if (records.length >= 5) {
        var languageItems = records.map(function(record) {
          return [record.name || T.languageFallback, record.level, record.certificate].filter(Boolean).join(' · ');
        });
        blocks.push(block('languages:chips', 'chips', 'main', {
          groupId: 'languages',
          contextLabel: sectionTitles(activeLang).languages,
          items: languageItems,
          chipStyle: 'columns',
          splittable: true
        }));
        return blocks;
      }
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var lineText = [record.name || T.languageFallback, record.level, record.certificate].filter(Boolean).join(' · ');
        blocks.push(block(id + ':line', 'bullet', 'main', {
          groupId: id,
          contextLabel: sectionTitles(activeLang).languages,
          text: lineText,
          muted: true,
          splittable: true
        }));
      });
      return blocks;
    }

    // D8 转行支持：可迁移技能、培训经历与职业空窗说明单独成板块，
    // 只有至少一项有内容时才输出，旧稿不受影响。
    if (sectionId === 'transition') {
      var transitionSkills = (data.transitionSkills || []).map(text).filter(Boolean);
      var trainings = data.trainings || [];
      var careerGap = text(data.careerGap);
      if (!transitionSkills.length && !trainings.length && !careerGap) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      if (transitionSkills.length) {
        blocks.push(block('transition:skills', 'chips', 'main', {
          sectionId: 'transition',
          groupId: 'transitionSkills',
          contextLabel: T.transferableSkills,
          items: transitionSkills,
          splittable: true
        }));
      }
      trainings.forEach(function(record, index) {
        var id = 'transition:' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.trainingFallback,
          subtitle: record.provider,
          date: dateRange(record.start, record.end),
          keepWithNext: Boolean(record.description)
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
      });
      if (careerGap) {
        blocks.push(block('transition:gap', 'paragraph', 'main', {
          sectionId: 'transition',
          groupId: 'transitionGap',
          text: T.careerGapPrefix + careerGap,
          contextLabel: sectionTitles(activeLang).transition,
          muted: true,
          splittable: true
        }));
      }
      return blocks;
    }

    if (sectionId === 'experience') {
      records = data.experience;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      // 时间线变体：条目与正文都打上标记，模板据此把整段经历包进左侧导轨
      var timeline = Boolean(features && features.experienceLayout === 'timeline');
      var timelineExtra = timeline ? { experienceTimeline: true } : null;
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var title = record.company || record.position;
        if (!title && !record.description && !(record.links && record.links.length)) return;
        blocks.push(block(id + ':header', 'entry', 'main', Object.assign({
          groupId: id,
          title: title,
          subtitle: record.company ? record.position : '',
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }, timelineExtra || {})));
        var scopeText = managementText(record, T);
        if (scopeText) {
          blocks.push(block(id + ':scope', 'paragraph', 'main', Object.assign({
            groupId: id,
            text: scopeText,
            contextLabel: title,
            muted: true,
            splittable: true
          }, timelineExtra || {})));
        }
        blocks = blocks.concat(bodyBlocks(id, record.description, title, timelineExtra));
        blocks = blocks.concat(entryLinkBlocks(id, record.links, title, timelineExtra));
      });
      return blocks;
    }

    if (sectionId === 'projects') {
      records = data.projects;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.projectFallback,
          subtitle: record.role,
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
        // 配图只在声明 projectGallery 的视觉型模板里生成，避免旧模板静默丢图；
        // 数据本身仍完整保存在稿件里，换回作品集模板即可恢复显示。
        if (templateFeatures.projectGallery && record.images && record.images.length) {
          blocks.push(block(id + ':gallery', 'gallery', 'main', {
            groupId: id,
            images: record.images,
            contextLabel: record.name,
            splittable: true
          }));
        }
        blocks = blocks.concat(entryLinkBlocks(id, record.links, record.name));
      });
      return blocks;
    }

    if (sectionId === 'research') {
      records = data.research;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var isConference = record.kind === 'conference';
        var prefix = isConference ? T.researchConferencePrefix : T.researchGrantPrefix;
        var fallback = isConference ? T.researchConferenceFallback : T.researchGrantFallback;
        var meta = [record.organization, record.role].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: prefix + (record.name || fallback),
          subtitle: meta,
          date: dateRange(record.start, record.end),
          keepWithNext: Boolean(record.description)
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
        blocks = blocks.concat(entryLinkBlocks(id, record.links, record.name));
      });
      return blocks;
    }

    if (sectionId === 'campus') {
      records = data.campus;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.campusFallback,
          subtitle: record.role,
          date: dateRange(record.start, record.end),
          keepWithNext: true
        }));
        blocks = blocks.concat(bodyBlocks(id, record.description, record.name));
        blocks = blocks.concat(entryLinkBlocks(id, record.links, record.name));
      });
      return blocks;
    }

    if (sectionId === 'papers') {
      records = data.papers;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var metaParts = [
          record.journal,
          formatDate(record.date, activeLang),
          record.partition,
          record.impactFactor ? 'IF ' + record.impactFactor : '',
          record.authorOrder,
          record.indexType
        ];
        if (record.corresponding && !/通讯|corresponding/i.test(record.authorOrder || '')) {
          metaParts.push(T.correspondingAuthor);
        }
        var meta = metaParts.filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.title || T.paperFallback,
          subtitle: meta,
          keepWithNext: Boolean(record.citation || record.doi)
        }));
        if (record.citation) {
          blocks.push(block(id + ':citation', 'paragraph', 'main', {
            groupId: id,
            text: T.paperCitationPrefix + record.citation,
            contextLabel: record.title,
            splittable: true,
            muted: true
          }));
        }
        if (record.doi) {
          blocks.push(block(id + ':link', 'link', 'main', {
            groupId: id,
            text: record.doi,
            contextLabel: record.title,
            splittable: true
          }));
        }
      });
      return blocks;
    }

    if (sectionId === 'patents') {
      records = data.patents;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var meta = [record.number, formatDate(record.date, activeLang), record.type, record.status, record.inventorOrder].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.patentFallback,
          subtitle: meta
        }));
      });
      return blocks;
    }

    if (sectionId === 'copyrights') {
      records = data.copyrights;
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = sectionId + ':' + index;
        var meta = [record.number, formatDate(record.date, activeLang)].filter(Boolean).join(' · ');
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.copyrightFallback,
          subtitle: meta
        }));
      });
      return blocks;
    }

    // 荣誉、证书、自我评价既可作为侧栏内容流，也可作为主栏正式板块。
    // 单栏模板通过 layout.main 引用它们，保证内容完整呈现。
    if (sectionId === 'honors') {
      var honorItems = splitLines(data.honors);
      if (!honorItems.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      honorItems.forEach(function(item, index) {
        blocks.push(block('honors:' + index, 'line', 'main', {
          groupId: 'honors',
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'certificates') {
      var certificateItems = certificateChipLabels(data);
      var showQualifications = !display || !display.sections || display.sections.qualifications !== false;
      var qualificationItems = showQualifications ? (data.qualifications || []) : [];
      if (!certificateItems.length && !qualificationItems.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      qualificationItems.forEach(function(record, index) {
        blocks = blocks.concat(qualificationBlocks(record, index, 'main'));
      });
      certificateItems.forEach(function(item, index) {
        blocks.push(block('certificates:' + index, 'line', 'main', {
          groupId: 'certificates',
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'referees') {
      records = data.referees || [];
      if (!records.length) return blocks;
      blocks.push(sectionBlock(sectionId, 'main'));
      records.forEach(function(record, index) {
        var id = 'referees:' + index;
        var meta = [record.title, record.organization, record.relationship].filter(Boolean).join(' · ');
        var contact = [];
        if (record.phone) contact.push(T.phone + (activeLang === 'en' ? ': ' : '：') + record.phone);
        if (record.email) contact.push(T.email + (activeLang === 'en' ? ': ' : '：') + record.email);
        blocks.push(block(id + ':header', 'entry', 'main', {
          groupId: id,
          title: record.name || T.refereeFallback,
          subtitle: meta,
          keepWithNext: Boolean(contact.length || record.note)
        }));
        if (contact.length) {
          blocks.push(block(id + ':contact', 'paragraph', 'main', {
            groupId: id,
            text: contact.join(' · '),
            contextLabel: record.name || T.refereeFallback,
            muted: true,
            splittable: true,
            keepWithNext: Boolean(record.note)
          }));
        }
        if (record.note) {
          blocks.push(block(id + ':note', 'paragraph', 'main', {
            groupId: id,
            text: T.notePrefix + record.note,
            contextLabel: record.name || T.refereeFallback,
            muted: true,
            splittable: true
          }));
        }
      });
      return blocks;
    }

    if (sectionId === 'selfIntro' && data.selfIntro) {
      blocks.push(sectionBlock(sectionId, 'main'));
      blocks.push(block('selfIntro:0', 'paragraph', 'main', {
        groupId: 'selfIntro',
        text: data.selfIntro,
        contextLabel: sectionTitles(activeLang).selfIntro,
        splittable: true
      }));
    }

    return blocks;
  }

  function buildSidebarSection(sectionId, data, display) {
    var items = [];
    var T = langText(activeLang);
    if (sectionId === 'education') {
      var records = data.education || [];
      if (!records.length) return [];
      var educationBlocks = [sectionBlock(sectionId, 'sidebar')];
      records.forEach(function(record, index) {
        var id = 'education:' + index;
        var extra = educationExtra(record, T);
        educationBlocks.push(block(id + ':header', 'entry', 'sidebar', {
          groupId: id,
          title: record.school || T.educationFallback,
          subtitle: educationSubtitle(record, T),
          date: dateRange(record.start, record.end),
          keepWithNext: Boolean(extra || record.courses || record.courseGrades)
        }));
        if (extra) {
          educationBlocks.push(block(id + ':extra', 'paragraph', 'sidebar', {
            groupId: id,
            text: extra,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
        if (record.courses) {
          educationBlocks.push(block(id + ':body', 'paragraph', 'sidebar', {
            groupId: id,
            text: T.coursesPrefix + record.courses,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
        if (record.courseGrades) {
          educationBlocks.push(block(id + ':grades', 'paragraph', 'sidebar', {
            groupId: id,
            text: T.courseGradesPrefix + record.courseGrades,
            contextLabel: record.school || record.major,
            muted: true,
            splittable: true
          }));
        }
      });
      return educationBlocks;
    }
    if (sectionId === 'skills') {
      var skills = skillChipLabels(data);
      if (!skills.length) return [];
      return [
        sectionBlock(sectionId, 'sidebar'),
        block('skills:chips', 'chips', 'sidebar', {
          groupId: 'skills',
          contextLabel: sectionTitles(activeLang).skills,
          items: skills,
          splittable: true
        })
      ];
    }
    if (sectionId === 'certificates') {
      var certificateItems = certificateChipLabels(data);
      var showQualifications = !display || !display.sections || display.sections.qualifications !== false;
      var qualificationItems = showQualifications ? (data.qualifications || []) : [];
      if (!certificateItems.length && !qualificationItems.length) return [];
      var certificateBlocks = [sectionBlock(sectionId, 'sidebar')];
      qualificationItems.forEach(function(record, index) {
        certificateBlocks = certificateBlocks.concat(qualificationBlocks(record, index, 'sidebar'));
      });
      certificateItems.forEach(function(item, index) {
        certificateBlocks.push(block('certificates:' + index, 'line', 'sidebar', {
          groupId: 'certificates',
          text: item,
          splittable: true
        }));
      });
      return certificateBlocks;
    }
    if (sectionId === 'honors') items = splitLines(data.honors);

    if (items.length) {
      var blocks = [sectionBlock(sectionId, 'sidebar')];
      items.forEach(function(item, index) {
        blocks.push(block(sectionId + ':' + index, 'line', 'sidebar', {
          groupId: sectionId,
          text: item,
          splittable: true
        }));
      });
      return blocks;
    }

    if (sectionId === 'selfIntro' && data.selfIntro) {
      return [
        sectionBlock(sectionId, 'sidebar'),
        block('selfIntro:0', 'paragraph', 'sidebar', {
          groupId: 'selfIntro',
          text: data.selfIntro,
          contextLabel: sectionTitles(activeLang).selfIntro,
          splittable: true
        })
      ];
    }

    return [];
  }

  // D16：排版只看本次实际投递的条目。隐藏条目不删除数据，
  // 但在生成块计划前统一剔除，板块空了就不输出标题，页数也随之重算。
  function visibleResumeData(data) {
    var source = data || {};
    var visible = Object.assign({}, source);
    ['education', 'experience', 'projects', 'campus', 'research', 'papers', 'patents', 'copyrights', 'qualifications', 'languages', 'trainings', 'referees', 'customSections'].forEach(function(key) {
      visible[key] = visibleRecords(source[key]);
    });
    return visible;
  }

  function buildBlockPlan(data, template, features) {
    var layout = template.layout || DEFAULT_LAYOUT;
    var sidebar = [];
    var main = [];
    var variants = features || { skillStyle: '', dateStyle: '', experienceLayout: '' };
    var display = data.display || normalizeDisplay({});
    // 日期格式是全局格式化函数读取的，整份排版期间保持同一取值
    activeDateStyle = variants.dateStyle || '';

    sidebar.push(block('profile', 'profile', 'sidebar', {
      fullname: data.fullname,
      age: data.age,
      jobIntention: data.jobIntention,
      politicalStatus: data.politicalStatus,
      avatar: data.avatar,
      display: data.display || { avatar: true, age: true, politicalStatus: true, civilService: true },
      keepWithNext: true
    }));

    var T = langText(activeLang);
    var preferenceParts = [data.expectedCity, data.expectedSalary, data.availableFrom].filter(Boolean);
    var preferenceText = preferenceParts.length
      ? T.jobPreference + (activeLang === 'en' ? ': ' : '：') + preferenceParts.join(' · ')
      : '';
    var civilParts = [];
    if (data.nativePlace) civilParts.push(T.nativePlace + (activeLang === 'en' ? ': ' : '：') + data.nativePlace);
    if (data.birthDate) civilParts.push(T.birthDate + (activeLang === 'en' ? ': ' : '：') + data.birthDate);
    if (data.ethnicity) civilParts.push(T.ethnicity + (activeLang === 'en' ? ': ' : '：') + data.ethnicity);
    var civilText = display.civilService !== false && civilParts.length ? civilParts.join(' · ') : '';
    var contactItems = [
      data.phone ? { label: T.phone, kind: 'phone', value: data.phone } : null,
      data.email ? { label: T.email, kind: 'email', value: data.email } : null,
      data.website ? { label: T.website, kind: 'website', value: data.website, link: true } : null,
      data.academicHomepage ? { label: T.academicHomepage, kind: 'website', value: data.academicHomepage, link: true } : null,
      civilText ? { label: '', kind: 'personal', value: civilText } : null,
      preferenceText ? { label: '', kind: 'preference', value: preferenceText } : null,
      data.address ? { label: T.address, kind: 'address', value: data.address } : null
    ].filter(Boolean);
    if (contactItems.length) {
      sidebar.push(block('contact', 'contact', 'sidebar', {
        groupId: 'contact',
        items: contactItems,
        keepWithNext: true
      }));
    }

    orderSections(layout.sidebar || [], data.sectionOrder).forEach(function(sectionId) {
      if (!sectionVisible(sectionId, display)) return;
      sidebar = sidebar.concat(buildSidebarSection(sectionId, data, display));
    });

    orderSections(layout.main || DEFAULT_LAYOUT.main, data.sectionOrder).forEach(function(sectionId) {
      if (!sectionVisible(sectionId, display)) return;
      main = main.concat(buildSection(sectionId, data, template, variants, display));
    });

    // D14 自定义栏目：轻量版只支持「标题 + 多行文本」，统一排在所有标准栏目之后；
    // 标题/内容全空或隐藏的条目不输出，正文按行拆块以支持分页与续段。
    (data.customSections || []).forEach(function(record, index) {
      var content = text(record && record.content);
      if (!content) return;
      var title = text(record && record.title) || T.customSectionFallback;
      var groupId = 'customSections:' + index;
      main.push(block('section:' + groupId, 'section', 'main', {
        sectionId: 'customSections',
        customSection: true,
        title: title,
        keepWithNext: true
      }));
      splitLines(content).forEach(function(part, lineIndex) {
        var bullet = /^[-*•]\s+/.exec(part);
        main.push(block(groupId + ':body:' + lineIndex, bullet ? 'bullet' : 'paragraph', 'main', {
          sectionId: 'customSections',
          groupId: groupId,
          text: bullet ? part.slice(bullet[0].length) : part,
          contextLabel: title,
          splittable: true
        }));
      });
    });

    // 章节序号按最终视觉顺序重新编号（作品集模板的 01/02/…）；
    // 自我评价标题自带样式、不参与编号，跳过以免出现空号。
    var sectionNumber = 0;
    sidebar.concat(main).forEach(function(item) {
      if (item.type !== 'section' || item.sectionId === 'selfIntro') return;
      sectionNumber += 1;
      item.sectionNumber = sectionNumber;
    });

    return { main: main, sidebar: sidebar };
  }

  function resolveTemplate(templateId) {
    var template = window.ResumeTemplates && window.ResumeTemplates[templateId];
    if (!template || typeof template.renderPage !== 'function') {
      throw new Error('未找到排版模板: ' + templateId);
    }
    return template;
  }

  function pageModel(number, mainBlocks, sidebarBlocks, fullname) {
    return {
      number: number,
      mainBlocks: mainBlocks || [],
      sidebarBlocks: sidebarBlocks || [],
      fullname: fullname || ''
    };
  }

  // 等待 Tailwind JIT 完成本轮类编译：样式表规则数与槽位几何连续两轮不变即就绪。
  // 相比固定 50ms 等待，样式已就绪时约 40ms 内返回，冷启动大批编译时最多等 300ms。
  function waitForStyleSettle(host) {
    return new Promise(function(resolve) {
      var lastKey = '';
      var stableRounds = 0;
      var startedAt = performance.now();

      function snapshot() {
        var ruleCount = 0;
        Array.prototype.forEach.call(document.querySelectorAll('style'), function(style) {
          try {
            if (style.sheet && style.sheet.cssRules) ruleCount += style.sheet.cssRules.length;
          } catch (error) {}
        });
        var geometry = Array.prototype.map.call(host.querySelectorAll('[data-slot]'), function(slot) {
          return slot.scrollHeight + 'x' + slot.clientHeight;
        }).join(',');
        return ruleCount + '|' + geometry;
      }

      function tick() {
        var key = snapshot();
        if (key === lastKey) {
          stableRounds += 1;
          if (stableRounds >= 2) { resolve(); return; }
        } else {
          lastKey = key;
          stableRounds = 0;
        }
        if (performance.now() - startedAt > 300) { resolve(); return; }
        setTimeout(tick, 8);
      }

      tick();
    });
  }

  function createMeasurer(template, style) {
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PAGE_WIDTH +
      'px;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(host);

    // 测量宿主里的页面必须带同一份样式：字号缩放会改变页内可用空间，
    // 少了这一步就会按原始字号装填，最终页数与预览不一致。
    function mount(html) {
      host.innerHTML = html;
      applyPageStyle(host.firstElementChild, style);
      return host;
    }

    return {
      warm: async function(plan, fullname) {
        // 预热策略：不再整页重渲染全部块，改为两个低成本渲染——
        // 1) 页 1 骨架（真实页框 + 头部 profile/contact），覆盖仅页 1 出现的结构类；
        // 2) 合成样品页：每类块 × 主/侧槽 × 续段/非续段 × 弱化/正常，
        //    覆盖正文所有块级样式类（续页页眉/页脚与「（续）」标签类必须
        //    在同步测量前生成，否则续页会按偏小的样式装填导致最终溢出）。
        // 每步以样式稳定轮询替代固定等待。
        var pageOneSidebar = (plan.sidebar || []).slice(0, 2);
        mount(template.renderPage(pageModel(1, [], pageOneSidebar, fullname)));
        await waitForStyleSettle(host);

        var sample = [];
        var seen = {};
        (plan.main || []).concat(plan.sidebar || []).forEach(function(block) {
          if (seen[block.type]) return;
          seen[block.type] = true;
          [true, false].forEach(function(continued) {
            ['main', 'sidebar'].forEach(function(slot) {
              sample.push(Object.assign({}, block, {
                slot: slot,
                continued: continued,
                muted: false,
                contextLabel: '样式预热'
              }));
              if (!block.muted) {
                sample.push(Object.assign({}, block, {
                  slot: slot,
                  continued: continued,
                  muted: true,
                  contextLabel: '样式预热'
                }));
              }
            });
          });
        });
        host.innerHTML = template.renderPage(pageModel(2, sample, [], fullname));
        applyPageStyle(host.firstElementChild, style);
        await waitForStyleSettle(host);
        host.innerHTML = '';
      },
      // 在测量宿主中打开一页（渲染页框与另一槽位的内容），返回待装填的槽位元素。
      openPage: function(model, slot) {
        mount(template.renderPage(model));
        var content = host.querySelector('[data-slot="' + slot + '"]');
        if (!content) throw new Error('模板缺少槽位: ' + slot);
        return content;
      },
      // 单独渲染一个块并提取其根节点（仅用于装填探测；另一槽位留空即可，
      // 不影响本槽位节点的提取与测量）。
      renderBlockNodes: function(block, pageNumber, fullname, slot) {
        var model = slot === 'main'
          ? pageModel(pageNumber, [block], [], fullname)
          : pageModel(pageNumber, [], [block], fullname);
        var scratch = document.createElement('div');
        scratch.innerHTML = template.renderPage(model);
        var content = scratch.querySelector('[data-slot="' + slot + '"]');
        return content ? Array.prototype.slice.call(content.children) : [];
      },
      destroy: function() {
        host.remove();
      }
    };
  }

  function naturalBoundary(value, maxIndex) {
    var minimum = Math.floor(maxIndex * 0.6);
    var separators = '\n。！？；，,.!?; ';
    for (var index = maxIndex; index > minimum; index -= 1) {
      if (separators.indexOf(value.charAt(index - 1)) !== -1) return index;
    }
    return maxIndex;
  }

  // 拆分探测：只接收单个候选块。增量装填下 taken 已实时存在于测量宿主，
  // 探测只需把候选块临时 append 后测量（fitsCandidate 内部负责回滚）。
  function splitToFit(candidate, fitsCandidate, pageNumber) {
    if (!candidate.splittable) return null;

    if (candidate.type === 'gallery' && candidate.images && candidate.images.length > 1) {
      var lowImage = 1;
      var highImage = candidate.images.length - 1;
      var bestImage = 0;
      while (lowImage <= highImage) {
        var middleImage = Math.floor((lowImage + highImage) / 2);
        var galleryCandidate = Object.assign({}, candidate, {
          images: candidate.images.slice(0, middleImage)
        });
        if (fitsCandidate(galleryCandidate)) {
          bestImage = middleImage;
          lowImage = middleImage + 1;
        } else {
          highImage = middleImage - 1;
        }
      }
      if (!bestImage) return null;
      return [
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-a',
          images: candidate.images.slice(0, bestImage)
        }),
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-b',
          images: candidate.images.slice(bestImage),
          continued: true
        })
      ];
    }

    if (candidate.type === 'chips' && candidate.items && candidate.items.length > 1) {
      var low = 1;
      var high = candidate.items.length - 1;
      var best = 0;
      while (low <= high) {
        var middle = Math.floor((low + high) / 2);
        var chipsCandidate = Object.assign({}, candidate, {
          items: candidate.items.slice(0, middle)
        });
        if (fitsCandidate(chipsCandidate)) {
          best = middle;
          low = middle + 1;
        } else {
          high = middle - 1;
        }
      }
      if (!best) return null;
      return [
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-a',
          items: candidate.items.slice(0, best)
        }),
        Object.assign({}, candidate, {
          id: candidate.id + ':part-' + pageNumber + '-b',
          items: candidate.items.slice(best),
          continued: true
        })
      ];
    }

    var original = text(candidate.text);
    if (!original) return null;
    var lowChar = 1;
    var highChar = original.length - 1;
    var bestChar = 0;
    while (lowChar <= highChar) {
      var middleChar = Math.floor((lowChar + highChar) / 2);
      var textCandidate = Object.assign({}, candidate, {
        text: original.slice(0, middleChar)
      });
      if (fitsCandidate(textCandidate)) {
        bestChar = middleChar;
        lowChar = middleChar + 1;
      } else {
        highChar = middleChar - 1;
      }
    }
    if (!bestChar) return null;

    var boundary = naturalBoundary(original, bestChar);
    var prefix = original.slice(0, boundary).trimEnd();
    var remainder = original.slice(boundary).trimStart();
    if (!prefix || !remainder) return null;

    return [
      Object.assign({}, candidate, {
        id: candidate.id + ':part-' + pageNumber + '-a',
        text: prefix
      }),
      Object.assign({}, candidate, {
        id: candidate.id + ':part-' + pageNumber + '-b',
        text: remainder,
        continued: true
      })
    ];
  }

  // 增量装填：在测量宿主里逐块 append 实测溢出，替代每次 fits() 都整页重渲染。
  // 一页 N 个块从约 N²/2 次块渲染降到 O(N) 次，且测量的就是真实累积 DOM，
  // 与最终渲染结构一致（槽位几何等价）。
  function packPage(blocks, pageNumber, contextBlocks, fullname, template, measurer, slot) {
    var taken = [];
    var warnings = [];
    var cursor = 0;
    var remaining = blocks.slice();

    var slotEl = measurer.openPage(
      slot === 'main'
        ? pageModel(pageNumber, [], contextBlocks, fullname)
        : pageModel(pageNumber, contextBlocks, [], fullname),
      slot
    );
    var appendedNodes = [];

    function fits() {
      return slotEl.scrollHeight <= slotEl.clientHeight + FIT_TOLERANCE;
    }

    function appendBlock(block) {
      var nodes = measurer.renderBlockNodes(block, pageNumber, fullname, slot);
      var firstInSlot = !slotEl.children.length;
      nodes.forEach(function(node) { slotEl.appendChild(node); });
      appendedNodes.push(nodes);
      // 测量宿主里的槽位初始为空，applyPageStyle 没有首块可读，拿不到要补的
      // padding-top；首块真正 append 后再按最终页同样的规则把 margin-top 转成
      // 槽位内边距，保证分页测量与最终渲染的可装填高度一致。
      if (firstInSlot && nodes.length) {
        var slotStyle = window.getComputedStyle(slotEl);
        var marginTop = parseFloat(window.getComputedStyle(nodes[0]).marginTop) || 0;
        if (marginTop > 0 && parseFloat(slotStyle.paddingTop) <= 0 && parseFloat(slotStyle.borderTopWidth) <= 0) {
          slotEl.style.paddingTop = marginTop + 'px';
          nodes[0].style.marginTop = '0px';
        }
      }
    }

    function popBlock() {
      var nodes = appendedNodes.pop() || [];
      nodes.forEach(function(node) { node.remove(); });
    }

    function fitsWith(block) {
      appendBlock(block);
      var ok = fits();
      popBlock();
      return ok;
    }

    while (cursor < remaining.length) {
      var candidate = remaining[cursor];
      if (fitsWith(candidate)) {
        appendBlock(candidate);
        taken.push(candidate);
        cursor += 1;
        continue;
      }

      var split = splitToFit(candidate, fitsWith, pageNumber);
      if (split) {
        appendBlock(split[0]);
        taken.push(split[0]);
        remaining.splice(cursor, 1, split[1]);
      }
      break;
    }

    remaining = remaining.slice(cursor);
    if (!taken.length && remaining.length) {
      var forced = remaining.shift();
      appendBlock(forced);
      taken.push(forced);
      if (!fits()) {
        warnings.push('第 ' + pageNumber + ' 页有无法继续拆分的内容，请检查字号或内容');
      }
    }

    while (taken.length && remaining.length && taken[taken.length - 1].keepWithNext) {
      remaining.unshift(taken.pop());
      popBlock();
    }

    return {
      taken: taken,
      remaining: remaining,
      warnings: warnings
    };
  }

  function paginateMain(blocks, sidePage1, fullname, template, measurer) {
    var pages = [];
    var remaining = blocks.slice();
    var warnings = [];
    var pageNumber = 1;

    while (remaining.length || pageNumber === 1) {
      var sidebarBlocks = pageNumber === 1 ? sidePage1 : [];
      var packed = packPage(remaining, pageNumber, sidebarBlocks, fullname, template, measurer, 'main');

      if (packed.taken.length || sidebarBlocks.length || pageNumber === 1) {
        pages.push(pageModel(pageNumber, packed.taken, sidebarBlocks, fullname));
        warnings = warnings.concat(packed.warnings);
        remaining = packed.remaining;
        pageNumber += 1;
      } else {
        remaining = packed.remaining;
      }
    }

    return { pages: pages, warnings: warnings };
  }

  function appendSidebarOverflow(mainBlocks, overflowBlocks) {
    if (!overflowBlocks.length) return mainBlocks;
    var supplement = [];
    var mergeFirstSectionTitle = overflowBlocks[0].type === 'section';
    if (mergeFirstSectionTitle) {
      // 侧栏溢出时常以「荣誉奖项 / 证书与资质」的章节标题开头。
      // 直接把「补充信息」和第一个章节标题合成一行，避免续页出现两个同级标题。
      supplement.push(Object.assign({}, overflowBlocks[0], {
        id: 'supplement:title',
        slot: 'main',
        sectionId: 'supplement',
        title: langText(activeLang).supplement + ' · ' +
          (overflowBlocks[0].title || sectionTitles(activeLang)[overflowBlocks[0].sectionId] || ''),
        keepWithNext: true
      }));
    } else {
      supplement.push(block('supplement:title', 'section', 'main', {
        sectionId: 'supplement',
        title: langText(activeLang).supplement,
        keepWithNext: true
      }));
    }

    overflowBlocks.forEach(function(item, index) {
      if (mergeFirstSectionTitle && index === 0) return;
      supplement.push(Object.assign({}, item, {
        id: 'supplement:' + index + ':' + item.id,
        slot: 'main',
        offsetInGroup: item.offsetInGroup || 0
      }));
    });
    return mainBlocks.concat(supplement);
  }

  async function waitForReady(images) {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    var sources = (images || []).filter(Boolean);
    if (sources.length) {
      await Promise.all(sources.map(function(src) {
        return new Promise(function(resolve) {
          var image = new Image();
          image.onload = resolve;
          image.onerror = resolve;
          image.src = src;
        });
      }));
    }
    await new Promise(function(resolve) {
      requestAnimationFrame(function() { requestAnimationFrame(resolve); });
    });
  }

  // 侧栏间距保持模板自己的自然节奏：章节之间由模板留白，条目之间只留紧凑行距。
  // C9 曾用 space-between 把偏空侧栏的每个直接子块摊满整列，荣誉/证书的每一条
  // 都会被当成 flex item 拉开；字号越低越明显，观感反而比底部留白更差。用户确认
  // 墨金商务（不触发匀布）的紧凑间距为准，因此这里不再做任何匀布或间距补偿。
  function toPageElements(models, template, style) {
    var host = document.createElement('div');
    return models.map(function(model, index) {
      host.innerHTML = template.renderPage(model);
      var element = host.firstElementChild;
      applyPageStyle(element, style);
      element.dataset.pageNum = String(model.number);
      element.dataset.slotSummary = '正文 ' + model.mainBlocks.length + ' 块 · 侧栏 ' + model.sidebarBlocks.length + ' 块';
      element.dataset.lastPage = index === models.length - 1 ? 'true' : 'false';
      return element;
    });
  }

  function validatePages(pageElements, template) {
    var host = document.createElement('div');
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText = 'position:fixed;left:-20000px;top:0;width:' + PAGE_WIDTH +
      'px;visibility:hidden;pointer-events:none;z-index:-1;';
    document.body.appendChild(host);

    var warnings = [];
    try {
      pageElements.forEach(function(page) {
        host.replaceChildren(page.cloneNode(true));
        host.querySelectorAll('[data-slot]').forEach(function(slot) {
          if (slot.scrollHeight > slot.clientHeight + FIT_TOLERANCE) {
            warnings.push('第 ' + page.dataset.pageNum + ' 页存在异常溢出');
          }
        });
      });
    } finally {
      host.remove();
    }
    return warnings;
  }

  // 同一套模板的样式只需预热一次：样式表注入、类名生成都是页面级、持久的，
  // 后续重排直接复用，省掉每次约两个样式稳定轮询的等待。
  var warmedTemplates = Object.create(null);

  async function renderResume(options) {
    var startedAt = performance.now();
    var lang = setLang((options && options.lang) || 'zh');
    var template = resolveTemplate(options.templateId);
    var templateKey = String(template.id || (options && options.templateId) || '');
    var data = normalizeResumeData(options.data);
    var visibleData = visibleResumeData(data);
    var features = resolveFeatures(data.features, template);
    var blockPlan = buildBlockPlan(visibleData, template, features);
    var imageSources = [];
    if (data.display.avatar !== false && data.avatar) imageSources.push(data.avatar);
    if (template.features && template.features.projectGallery) {
      visibleData.projects.forEach(function(project) {
        (project.images || []).forEach(function(image) {
          if (image.src) imageSources.push(image.src);
        });
      });
    }

    await waitForReady(imageSources);
    var measurer = createMeasurer(template, data.style);
    var sidebarPage1;
    var sidebarOverflow;
    var warnings = [];

    try {
      if (!warmedTemplates[templateKey]) {
        await measurer.warm(blockPlan, data.fullname);
        warmedTemplates[templateKey] = true;
      }
      var sidebarPacked = packPage(
        blockPlan.sidebar,
        1,
        [],
        data.fullname,
        template,
        measurer,
        'sidebar'
      );
      sidebarPage1 = sidebarPacked.taken;
      sidebarOverflow = sidebarPacked.remaining;
      warnings = warnings.concat(sidebarPacked.warnings);

      var mainWithSupplement = appendSidebarOverflow(blockPlan.main, sidebarOverflow);
      var paginated = paginateMain(mainWithSupplement, sidebarPage1, data.fullname, template, measurer);
      warnings = warnings.concat(paginated.warnings);

      var pages = toPageElements(paginated.pages, template, data.style);
      warnings = warnings.concat(validatePages(pages, template));

      return {
        pages: pages,
        warnings: warnings,
        stats: {
          durationMs: performance.now() - startedAt,
          mainBlocks: blockPlan.main.length,
          sidebarBlocks: blockPlan.sidebar.length,
          sidebarOverflowBlocks: sidebarOverflow.length
        }
      };
    } finally {
      measurer.destroy();
    }
  }

  window.ResumeLayout = {
    SCHEMA_VERSION: RESUME_SCHEMA_VERSION,
    renderResume: renderResume,
    normalizeResumeData: normalizeResumeData,
    migrateResumeData: migrateResumeData,
    normalizePagePlan: normalizePagePlan,
    FONT_ROLE_IDS: FONT_ROLE_IDS,
    FONT_PRESET_CSS: FONT_PRESET_CSS,
    normalizeFonts: normalizeFonts
  };
})();
