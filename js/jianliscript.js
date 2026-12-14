// ResumeCraft 多稿件工作台
// 入口：新建 / 导入 → 三栏工作区（稿件管理、表单、实时预览）
(function() {
  'use strict';

  var DRAFT_FORMAT = 'resumecraft-workspace';
  // 导出包格式版本；简历数据自身的结构版本见 ResumeLayout.SCHEMA_VERSION
  var DRAFT_VERSION = 2;
  var LEGACY_DRAFT_FORMAT = 'resumecraft-draft';
  var SNAPSHOT_KEY = 'resumecraft.workspace.v2';
  var AUTOSAVE_KEY = 'resumecraft.autosave';
  var AVATAR_KEY_PREFIX = 'resumecraft.avatar.';
  var DRAFT_KEYS = [
    'display', 'sectionOrder', 'style', 'pagePlan', 'features', 'fullname', 'age', 'politicalStatus',
    'nativePlace', 'birthDate', 'ethnicity', 'phone', 'email', 'jobIntention',
    'expectedCity', 'expectedSalary', 'availableFrom',
    'address', 'website', 'academicHomepage', 'avatar', 'education', 'experience', 'projects',
    'campus', 'research', 'papers', 'patents', 'copyrights', 'qualifications', 'languages', 'transitionSkills', 'trainings', 'careerGap', 'referees', 'customSections', 'skills', 'skillDetails', 'honors',
    'certificates', 'certificateDetails', 'selfIntro'
  ];
  var SIDEBAR_TEMPLATE_IDS = { '1': true, '3': true, '4': true, '7': true, '8': true, '12': true, '13': true };
  // 可调整先后顺序的内容板块（基本信息与联系方式固定在最前，不参与排序）
  var SECTION_ORDER_KEYS = [
    'education', 'skills', 'languages', 'transition', 'experience', 'projects', 'research', 'campus', 'papers',
    'patents', 'copyrights', 'honors', 'certificates', 'selfIntro', 'referees'
  ];
  // 投递显示：低频内容按整块隐藏；论文 / 专利 / 著作权共用「学术成果」开关
  var DISPLAY_SECTION_KEYS = [
    { key: 'qualifications', id: 'display-section-qualifications' },
    { key: 'academic', id: 'display-section-academic' },
    { key: 'research', id: 'display-section-research' },
    { key: 'transition', id: 'display-section-transition' },
    { key: 'campus', id: 'display-section-campus' },
    { key: 'honors', id: 'display-section-honors' },
    { key: 'selfIntro', id: 'display-section-self-intro' },
    { key: 'referees', id: 'display-section-referees' }
  ];
  var TEMPLATE_SAMPLE_KEYS = { '11': 'academic', '12': 'executive', '13': 'skilled', '14': 'portfolio' };
  var PROJECT_IMAGE_LIMIT = 4;
  var PROJECT_IMAGE_MAX_EDGE = 1100;
  var PROJECT_IMAGE_MAX_BYTES = 20 * 1024 * 1024;
  var BASIC_FIELD_SECTIONS = {
    fullname: 'profile',
    age: 'profile',
    'political-status': 'profile',
    'job-intention': 'profile',
    'native-place': 'contact',
    'birth-date': 'contact',
    ethnicity: 'contact',
    'expected-city': 'contact',
    'expected-salary': 'contact',
    'available-from': 'contact',
    phone: 'contact',
    email: 'contact',
    website: 'contact',
    'academic-homepage': 'contact',
    address: 'contact'
  };
  var BASIC_SECTION_FIELD_IDS = {
    profile: ['fullname', 'age', 'political-status', 'job-intention'],
    contact: ['phone', 'email', 'website', 'academic-homepage', 'native-place', 'birth-date', 'ethnicity', 'expected-city', 'expected-salary', 'available-from', 'address']
  };
  var FORM_ITEM_SECTIONS = [
    { section: 'education', selector: '.education-item', container: 'education-container' },
    { section: 'experience', selector: '.experience-item', container: 'experience-container' },
    { section: 'projects', selector: '.project-item', container: 'project-container' },
    { section: 'campus', selector: '.campus-item', container: 'campus-container' },
    { section: 'research', selector: '.research-item', container: 'research-container' },
    { section: 'papers', selector: '.paper-item', container: 'paper-container' },
    { section: 'patents', selector: '.patent-item', container: 'patent-container' },
    { section: 'copyrights', selector: '.copyright-item', container: 'copyright-container' },
    { section: 'qualifications', selector: '.qualification-item', container: 'qualification-container' },
    { section: 'languages', selector: '.language-item', container: 'language-container' },
    { section: 'transition', selector: '.training-item', container: 'training-container' },
    { section: 'referees', selector: '.referee-item', container: 'referee-container' },
    { section: 'customSections', selector: '.custom-section-item', container: 'custom-section-container' }
  ];

  var ENTRY_CONFIGS = {
    education: {
      container: 'education-container', itemClass: 'education-item', addButton: 'add-education',
      fields: [
        ['.education-start', 'start'], ['.education-end', 'end'], ['.education-school', 'school'],
        ['.education-major', 'major'], ['.education-degree-type', 'degreeType'],
        ['.education-second-degree', 'secondDegree'], ['.education-minor', 'minor'],
        ['.education-gpa', 'gpa'], ['.education-rank', 'rank'],
        ['.education-courses', 'courses'], ['.education-course-grades', 'courseGrades']
      ]
    },
    experience: {
      container: 'experience-container', itemClass: 'experience-item', addButton: 'add-experience',
      fields: [
        ['.experience-start', 'start'], ['.experience-end', 'end'], ['.experience-company', 'company'],
        ['.experience-position', 'position'], ['.experience-description', 'description'],
        ['.experience-team-size', 'teamSize'], ['.experience-reports-to', 'reportsTo'],
        ['.experience-budget', 'budget'], ['.experience-revenue', 'revenue']
      ]
    },
    projects: {
      container: 'project-container', itemClass: 'project-item', addButton: 'add-project',
      fields: [
        ['.project-name', 'name'], ['.project-start', 'start'], ['.project-end', 'end'],
        ['.project-role', 'role'], ['.project-description', 'description']
      ]
    },
    campus: {
      container: 'campus-container', itemClass: 'campus-item', addButton: 'add-campus',
      fields: [
        ['.campus-name', 'name'], ['.campus-start', 'start'], ['.campus-end', 'end'],
        ['.campus-role', 'role'], ['.campus-description', 'description']
      ]
    },
    research: {
      container: 'research-container', itemClass: 'research-item', addButton: 'add-research-grant',
      fields: [
        ['.research-kind', 'kind'], ['.research-name', 'name'], ['.research-role', 'role'],
        ['.research-organization', 'organization'], ['.research-start', 'start'],
        ['.research-end', 'end'], ['.research-description', 'description']
      ]
    },
    papers: {
      container: 'paper-container', itemClass: 'paper-item', addButton: 'add-paper',
      fields: [
        ['.paper-title', 'title'], ['.paper-journal', 'journal'], ['.paper-date', 'date'],
        ['.paper-author-order', 'authorOrder'], ['.paper-index-type', 'indexType'], ['.paper-doi', 'doi'],
        ['.paper-citation', 'citation'], ['.paper-partition', 'partition'], ['.paper-impact-factor', 'impactFactor']
      ]
    },
    patents: {
      container: 'patent-container', itemClass: 'patent-item', addButton: 'add-patent',
      fields: [
        ['.patent-name', 'name'], ['.patent-number', 'number'], ['.patent-date', 'date'],
        ['.patent-type', 'type'], ['.patent-status', 'status'], ['.patent-inventor-order', 'inventorOrder']
      ]
    },
    copyrights: {
      container: 'copyright-container', itemClass: 'copyright-item', addButton: 'add-copyright',
      fields: [
        ['.copyright-name', 'name'], ['.copyright-number', 'number'], ['.copyright-date', 'date']
      ]
    },
    qualifications: {
      container: 'qualification-container', itemClass: 'qualification-item', addButton: 'add-qualification',
      fields: [
        ['.qualification-name', 'name'], ['.qualification-title', 'title'],
        ['.qualification-number', 'number'], ['.qualification-issuer', 'issuer'],
        ['.qualification-valid-from', 'validFrom'], ['.qualification-valid-until', 'validUntil'],
        ['.qualification-scope', 'scope']
      ]
    },
    languages: {
      container: 'language-container', itemClass: 'language-item', addButton: 'add-language',
      fields: [
        ['.language-name', 'name'], ['.language-level', 'level'], ['.language-certificate', 'certificate']
      ]
    },
    trainings: {
      container: 'training-container', itemClass: 'training-item', addButton: 'add-training',
      fields: [
        ['.training-name', 'name'], ['.training-provider', 'provider'],
        ['.training-start', 'start'], ['.training-end', 'end'],
        ['.training-description', 'description']
      ]
    },
    referees: {
      container: 'referee-container', itemClass: 'referee-item', addButton: 'add-referee',
      fields: [
        ['.referee-name', 'name'], ['.referee-title', 'title'],
        ['.referee-organization', 'organization'], ['.referee-relationship', 'relationship'],
        ['.referee-phone', 'phone'], ['.referee-email', 'email'], ['.referee-note', 'note']
      ]
    },
    customSections: {
      container: 'custom-section-container', itemClass: 'custom-section-item', addButton: 'add-custom-section',
      fields: [
        ['.custom-section-title', 'title'], ['.custom-section-content', 'content']
      ]
    }
  };
  // D15：三类条目的相关链接容器；项目仍走 D3 的独立图片/链接逻辑。
  var ENTRY_LINK_SELECTORS = {
    experience: '.experience-links',
    campus: '.campus-links',
    research: '.research-links'
  };

  var CHIP_CONFIGS = {
    skills: { container: 'skills-container', itemClass: 'skill-item', inputClass: 'skill-input', removeClass: 'remove-skill' },
    honors: { container: 'honors-container', itemClass: 'honor-item', inputClass: 'honor-input', removeClass: 'remove-honor' },
    certificates: { container: 'certificates-container', itemClass: 'cert-item', inputClass: 'cert-input', removeClass: 'remove-cert' },
    transitionSkills: { container: 'transition-skills-container', itemClass: 'transition-skill-item', inputClass: 'transition-skill-input', removeClass: 'remove-transition-skill' }
  };
  var SKILL_LEVEL_KEYS = { expert: true, proficient: true, familiar: true, basic: true };

  // E3 日期控件：所有日期仍写回原字段字符串，旧草稿、导出和排版层不需要迁移。
  var DATE_INPUT_SELECTORS = [
    '.education-start', '.education-end',
    '.experience-start', '.experience-end',
    '.project-start', '.project-end',
    '.campus-start', '.campus-end',
    '.research-start', '.research-end',
    '.training-start', '.training-end',
    '.qualification-valid-from', '.qualification-valid-until',
    '.paper-date', '.patent-date', '.copyright-date',
    '.cert-year', '.birth-date'
  ];
  var DATE_END_SELECTORS = {
    '.education-end': true,
    '.experience-end': true,
    '.project-end': true,
    '.campus-end': true,
    '.research-end': true,
    '.training-end': true
  };
  var VALIDATION_SECTIONS = [
    {
      selector: '.education-item',
      fields: { start: '.education-start', end: '.education-end', school: '.education-school', major: '.education-major' },
      identity: ['school', 'major'], range: ['start', 'end'], duplicateField: 'school'
    },
    {
      selector: '.experience-item',
      fields: { start: '.experience-start', end: '.experience-end', company: '.experience-company', position: '.experience-position' },
      identity: ['company', 'position'], range: ['start', 'end'], duplicateField: 'company', overlap: true
    },
    {
      selector: '.project-item',
      fields: { start: '.project-start', end: '.project-end', name: '.project-name', role: '.project-role' },
      identity: ['name'], range: ['start', 'end'], duplicateField: 'name'
    },
    {
      selector: '.campus-item',
      fields: { start: '.campus-start', end: '.campus-end', name: '.campus-name', role: '.campus-role' },
      identity: ['name', 'role'], range: ['start', 'end'], duplicateField: 'name'
    },
    {
      selector: '.research-item',
      fields: { start: '.research-start', end: '.research-end', name: '.research-name', kind: '.research-kind', organization: '.research-organization' },
      identity: ['kind', 'name', 'organization'], range: ['start', 'end'], duplicateField: 'name'
    },
    {
      selector: '.training-item',
      fields: { start: '.training-start', end: '.training-end', name: '.training-name', provider: '.training-provider' },
      identity: ['name', 'provider'], range: ['start', 'end'], duplicateField: 'name'
    },
    {
      selector: '.qualification-item',
      fields: { validFrom: '.qualification-valid-from', validUntil: '.qualification-valid-until', name: '.qualification-name', number: '.qualification-number', permanent: '.qualification-permanent' },
      identity: ['name', 'number'], range: ['validFrom', 'validUntil'], duplicateField: 'name', permanentField: 'permanent'
    },
    {
      selector: '.paper-item',
      fields: { title: '.paper-title', date: '.paper-date' },
      identity: ['title'], date: 'date', duplicateField: 'title'
    },
    {
      selector: '.patent-item',
      fields: { name: '.patent-name', number: '.patent-number', date: '.patent-date' },
      identity: ['name', 'number'], date: 'date', duplicateField: 'name'
    },
    {
      selector: '.copyright-item',
      fields: { name: '.copyright-name', number: '.copyright-number', date: '.copyright-date' },
      identity: ['name', 'number'], date: 'date', duplicateField: 'name'
    }
  ];


  var manuscripts = [];
  var activeId = null;
  var selectedCreateTemplate = null;
  var createOrigin = 'workspace';
  var createCoversStarted = false;
  var autoSave = false;
  var previewPages = [];
  var previewPageIndex = 0;
  var previewSeq = 0;
  var previewTimer = null;
  // 最近几次排版结果缓存（键含稿件/模板/语言/数据版本），切回看过的稿件时省掉一次重排
  var previewCache = new Map();
  var PREVIEW_CACHE_LIMIT = 4;
  var previewRenderInFlight = false;
  var previewRenderPending = false;
  var previewZoomScale = null;
  var previewFitScale = 1;
  var previewResetScrollPending = false;
  var locatingFromPreview = false;
  var formLocateTimer = null;
  var previewLocateTimer = null;
  var PREVIEW_ZOOM_STEPS = [
    0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1,
    1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2
  ];
  var PREVIEW_MAX_ZOOM = PREVIEW_ZOOM_STEPS[PREVIEW_ZOOM_STEPS.length - 1];
  var formDebounce = null;
  var validationTimer = null;
  var activeDateInput = null;
  var snapshotTimer = null;
  var toastTimer = null;
  var downloadSelection = new Set();
  var downloadBusy = false;
  var pdfSkippedImages = 0;
  var pdfFailures = [];
  var pdfRetryIds = [];
  var pdfLastOk = 0;
  var pdfPartial = false;
  var previewErrorState = null;
  var previewDisplayedId = null;
  var pendingImport = null;
  var confirmAction = null;
  var confirmCancelAction = null;
  var menuManuscriptId = null;
  var railSearchQuery = '';
  var railSort = 'manual';
  var RAIL_SORT_KEY = 'resumecraft.railSort';
  var RAIL_SORT_DIR_KEY = 'resumecraft.railSortDirs';
  var RAIL_SORT_VALUES = { manual: true, updated: true, name: true };
  var railSortDirs = { manual: 'asc', updated: 'desc', name: 'asc' };
  var lastTextWarnings = [];
  var lastQuantifyEntries = [];
  var textStatsDeferTimer = null;
  var writingGuideKey = '';
  var writingGuideTrigger = null;
  var lastJdAnalysis = null;
  function isRailSortValue(value) {
    return Object.prototype.hasOwnProperty.call(RAIL_SORT_VALUES, value);
  }
  var renameManuscriptId = null;
  var templateSwitchId = null;
  var templateSwitchTemplate = null;
  var templateSwitchSeq = 0;
  // 两个模板弹窗各自维护筛选状态：每次打开都回到「全部 / 全部」
  var createFilter = { industry: 'all', stage: 'all' };
  var switchFilter = { industry: 'all', stage: 'all' };
  var TEMPLATE_FILTER_INDUSTRIES = ['general', 'tech', 'finance', 'public', 'academic', 'medical', 'creative', 'skilled'];
  var TEMPLATE_FILTER_STAGES = ['campus', 'experienced', 'management', 'academic'];
  var templateCoverCache = {};
  // 当前稿件的板块顺序；空数组表示沿用模板设计顺序
  var currentSectionOrder = [];
  var orderDragKey = null;
  var entryDragState = null;
  var entryAutoScrollTimer = null;
  var entryDragLastY = 0;
  var entryAnnounceTimer = null;
  var chipDragState = null;
  var chipAutoScrollTimer = null;
  var chipDragLastY = 0;
  var historyByManuscript = {};
  var historyRecordTimer = null;
  var historyRecordId = '';
  var historyPending = false;
  var historyApplying = false;
  var HISTORY_LIMIT = 30;
  var prototypes = {};
  var resizeFrame = null;
  var I18N = window.ResumeI18n || null;
  var previewWarnings = [];

  // 动态文案统一走 i18n（t 取词条、localize 处理新建的表单条目等片段）
  function t(key, vars) { return I18N ? I18N.t(key, vars) : key; }
  function localize(root) { if (I18N) I18N.localize(root); }

  function $(id) { return document.getElementById(id); }
  function text(value) { return value == null ? '' : String(value).trim(); }
  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function nowIso() { return new Date().toISOString(); }
  function validIso(value) {
    var date = new Date(value);
    return isNaN(date.getTime()) ? '' : date.toISOString();
  }
  function uid() { return 'ms_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }
  // 打包文件按到秒命名，同一天多次下载不会互相覆盖。
  function timeStamp() {
    var d = new Date();
    return dateStamp() + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function formatClock(value) {
    var d = value ? new Date(value) : new Date();
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function formatTimeAgo(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return t('time.justNow');
    var diff = Date.now() - d.getTime();
    if (diff < 60 * 1000) return t('time.justNow');
    if (diff < 24 * 60 * 60 * 1000) return formatClock(value);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function activeManuscript() {
    for (var i = 0; i < manuscripts.length; i += 1) {
      if (manuscripts[i].id === activeId) return manuscripts[i];
    }
    return null;
  }
  function findManuscript(id) {
    for (var i = 0; i < manuscripts.length; i += 1) {
      if (manuscripts[i].id === id) return manuscripts[i];
    }
    return null;
  }
  function registry() { return window.templateRegistry || []; }
  function templateById(id) {
    var list = registry();
    for (var i = 0; i < list.length; i += 1) {
      if (String(list[i].id) === String(id)) return list[i];
    }
    return list[0] || null;
  }
  function templateName(id) {
    var tmpl = templateById(id);
    if (!tmpl) return t('template.none');
    return I18N ? I18N.templateName(tmpl.id, tmpl.name) : tmpl.name;
  }
  function templateColor(id) {
    var template = window.ResumeTemplates && window.ResumeTemplates[String(id)];
    return template && template.colors ? template.colors.main : '#165DFF';
  }

  // ---------- 模板行业 / 求职阶段筛选 ----------
  function templateTagLabel(kind, key) {
    return I18N && typeof I18N.templateMeta === 'function' ? I18N.templateMeta(kind, key) : '';
  }
  function templateFitLabels(tmpl) {
    var list = (tmpl && tmpl.industries) || [];
    return list.map(function(key) { return templateTagLabel('industry', key); }).filter(Boolean);
  }
  function templateStageLabels(tmpl) {
    var list = (tmpl && tmpl.stages) || [];
    return list.map(function(key) { return templateTagLabel('stage', key); }).filter(Boolean);
  }
  function templateMatchesFilter(tmpl, filter) {
    if (!tmpl) return true;
    var industries = tmpl.industries || [];
    var stages = tmpl.stages || [];
    if (filter.industry !== 'all' && industries.indexOf(filter.industry) === -1) return false;
    if (filter.stage !== 'all' && stages.indexOf(filter.stage) === -1) return false;
    return true;
  }
  // 卡片名字下的行业摘要；完整「行业 + 阶段」放 title，避免卡片信息过密
  function templateCardFitHtml(tmpl) {
    var industries = templateFitLabels(tmpl);
    if (!industries.length) return '';
    var stages = templateStageLabels(tmpl);
    var title = t('template.fitTitle', { industries: industries.join(' / '), stages: stages.join(' / ') });
    return '<div class="create-card-fit" title="' + escapeHtml(title) + '">' + escapeHtml(industries.join(' / ')) + '</div>';
  }
  // ---------- 模板能力标记（C5）----------
  // 徽章只放有区分度的能力：第一枚固定是结构（侧栏 / 单栏），第二枚取该模板最有辨识度的专属能力。
  // 照片、中英文、自动分页是 14 套通用能力，不占徽章位，统一放在 title 与弹窗说明里。
  function templateHighlightKey(tmpl) {
    var f = (tmpl && tmpl.features) || {};
    if (f.projectGallery) return 'gallery';
    if (f.paperNumbering) return 'numbering';
    if (f.sectionPriority === 'achievement') return 'achievement';
    var extra = f.sidebarExtra || [];
    if (extra.indexOf('skills') !== -1) return 'sidebarSkills';
    if (extra.indexOf('education') !== -1) return 'sidebarEducation';
    return '';
  }
  function templateCapabilityTitle(tmpl) {
    var f = (tmpl && tmpl.features) || {};
    var structure = templateTagLabel('capability', f.structure === 'sidebar' ? 'sidebar' : 'single');
    var order = templateTagLabel('order', f.sectionPriority || 'standard');
    var photo = templateTagLabel('photo', f.photoShape || '');
    return t('template.capabilityTitle', { structure: structure, order: order, photo: photo });
  }
  function templateCardTagSpansHtml(tmpl) {
    var f = (tmpl && tmpl.features) || {};
    var keys = [];
    if (f.structure) keys.push(f.structure === 'sidebar' ? 'sidebar' : 'single');
    var highlight = templateHighlightKey(tmpl);
    if (highlight) keys.push(highlight);
    return keys.map(function(key) {
      return '<span class="create-card-tag">' + escapeHtml(templateTagLabel('capability', key)) + '</span>';
    }).join('');
  }
  function templateCardTagsHtml(tmpl) {
    var spans = templateCardTagSpansHtml(tmpl);
    if (!spans) return '';
    return '<div class="create-card-tags" title="' + escapeHtml(templateCapabilityTitle(tmpl)) + '">' + spans + '</div>';
  }
  function templateFilterState(scope) {
    return scope === 'switch' ? switchFilter : createFilter;
  }
  function templateFilterElements(scope) {
    var isSwitch = scope === 'switch';
    return {
      box: $(isSwitch ? 'template-switch-filter' : 'create-template-filter'),
      grid: $(isSwitch ? 'template-switch-grid' : 'create-template-grid'),
      count: $(isSwitch ? 'template-switch-count' : 'create-template-count'),
      empty: $(isSwitch ? 'template-switch-empty' : 'create-template-empty')
    };
  }
  function renderTemplateFilterBar(scope) {
    var els = templateFilterElements(scope);
    if (!els.box) return;
    var state = templateFilterState(scope);
    var rows = [
      { kind: 'industry', label: t('template.filterIndustry'), keys: TEMPLATE_FILTER_INDUSTRIES },
      { kind: 'stage', label: t('template.filterStage'), keys: TEMPLATE_FILTER_STAGES }
    ];
    els.box.innerHTML = rows.map(function(row) {
      var chips = [{ key: 'all', label: t('template.filterAll') }];
      row.keys.forEach(function(key) {
        chips.push({ key: key, label: templateTagLabel(row.kind, key) });
      });
      return '<div class="template-filter-row">' +
        '<span class="template-filter-label">' + escapeHtml(row.label) + '</span>' +
        '<div class="template-filter-chips">' + chips.map(function(chip) {
          var active = state[row.kind] === chip.key;
          return '<button type="button" class="template-filter-chip' + (active ? ' is-active' : '') + '"' +
            ' data-filter-scope="' + scope + '" data-filter-kind="' + row.kind + '" data-filter-value="' + chip.key + '"' +
            ' aria-pressed="' + (active ? 'true' : 'false') + '">' + escapeHtml(chip.label) + '</button>';
        }).join('') + '</div></div>';
    }).join('');
  }
  function applyTemplateFilter(scope) {
    var els = templateFilterElements(scope);
    if (!els.grid) return;
    var state = templateFilterState(scope);
    var list = registry();
    var visible = [];
    els.grid.querySelectorAll('.create-card').forEach(function(card) {
      var tmpl = templateById(card.getAttribute('data-template'));
      var matched = templateMatchesFilter(tmpl, state);
      card.classList.toggle('is-filtered-out', !matched);
      if (matched) visible.push(String(card.getAttribute('data-template')));
    });
    if (els.count) {
      els.count.textContent = visible.length === list.length ? String(list.length) : visible.length + ' / ' + list.length;
    }
    if (els.empty) els.empty.classList.toggle('show', visible.length === 0);
    if (scope === 'switch') {
      // 筛选后选中项不可见时落到第一张可见卡，避免「选中了却看不见」
      if (visible.length && visible.indexOf(String(templateSwitchTemplate)) === -1) templateSwitchTemplate = visible[0];
      syncTemplateSwitchSelection();
    } else {
      if (visible.length && visible.indexOf(String(selectedCreateTemplate)) === -1) selectedCreateTemplate = visible[0];
      updateCreateSelection();
      updateCreateButton();
    }
  }
  function resetTemplateFilter(scope) {
    var state = templateFilterState(scope);
    state.industry = 'all';
    state.stage = 'all';
    renderTemplateFilterBar(scope);
    applyTemplateFilter(scope);
  }
  function updateTemplateCardMeta() {
    ['create-template-grid', 'template-switch-grid'].forEach(function(gridId) {
      var grid = $(gridId);
      if (!grid) return;
      grid.querySelectorAll('.create-card').forEach(function(card) {
        var tmpl = templateById(card.getAttribute('data-template'));
        if (!tmpl) return;
        var fit = card.querySelector('.create-card-fit');
        if (fit) {
          var industries = templateFitLabels(tmpl);
          var stages = templateStageLabels(tmpl);
          fit.textContent = industries.join(' / ');
          fit.setAttribute('title', t('template.fitTitle', {
            industries: industries.join(' / '),
            stages: stages.join(' / ')
          }));
        }
        var tags = card.querySelector('.create-card-tags');
        if (tags) {
          tags.innerHTML = templateCardTagSpansHtml(tmpl);
          tags.setAttribute('title', templateCapabilityTitle(tmpl));
        }
      });
    });
  }
  function refreshTemplateFilterCopy() {
    renderTemplateFilterBar('create');
    renderTemplateFilterBar('switch');
    updateTemplateCardMeta();
  }
  function blankResume() {
    return {
      display: {
        avatar: true,
        age: true,
        politicalStatus: true,
        civilService: true,
        sections: { qualifications: true, academic: true, research: true, transition: true, campus: true, honors: true, selfIntro: true, referees: true }
      },
      sectionOrder: [],
      style: normalizeStyleState(null),
      pagePlan: { mode: 'auto', fitScale: null },
      features: { skillStyle: '', dateStyle: '', experienceLayout: '' },
      fullname: '', age: '', politicalStatus: '',
      nativePlace: '', birthDate: '', ethnicity: '',
      phone: '', email: '', jobIntention: '',
      expectedCity: '', expectedSalary: '', availableFrom: '',
      address: '', website: '', academicHomepage: '', avatar: null, education: [], experience: [], projects: [],
      campus: [], research: [], papers: [], patents: [], copyrights: [], qualifications: [], languages: [], transitionSkills: [], trainings: [], careerGap: '', referees: [], customSections: [], skills: '', skillDetails: [], honors: '',
      certificates: '', certificateDetails: [], selfIntro: ''
    };
  }
  function createManuscript(name, templateId, data, jdText, jdKeywords, entryMode) {
    return {
      id: uid(),
      name: name,
      templateId: String(templateId),
      data: clone(data || blankResume()),
      jdText: jdText == null ? '' : String(jdText),
      jdKeywords: Array.isArray(jdKeywords) ? clone(jdKeywords) : null,
      entryMode: Boolean(entryMode),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      pageCount: null,
      pinned: false
    };
  }
  function isValidTemplateId(id) {
    return registry().some(function(t) { return String(t.id) === String(id); });
  }

  // ---------- 表单原型：保留现有 HTML 的全部字段结构 ----------
  function capturePrototypes() {
    prototypes.education = document.querySelector('.education-item').cloneNode(true);
    prototypes.experience = document.querySelector('.experience-item').cloneNode(true);
    prototypes.projects = document.querySelector('.project-item').cloneNode(true);
    prototypes.campus = document.querySelector('.campus-item').cloneNode(true);
    var researchItem = document.querySelector('.research-item');
    if (researchItem) prototypes.research = researchItem.cloneNode(true);
    prototypes.papers = document.querySelector('.paper-item').cloneNode(true);
    prototypes.patents = document.querySelector('.patent-item').cloneNode(true);
    prototypes.copyrights = document.querySelector('.copyright-item').cloneNode(true);
    prototypes.skills = document.querySelector('.skill-item').cloneNode(true);
    prototypes.honors = document.querySelector('.honor-item').cloneNode(true);
    prototypes.certificates = document.querySelector('.cert-item').cloneNode(true);
    var qualificationItem = document.querySelector('.qualification-item');
    if (qualificationItem) prototypes.qualifications = qualificationItem.cloneNode(true);
    var languageItem = document.querySelector('.language-item');
    if (languageItem) prototypes.languages = languageItem.cloneNode(true);
    var trainingItem = document.querySelector('.training-item');
    if (trainingItem) prototypes.trainings = trainingItem.cloneNode(true);
    var refereeItem = document.querySelector('.referee-item');
    if (refereeItem) prototypes.referees = refereeItem.cloneNode(true);
    var customSectionItem = document.querySelector('.custom-section-item');
    if (customSectionItem) prototypes.customSections = customSectionItem.cloneNode(true);
    var transitionSkillItem = document.querySelector('.transition-skill-item');
    if (transitionSkillItem) prototypes.transitionSkills = transitionSkillItem.cloneNode(true);
    var qualificationPrototype = $('qualification-prototype');
    if (qualificationPrototype) qualificationPrototype.remove();
    var languagePrototype = $('language-prototype');
    if (languagePrototype) languagePrototype.remove();
    var trainingPrototype = $('training-prototype');
    if (trainingPrototype) trainingPrototype.remove();
    var refereePrototype = $('referee-prototype');
    if (refereePrototype) refereePrototype.remove();
    var customSectionPrototype = $('custom-section-prototype');
    if (customSectionPrototype) customSectionPrototype.remove();
    var transitionSkillPrototype = $('transition-skill-prototype');
    if (transitionSkillPrototype) transitionSkillPrototype.remove();
    var researchPrototype = $('research-prototype');
    if (researchPrototype) researchPrototype.remove();
  }

  // ---------- 日期选择器（E3） ----------
  function isPresentValue(value) {
    return Boolean(window.ResumeValidation && window.ResumeValidation.isPresent(value));
  }

  function isEndDateInput(input) {
    if (!input) return false;
    return Object.keys(DATE_END_SELECTORS).some(function(selector) {
      return input.matches(selector);
    });
  }

  // 证书年份复用同一个年月浮层，但只展示年份；值仍写回 YYYY 字符串。
  function isYearOnlyDateInput(input) {
    return Boolean(input && input.getAttribute('data-date-mode') === 'year');
  }

  function syncDateInput(input) {
    if (!input || !input.matches('[data-date-input]')) return;
    var present = isPresentValue(input.value);
    input.classList.toggle('is-present', present);
    input.setAttribute('aria-expanded', activeDateInput === input ? 'true' : 'false');
  }

  function syncDateInputs(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-date-input]').forEach(syncDateInput);
  }

  function enhanceDateInputs(root) {
    var scope = root || document;
    DATE_INPUT_SELECTORS.forEach(function(selector) {
      scope.querySelectorAll(selector).forEach(function(input) {
        if (input.getAttribute('data-date-input') === '1') return;
        input.setAttribute('data-date-input', '1');
        input.readOnly = true;
        input.setAttribute('autocomplete', 'off');
        input.setAttribute('inputmode', 'none');
        input.setAttribute('aria-haspopup', 'dialog');
        input.setAttribute('aria-expanded', 'false');
        input.placeholder = t(isYearOnlyDateInput(input) ? 'date.yearPlaceholder' : 'date.placeholder');
        input.classList.add('date-input');

        var warning = document.createElement('p');
        warning.className = 'form-warning date-warning hidden';
        input.insertAdjacentElement('afterend', warning);
        syncDateInput(input);
      });
    });
  }

  function setDateInputValue(input, value, notify) {
    if (!input) return;
    input.value = value == null ? '' : String(value);
    var present = isPresentValue(input.value);
    input.classList.toggle('is-present', present);
    if (notify) {
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function ensureDateChoices() {
    var yearSelect = $('date-popover-year');
    var monthSelect = $('date-popover-month');
    if (!yearSelect || !monthSelect || yearSelect.options.length) return;
    var currentYear = new Date().getFullYear();
    yearSelect.innerHTML = '<option value="">年</option>';
    for (var year = currentYear + 10; year >= 1950; year -= 1) {
      var option = document.createElement('option');
      option.value = String(year);
      option.textContent = String(year);
      yearSelect.appendChild(option);
    }
    monthSelect.innerHTML = '<option value="">月</option>';
    for (var month = 1; month <= 12; month += 1) {
      var monthOption = document.createElement('option');
      monthOption.value = month < 10 ? '0' + month : String(month);
      monthOption.textContent = monthOption.value;
      monthSelect.appendChild(monthOption);
    }
    if (I18N) {
      I18N.localize(yearSelect);
      I18N.localize(monthSelect);
    }
    yearSelect.addEventListener('change', function() {
      monthSelect.disabled = !yearSelect.value;
      if (!yearSelect.value) monthSelect.value = '';
    });
  }

  function positionDatePopover(input) {
    var popover = $('date-popover');
    if (!popover || !input) return;
    var rect = input.getBoundingClientRect();
    var width = popover.offsetWidth || 226;
    var height = popover.offsetHeight || 145;
    var left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    var top = rect.bottom + 6;
    if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6);
    popover.style.left = left + 'px';
    popover.style.top = top + 'px';
  }

  function openDatePopover(input) {
    if (!input || !activeManuscript()) return;
    ensureDateChoices();
    var popover = $('date-popover');
    if (!popover) return;
    if (activeDateInput && activeDateInput !== input) activeDateInput.setAttribute('aria-expanded', 'false');
    activeDateInput = input;
    input.setAttribute('aria-expanded', 'true');
    var yearOnly = isYearOnlyDateInput(input);
    var parsed = window.ResumeValidation ? window.ResumeValidation.parseDate(input.value) : null;
    var yearSelect = $('date-popover-year');
    var monthSelect = $('date-popover-month');
    var fields = $('date-popover-fields');
    var title = $('date-popover-title');
    yearSelect.value = parsed && parsed.year ? String(parsed.year) : '';
    monthSelect.value = parsed && parsed.month ? (parsed.month < 10 ? '0' + parsed.month : String(parsed.month)) : '';
    monthSelect.disabled = yearOnly || !yearSelect.value;
    monthSelect.classList.toggle('hidden', yearOnly);
    if (fields) fields.classList.toggle('is-year-only', yearOnly);
    if (title) title.textContent = t(yearOnly ? 'date.yearTitle' : 'date.title');
    popover.setAttribute('aria-label', t(yearOnly ? 'date.yearTitle' : 'date.title'));
    var presentButton = $('date-popover-present');
    if (presentButton) {
      var canPresent = isEndDateInput(input);
      var isPresent = canPresent && isPresentValue(input.value);
      presentButton.classList.toggle('hidden', !canPresent);
      presentButton.disabled = !canPresent;
      presentButton.classList.toggle('is-active', isPresent);
      presentButton.setAttribute('aria-pressed', isPresent ? 'true' : 'false');
    }
    popover.classList.remove('hidden');
    positionDatePopover(input);
    yearSelect.focus();
  }

  function closeDatePopover() {
    var popover = $('date-popover');
    if (activeDateInput) activeDateInput.setAttribute('aria-expanded', 'false');
    activeDateInput = null;
    if (popover) popover.classList.add('hidden');
  }

  function bindDatePickerEvents() {
    ensureDateChoices();
    var formPanel = $('form-panel');
    if (formPanel) {
      formPanel.addEventListener('click', function(event) {
        var input = event.target.closest ? event.target.closest('[data-date-input]') : null;
        if (!input) return;
        event.preventDefault();
        openDatePopover(input);
      });
      formPanel.addEventListener('keydown', function(event) {
        var input = event.target.closest ? event.target.closest('[data-date-input]') : null;
        if (!input) return;
        if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
          event.preventDefault();
          openDatePopover(input);
        }
      });
    }

    var yearSelect = $('date-popover-year');
    var monthSelect = $('date-popover-month');
    var apply = $('date-popover-apply');
    var clear = $('date-popover-clear');
    var close = $('date-popover-close');
    var present = $('date-popover-present');
    if (present) {
      present.addEventListener('click', function() {
        if (!activeDateInput || !isEndDateInput(activeDateInput)) return;
        setDateInputValue(activeDateInput, isPresentValue(activeDateInput.value) ? '' : '至今', true);
        present.classList.toggle('is-active', isPresentValue(activeDateInput.value));
        present.setAttribute('aria-pressed', isPresentValue(activeDateInput.value) ? 'true' : 'false');
        closeDatePopover();
      });
    }
    if (apply) {
      apply.addEventListener('click', function() {
        if (!activeDateInput) return;
        var year = yearSelect.value;
        var month = monthSelect.value;
        var value = year ? (isYearOnlyDateInput(activeDateInput) ? year : year + (month ? '-' + month : '')) : '';
        setDateInputValue(activeDateInput, value, true);
        closeDatePopover();
      });
    }
    if (clear) {
      clear.addEventListener('click', function() {
        if (!activeDateInput) return;
        setDateInputValue(activeDateInput, '', true);
        closeDatePopover();
      });
    }
    if (close) close.addEventListener('click', closeDatePopover);
    var popover = $('date-popover');
    if (popover) {
      popover.addEventListener('click', function(event) { event.stopPropagation(); });
    }
    document.addEventListener('click', function(event) {
      if (!activeDateInput) return;
      if (popover && popover.contains(event.target)) return;
      if (event.target.closest && event.target.closest('[data-date-input]')) return;
      closeDatePopover();
    });
    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && activeDateInput) closeDatePopover();
    });
    var formScroll = $('form-scroll');
    if (formScroll) formScroll.addEventListener('scroll', closeDatePopover, { passive: true });
    window.addEventListener('resize', closeDatePopover);
  }

  function newEntry(kind, variant, decorate) {
    var config = ENTRY_CONFIGS[kind];
    var item = prototypes[kind].cloneNode(true);
    item.querySelectorAll('input, textarea').forEach(function(el) {
      if (el.type === 'checkbox') el.checked = false;
      else el.value = '';
    });
    item.querySelectorAll('select').forEach(function(el) { el.selectedIndex = 0; });
    if (kind === 'research') {
      var typeSelect = item.querySelector('.research-kind');
      if (typeSelect) typeSelect.value = variant === 'conference' ? 'conference' : 'grant';
    }
    // 切换稿件会批量重建条目；先挂 data-entry-kind，工具条延后一帧注入，
    // 避免几十张卡片在点击切换的同一帧里解析/翻译按钮，拖慢预览。
    item.classList.add('entry-card');
    item.setAttribute('data-entry-kind', kind);
    if (decorate !== false) decorateEntryCard(item, kind, false);
    bindEntryRemove(item, kind);
    if (kind === 'projects') bindProjectExtras(item);
    if (ENTRY_LINK_SELECTORS[kind]) bindEntryLinkExtras(item);
    if (kind === 'qualifications') bindQualificationExtras(item);
    syncDateInputs(item);
    localize(item);
    decorateWritingGuides(item);
    decorateFormAccessibility(item);
    syncA11yLabels(item);
    return item;
  }

  function bindEntryRemove(item, kind) {
    var button = item.querySelector('.remove-item');
    if (!button) return;
    button.addEventListener('click', function() {
      if (!confirm(t('form.deleteEntry'))) return;
      var container = item.parentElement;
      item.remove();
      syncEntryTools(container);
      onFormMutation();
    });
  }

  // ---------- 条目排序：拖动 / 上移下移 / 键盘 ----------
  function entryConfigForItem(item) {
    var kind = item && item.getAttribute ? item.getAttribute('data-entry-kind') : '';
    return kind && ENTRY_CONFIGS[kind] ? ENTRY_CONFIGS[kind] : null;
  }

  function entryItems(container, exclude) {
    if (!container) return [];
    return Array.prototype.filter.call(container.children, function(child) {
      return child !== exclude && child.nodeType === 1 && child.classList.contains('entry-card');
    });
  }

  // 条目没有统一标题栏，排序工具条由 JS 注入；newEntry 里调用，保证科研/资质原型也覆盖。
  function entryDisplayName(item, kind) {
    var selectors = {
      education: '.education-school', experience: '.experience-company', projects: '.project-name',
      campus: '.campus-name', research: '.research-name', papers: '.paper-title',
      patents: '.patent-name', copyrights: '.copyright-name', qualifications: '.qualification-name',
      languages: '.language-name', trainings: '.training-name', referees: '.referee-name',
      customSections: '.custom-section-title'
    };
    var input = selectors[kind] ? item.querySelector(selectors[kind]) : null;
    var value = input ? String(input.value || '').trim() : '';
    if (value) return value;
    var ordinal = item.querySelector('.entry-ordinal');
    return ordinal ? ordinal.textContent : '';
  }

  function syncEntryVisibility(item) {
    if (!item) return;
    var button = item.querySelector(':scope > .entry-tools > .entry-visibility');
    var hidden = item.classList.contains('is-entry-hidden');
    if (button) {
      var label = t(hidden ? 'form.entryShow' : 'form.entryHide');
      button.classList.toggle('is-active', hidden);
      button.setAttribute('aria-pressed', hidden ? 'true' : 'false');
      button.title = label;
      button.setAttribute('aria-label', label);
      button.textContent = t(hidden ? 'form.entryShowAction' : 'form.entryHideAction');
    }
    var tools = item.querySelector(':scope > .entry-tools');
    var badge = tools ? tools.querySelector('.entry-hidden-badge') : null;
    if (hidden && tools) {
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'entry-hidden-badge';
        badge.setAttribute('data-i18n-skip', '');
        badge.innerHTML = '<i class="fa fa-eye-slash" aria-hidden="true"></i><span></span>';
        if (button) tools.insertBefore(badge, button);
        else tools.appendChild(badge);
      }
      var text = badge.querySelector('span');
      if (text) text.textContent = t('form.entryHiddenBadge');
    } else if (badge) {
      badge.remove();
    }
  }

  function setEntryHidden(item, hidden) {
    if (!item) return;
    item.classList.toggle('is-entry-hidden', Boolean(hidden));
    item.removeAttribute('data-hidden-hint');
    syncEntryVisibility(item);
  }

  function syncAllEntryVisibilityCopy() {
    document.querySelectorAll('.entry-card').forEach(syncEntryVisibility);
  }

  function toggleEntryVisibility(item) {
    if (!item) return;
    var kind = item.getAttribute('data-entry-kind') || '';
    var name = entryDisplayName(item, kind);
    var hidden = !item.classList.contains('is-entry-hidden');
    setEntryHidden(item, hidden);
    syncEntryTools(item.parentElement);
    showToast(t(hidden ? 'toast.entryHidden' : 'toast.entryShown', { name: name || t('form.entryHiddenBadge') }));
    onFormMutation();
  }

  function ensureEntryVisibility(item) {
    var tools = item.querySelector(':scope > .entry-tools');
    if (!tools) return;
    var button = tools.querySelector('.entry-visibility');
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.className = 'entry-visibility';
      button.setAttribute('data-i18n-skip', '');
      tools.appendChild(button);
    }
    if (button.getAttribute('data-visibility-bound') !== '1') {
      button.setAttribute('data-visibility-bound', '1');
      button.addEventListener('click', function() { toggleEntryVisibility(item); });
    }
    syncEntryVisibility(item);
  }

  function decorateEntryCard(item, kind, translate) {
    if (!item || !kind) return;
    item.classList.add('entry-card');
    item.setAttribute('data-entry-kind', kind);
    var tools = item.querySelector(':scope > .entry-tools');
    if (!tools) {
      tools = document.createElement('div');
      tools.className = 'entry-tools';
      tools.innerHTML =
        '<button type="button" class="entry-drag-handle" draggable="true" title="拖动排序" aria-label="拖动排序" aria-keyshortcuts="ArrowUp ArrowDown"><i class="fa fa-bars" aria-hidden="true"></i></button>' +
        '<span class="entry-ordinal" aria-hidden="true"></span>' +
        '<button type="button" class="entry-move-up" title="上移" aria-label="上移"><i class="fa fa-chevron-up" aria-hidden="true"></i></button>' +
        '<button type="button" class="entry-move-down" title="下移" aria-label="下移"><i class="fa fa-chevron-down" aria-hidden="true"></i></button>';
      if (item.firstChild) item.insertBefore(tools, item.firstChild);
      else item.appendChild(tools);
      if (translate !== false) localize(tools);
    }
    ensureEntryVisibility(item);
  }

  function syncEntryTools(container) {
    if (!container) return;
    var items = entryItems(container);
    items.forEach(function(item, index) {
      var ordinal = item.querySelector('.entry-ordinal');
      if (ordinal) ordinal.textContent = String(index + 1);
      syncEntryVisibility(item);
      var up = item.querySelector('.entry-move-up');
      var down = item.querySelector('.entry-move-down');
      var handle = item.querySelector('.entry-drag-handle');
      if (up) up.disabled = index === 0;
      if (down) down.disabled = index === items.length - 1;
      if (handle) {
        handle.disabled = items.length < 2;
        handle.classList.toggle('is-disabled', items.length < 2);
      }
    });
  }

  // 批量载入稿件时把工具条注入推迟到下一帧；只入队，避免重复 rAF。
  var entryToolFrame = null;
  var entryToolContainers = [];
  function scheduleEntryTools(container) {
    if (!container) return;
    if (entryToolContainers.indexOf(container) === -1) entryToolContainers.push(container);
    if (entryToolFrame) return;
    entryToolFrame = requestAnimationFrame(function() {
      entryToolFrame = null;
      var containers = entryToolContainers.slice();
      entryToolContainers.length = 0;
      containers.forEach(function(box) {
        if (!box || !box.isConnected) return;
        Array.prototype.forEach.call(box.children, function(item) {
          if (!item.classList || !item.classList.contains('entry-card')) return;
          var kind = item.getAttribute('data-entry-kind');
          if (kind && !item.querySelector(':scope > .entry-tools')) decorateEntryCard(item, kind, true);
        });
        syncEntryTools(box);
      });
    });
  }

  function announceEntryOrder(position) {
    var live = $('entry-order-live');
    if (!live || !position) return;
    if (entryAnnounceTimer) clearTimeout(entryAnnounceTimer);
    live.textContent = '';
    entryAnnounceTimer = setTimeout(function() {
      live.textContent = t('entry.moved', { n: position });
      entryAnnounceTimer = null;
    }, 30);
  }

  function commitEntryOrder(item) {
    if (!activeManuscript() || !item) return;
    var container = item.parentElement;
    syncEntryTools(container);
    commitActive(true);
    setPreviewRendering(true);
    schedulePreview(true);
    scheduleValidation(true);
    if (item.scrollIntoView) {
      try { item.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (error) {}
    }
    var handle = item.querySelector('.entry-drag-handle');
    if (handle && !handle.disabled) {
      try { handle.focus({ preventScroll: true }); } catch (error) { handle.focus(); }
    }
    announceEntryOrder(entryItems(container).indexOf(item) + 1);
  }

  function moveEntry(item, direction) {
    if (!item || entryDragState) return false;
    var container = item.parentElement;
    if (!container || !entryConfigForItem(item)) return false;
    var items = entryItems(container);
    var index = items.indexOf(item);
    var targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return false;
    var reference = direction < 0 ? items[targetIndex] : (items[targetIndex + 1] || null);
    container.insertBefore(item, reference);
    commitEntryOrder(item);
    return true;
  }

  function startEntryAutoScroll() {
    if (entryAutoScrollTimer) clearInterval(entryAutoScrollTimer);
    entryAutoScrollTimer = setInterval(function() {
      if (!entryDragState) return;
      var scroller = $('form-scroll');
      if (!scroller) return;
      var rect = scroller.getBoundingClientRect();
      var edge = Math.min(84, Math.max(42, scroller.clientHeight * 0.18));
      var speed = 0;
      if (entryDragLastY < rect.top + edge && entryDragLastY > rect.top - 30) {
        speed = -Math.ceil((rect.top + edge - entryDragLastY) / edge * 14);
      } else if (entryDragLastY > rect.bottom - edge && entryDragLastY < rect.bottom + 30) {
        speed = Math.ceil((entryDragLastY - (rect.bottom - edge)) / edge * 14);
      }
      if (!speed) return;
      var before = scroller.scrollTop;
      scroller.scrollTop = before + speed;
      if (scroller.scrollTop !== before && entryDragState) {
        updateEntryDropLine(entryDragLastY);
      }
    }, 16);
  }

  function updateEntryDropLine(clientY) {
    var state = entryDragState;
    if (!state || !state.line) return;
    var items = entryItems(state.container, state.item);
    var placement = null;
    for (var i = 0; i < items.length; i += 1) {
      var rect = items[i].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        placement = items[i];
        break;
      }
    }
    if (placement) state.container.insertBefore(state.line, placement);
    else state.container.appendChild(state.line);
    state.line.classList.remove('hidden');
  }

  function finishEntryDrag(apply, focus) {
    var state = entryDragState;
    if (!state) return;
    entryDragState = null;
    if (entryAutoScrollTimer) {
      clearInterval(entryAutoScrollTimer);
      entryAutoScrollTimer = null;
    }
    if (state.line && state.line.parentElement) state.line.remove();
    state.item.classList.remove('is-dragging');
    syncEntryTools(state.container);
    if (apply) {
      commitEntryOrder(state.item);
    } else if (focus && state.handle && state.handle.isConnected) {
      try { state.handle.focus({ preventScroll: true }); } catch (error) { state.handle.focus(); }
    }
  }

  function cancelEntryDrag() {
    finishEntryDrag(false, false);
  }

  function bindEntryOrdering() {
    var formPanel = $('form-panel');
    if (!formPanel) return;

    formPanel.addEventListener('click', function(event) {
      var up = event.target.closest ? event.target.closest('.entry-move-up') : null;
      var down = event.target.closest ? event.target.closest('.entry-move-down') : null;
      var button = up || down;
      if (!button || button.disabled) return;
      var item = button.closest('.entry-card');
      if (!item) return;
      event.preventDefault();
      moveEntry(item, up ? -1 : 1);
    });

    formPanel.addEventListener('keydown', function(event) {
      var handle = event.target.closest ? event.target.closest('.entry-drag-handle') : null;
      if (!handle || handle.disabled) return;
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      moveEntry(handle.closest('.entry-card'), event.key === 'ArrowUp' ? -1 : 1);
    });

    formPanel.addEventListener('dragstart', function(event) {
      var handle = event.target.closest ? event.target.closest('.entry-drag-handle') : null;
      if (!handle || handle.disabled) return;
      var item = handle.closest('.entry-card');
      var container = item ? item.parentElement : null;
      if (!item || !container || !entryConfigForItem(item) || entryItems(container).length < 2) {
        event.preventDefault();
        return;
      }
      // 先把正在输入的内容落库，避免 260ms 防抖在拖拽中提交中间顺序。
      if (formDebounce) {
        clearTimeout(formDebounce);
        formDebounce = null;
      }
      closeDatePopover();
      commitActive(true);
      var line = document.createElement('div');
      line.className = 'entry-drop-line hidden';
      container.appendChild(line);
      entryDragState = {
        item: item,
        container: container,
        handle: handle,
        line: line
      };
      item.classList.add('is-dragging');
      entryDragLastY = event.clientY;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        try { event.dataTransfer.setData('text/plain', item.getAttribute('data-entry-kind') || 'entry'); } catch (error) {}
        try { event.dataTransfer.setDragImage(handle, 13, 11); } catch (error) {}
      }
      startEntryAutoScroll();
      updateEntryDropLine(event.clientY);
    });

    formPanel.addEventListener('dragover', function(event) {
      if (!entryDragState) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      entryDragLastY = event.clientY;
      updateEntryDropLine(event.clientY);
    });

    formPanel.addEventListener('drop', function(event) {
      if (!entryDragState) return;
      event.preventDefault();
      var state = entryDragState;
      if (state.line && state.line.parentElement === state.container) {
        state.container.insertBefore(state.item, state.line);
      }
      finishEntryDrag(true, true);
    });

    formPanel.addEventListener('dragend', function() {
      if (entryDragState) finishEntryDrag(false, true);
    });

    document.addEventListener('keydown', function(event) {
      if (event.key !== 'Escape' || !entryDragState) return;
      event.preventDefault();
      finishEntryDrag(false, true);
    });

    window.addEventListener('blur', function() {
      if (entryDragState) finishEntryDrag(false, false);
    });
  }

  function renderProjectImages(item, images) {
    var container = item.querySelector('.project-images');
    if (!container) return;
    var list = Array.isArray(images) ? images.filter(function(image) { return image && image.src; }) : [];
    container.innerHTML = list.map(function(image, index) {
      var caption = String(image.caption || '');
      return '<div class="project-image-thumb relative" style="width:96px;" data-index="' + index + '">' +
        '<div class="w-24 h-16 rounded-lg overflow-hidden border border-gray-200 bg-gray-100">' +
          '<img src="' + escapeHtml(image.src) + '" alt="' + t('form.projectImageAlt') + '" draggable="false" data-caption="' + escapeHtml(caption) + '" class="w-full h-full object-cover">' +
        '</div>' +
        '<button type="button" class="remove-project-image absolute flex items-center justify-center" aria-label="' + t('form.removeProjectImage') + '" style="top:-6px;right:-6px;width:18px;height:18px;border-radius:9999px;background:#111827;color:#fff;font-size:10px;">' +
          '<i class="fa fa-times"></i>' +
        '</button>' +
        (caption ? '<div class="mt-1 text-[10px] leading-3 text-gray-500" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;">' + escapeHtml(caption) + '</div>' : '') +
      '</div>';
    }).join('');
  }

  function readProjectImages(item) {
    var images = [];
    item.querySelectorAll('.project-image-thumb img').forEach(function(img) {
      var src = String(img.getAttribute('src') || '').trim();
      if (!src) return;
      images.push({ src: src, caption: String(img.getAttribute('data-caption') || '') });
    });
    return images;
  }

  function addProjectLinkRow(item, link) {
    var container = item.querySelector('.project-links');
    if (!container) return;
    var source = link || {};
    var row = document.createElement('div');
    row.className = 'project-link-row flex flex-col sm:flex-row gap-2';
    row.innerHTML =
      '<input type="text" class="project-link-label flex-1 min-w-0 px-3 py-1.5 border border-gray-300 rounded-lg form-input-focus transition-colors text-[13px]" placeholder="' + t('form.projectLinkLabelPlaceholder') + '" value="' + escapeHtml(source.label || '') + '">' +
      '<input type="text" class="project-link-url flex-[1.6] min-w-0 px-3 py-1.5 border border-gray-300 rounded-lg form-input-focus transition-colors text-[13px]" placeholder="https://..." value="' + escapeHtml(source.url || '') + '">' +
      '<button type="button" class="remove-project-link flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors" aria-label="' + t('form.removeProjectLink') + '">' +
        '<i class="fa fa-times text-[12px]"></i>' +
      '</button>';
    container.appendChild(row);
    localize(row);
  }

  function readProjectLinks(item) {
    var links = [];
    item.querySelectorAll('.project-link-row').forEach(function(row) {
      var label = String((row.querySelector('.project-link-label') || {}).value || '').trim();
      var url = String((row.querySelector('.project-link-url') || {}).value || '').trim();
      if (url) links.push({ label: label, url: url });
    });
    return links;
  }

  function fillProjectExtras(item, record) {
    var source = record || {};
    renderProjectImages(item, source.images);
    var container = item.querySelector('.project-links');
    if (!container) return;
    container.innerHTML = '';
    (Array.isArray(source.links) ? source.links : []).forEach(function(link) {
      addProjectLinkRow(item, link);
    });
  }

  function bindProjectExtras(item) {
    var addImage = item.querySelector('.project-add-image');
    var imageInput = item.querySelector('.project-images-input');
    var images = item.querySelector('.project-images');
    if (addImage && imageInput) {
      addImage.addEventListener('click', function() { imageInput.click(); });
      imageInput.addEventListener('change', function() {
        if (this.files && this.files.length) processProjectImages(item, this.files);
        this.value = '';
      });
    }
    if (images) {
      images.addEventListener('click', function(event) {
        var button = event.target.closest('.remove-project-image');
        if (!button) return;
        var thumb = button.closest('.project-image-thumb');
        if (!thumb) return;
        var all = readProjectImages(item);
        var index = Number(thumb.getAttribute('data-index'));
        if (isFinite(index)) all.splice(index, 1);
        renderProjectImages(item, all);
        onFormMutation();
      });
    }
    var addLink = item.querySelector('.project-add-link');
    var links = item.querySelector('.project-links');
    if (addLink) addLink.addEventListener('click', function() { addProjectLinkRow(item, {}); });
    if (links) {
      links.addEventListener('click', function(event) {
        var button = event.target.closest('.remove-project-link');
        if (!button) return;
        var row = button.closest('.project-link-row');
        if (row) row.remove();
        onFormMutation();
      });
    }
  }

  // ---------- D15：经历 / 校园 / 科研条目的相关链接 ----------
  function entryLinksContainer(item) {
    var kind = item && item.getAttribute ? item.getAttribute('data-entry-kind') : '';
    var selector = ENTRY_LINK_SELECTORS[kind];
    return selector && item ? item.querySelector(selector) : null;
  }

  function addEntryLinkRow(item, link) {
    var container = entryLinksContainer(item);
    if (!container) return;
    var source = link || {};
    var row = document.createElement('div');
    row.className = 'entry-link-row';
    row.innerHTML =
      '<input type="text" class="entry-link-label flex-1 min-w-0 px-3 py-1.5 border border-gray-300 rounded-lg form-input-focus transition-colors text-[13px]" aria-label="' + t('form.entryLinkLabel') + '" placeholder="' + t('form.projectLinkLabelPlaceholder') + '" value="' + escapeHtml(source.label || '') + '">' +
      '<input type="text" class="entry-link-url flex-[1.6] min-w-0 px-3 py-1.5 border border-gray-300 rounded-lg form-input-focus transition-colors text-[13px]" aria-label="' + t('form.entryLinkUrl') + '" placeholder="https://..." value="' + escapeHtml(source.url || '') + '">' +
      '<button type="button" class="remove-entry-link flex items-center justify-center text-gray-400 hover:text-red-500 transition-colors" aria-label="' + t('form.removeEntryLink') + '">' +
        '<i class="fa fa-times text-[12px]" aria-hidden="true"></i>' +
      '</button>';
    container.appendChild(row);
    updateEntryLinksSummary(item);
  }

  function readEntryLinks(item) {
    var container = entryLinksContainer(item);
    var links = [];
    if (!container) return links;
    container.querySelectorAll('.entry-link-row').forEach(function(row) {
      var label = String((row.querySelector('.entry-link-label') || {}).value || '').trim();
      var url = String((row.querySelector('.entry-link-url') || {}).value || '').trim();
      if (url) links.push({ label: label, url: url });
    });
    return links;
  }

  function entryLinkCount(item) {
    var container = entryLinksContainer(item);
    if (!container) return 0;
    var count = 0;
    container.querySelectorAll('.entry-link-row').forEach(function(row) {
      if (String((row.querySelector('.entry-link-url') || {}).value || '').trim()) count += 1;
    });
    return count;
  }

  function updateEntryLinksSummary(item) {
    if (!item) return;
    var summary = item.querySelector('.entry-links-summary');
    if (!summary) return;
    var count = entryLinkCount(item);
    summary.textContent = count ? t('form.entryLinksCount', { count: count }) : t('form.entryLinksEmpty');
  }

  function setEntryLinksOpen(item, open) {
    if (!item) return;
    var toggle = item.querySelector('.entry-links-toggle');
    var fields = item.querySelector('.entry-links-fields');
    if (!toggle || !fields) return;
    fields.classList.toggle('hidden', !open);
    toggle.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var caret = toggle.querySelector('.entry-links-caret');
    if (caret) caret.className = 'fa mr-1.5 entry-links-caret ' + (open ? 'fa-caret-down' : 'fa-caret-right');
  }

  function fillEntryLinks(item, record) {
    var container = entryLinksContainer(item);
    if (!container) return;
    container.innerHTML = '';
    var links = Array.isArray(record && record.links) ? record.links : [];
    links.forEach(function(link) { addEntryLinkRow(item, link); });
    updateEntryLinksSummary(item);
    setEntryLinksOpen(item, links.length > 0);
  }

  function bindEntryLinkExtras(item) {
    if (!entryLinksContainer(item)) return;
    var toggle = item.querySelector('.entry-links-toggle');
    var fields = item.querySelector('.entry-links-fields');
    var addLink = item.querySelector('.entry-add-link');
    var links = entryLinksContainer(item);
    if (toggle && fields) {
      toggle.addEventListener('click', function() {
        setEntryLinksOpen(item, fields.classList.contains('hidden'));
      });
    }
    if (addLink && links) {
      addLink.addEventListener('click', function() {
        addEntryLinkRow(item, {});
        var url = links.querySelector('.entry-link-row:last-child .entry-link-url');
        if (url) url.focus();
      });
    }
    if (links) {
      links.addEventListener('click', function(event) {
        var button = event.target.closest('.remove-entry-link');
        if (!button) return;
        var row = button.closest('.entry-link-row');
        if (row) row.remove();
        updateEntryLinksSummary(item);
        onFormMutation();
      });
      links.addEventListener('input', function(event) {
        if (event.target.closest('.entry-link-url')) updateEntryLinksSummary(item);
      });
    }
    updateEntryLinksSummary(item);
  }

  function refreshEntryLinkSummaries() {
    document.querySelectorAll('.experience-item, .campus-item, .research-item').forEach(function(item) {
      updateEntryLinksSummary(item);
      var container = entryLinksContainer(item);
      if (!container) return;
      container.querySelectorAll('.entry-link-row').forEach(function(row) {
        var label = row.querySelector('.entry-link-label');
        var url = row.querySelector('.entry-link-url');
        var remove = row.querySelector('.remove-entry-link');
        if (label) {
          label.setAttribute('aria-label', t('form.entryLinkLabel'));
          label.setAttribute('placeholder', t('form.projectLinkLabelPlaceholder'));
        }
        if (url) url.setAttribute('aria-label', t('form.entryLinkUrl'));
        if (remove) remove.setAttribute('aria-label', t('form.removeEntryLink'));
      });
    });
  }

  function compressProjectImage(file) {
    return new Promise(function(resolve, reject) {
      if (!/^image\//.test(file.type)) {
        reject(new Error(t('toast.imageOnly')));
        return;
      }
      if (file.size > PROJECT_IMAGE_MAX_BYTES) {
        reject(new Error(t('toast.projectImageTooLarge')));
        return;
      }
      var reader = new FileReader();
      reader.onerror = function() { reject(new Error(t('toast.projectImageReadFailed'))); };
      reader.onload = function() {
        var image = new Image();
        image.onerror = function() { reject(new Error(t('toast.projectImageReadFailed'))); };
        image.onload = function() {
          try {
            var edge = Math.max(image.width, image.height);
            var scale = edge > PROJECT_IMAGE_MAX_EDGE ? PROJECT_IMAGE_MAX_EDGE / edge : 1;
            var width = Math.max(1, Math.round(image.width * scale));
            var height = Math.max(1, Math.round(image.height * scale));
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var context = canvas.getContext('2d');
            context.fillStyle = '#FFFFFF';
            context.fillRect(0, 0, width, height);
            context.drawImage(image, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', 0.76));
          } catch (error) {
            reject(error);
          }
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  function processProjectImages(item, files) {
    var current = readProjectImages(item).length;
    var remaining = Math.max(0, PROJECT_IMAGE_LIMIT - current);
    var picked = Array.from(files).slice(0, remaining);
    if (files.length > remaining) showToast(t('toast.projectImageLimit', { n: PROJECT_IMAGE_LIMIT }), true);
    if (!picked.length) return;
    Promise.all(picked.map(function(file) {
      return compressProjectImage(file).catch(function(error) {
        showToast(error && error.message ? error.message : t('toast.projectImageProcessFailed'), true);
        return null;
      });
    })).then(function(results) {
      var images = readProjectImages(item);
      results.filter(Boolean).forEach(function(src) { images.push({ src: src, caption: '' }); });
      renderProjectImages(item, images);
      if (results.some(Boolean)) onFormMutation();
    });
  }

  function fillEntries(kind, records) {
    var config = ENTRY_CONFIGS[kind];
    var container = $(config.container);
    if (!container) return;
    container.innerHTML = '';
    if (writingGuideTrigger && !writingGuideTrigger.isConnected) closeWritingGuide(false);
    var list = Array.isArray(records) ? records : [];
    if (kind === 'qualifications') {
      list.forEach(function(record) {
        var item = newEntry(kind, undefined, false);
        config.fields.forEach(function(pair) {
          var input = item.querySelector(pair[0]);
          if (!input) return;
          var value = record && record[pair[1]];
          input.value = value === undefined || value === null ? '' : String(value);
        });
        var permanent = item.querySelector('.qualification-permanent');
        if (permanent) permanent.checked = Boolean(record && record.permanent);
        syncQualificationPermanent(item);
        syncDateInputs(item);
        setEntryHidden(item, record && record.hidden);
        container.appendChild(item);
      });
      scheduleEntryTools(container);
      return;
    }
    if (kind === 'research') {
      list.forEach(function(record) {
        var item = newEntry(kind, record && record.kind, false);
        config.fields.forEach(function(pair) {
          var input = item.querySelector(pair[0]);
          if (!input) return;
          var value = record && record[pair[1]];
          input.value = value === undefined || value === null ? '' : String(value);
        });
        fillEntryLinks(item, record);
        syncDateInputs(item);
        setEntryHidden(item, record && record.hidden);
        container.appendChild(item);
      });
      scheduleEntryTools(container);
      return;
    }
    if (!list.length) return;
    list.forEach(function(record) {
      var item = newEntry(kind, undefined, false);
      config.fields.forEach(function(pair) {
        var input = item.querySelector(pair[0]);
        if (!input) return;
        var value = record && record[pair[1]];
        input.value = value === undefined || value === null ? '' : String(value);
      });
      if (ENTRY_LINK_SELECTORS[kind]) fillEntryLinks(item, record);
      if (kind === 'projects') fillProjectExtras(item, record);
      if (kind === 'papers') {
        var corresponding = item.querySelector('.paper-corresponding');
        if (corresponding) corresponding.checked = record && record.corresponding === true;
      }
      syncDateInputs(item);
      setEntryHidden(item, record && record.hidden);
      container.appendChild(item);
    });
    if (kind === 'experience') updateAllManagementSummaries();
    scheduleEntryTools(container);
  }

  function readEntries(kind) {
    var config = ENTRY_CONFIGS[kind];
    var list = [];
    document.querySelectorAll('.' + config.itemClass).forEach(function(item) {
      var record = {};
      var hasValue = false;
      config.fields.forEach(function(pair) {
        var input = item.querySelector(pair[0]);
        var value = input ? String(input.value || '').trim() : '';
        record[pair[1]] = value;
        if (pair[1] !== 'kind' && value) hasValue = true;
      });
      if (kind === 'projects') {
        record.images = readProjectImages(item);
        record.links = readProjectLinks(item);
        if (record.images.length || record.links.length) hasValue = true;
      }
      if (ENTRY_LINK_SELECTORS[kind]) {
        record.links = readEntryLinks(item);
        if (record.links.length) hasValue = true;
      }
      if (kind === 'papers') {
        var corresponding = item.querySelector('.paper-corresponding');
        record.corresponding = Boolean(corresponding && corresponding.checked);
      }
      if (kind === 'qualifications') {
        var permanent = item.querySelector('.qualification-permanent');
        record.permanent = Boolean(permanent && permanent.checked);
        if (record.permanent) record.validUntil = '';
      }
      // D16：隐藏只作用于“实际投递”，空隐藏条目不进入数据；
      // 有内容时写 hidden:true，恢复显示则不再写字段，保持导出干净。
      if (hasValue && item.classList.contains('is-entry-hidden')) record.hidden = true;
      if (hasValue) list.push(record);
    });
    return list;
  }

  // ---------- 工作经历的管理幅度（团队 / 汇报 / 预算 / 营收） ----------
  var MANAGEMENT_SUMMARY_FIELDS = [
    ['.experience-team-size', 'management.summaryTeam'],
    ['.experience-reports-to', 'management.summaryReports'],
    ['.experience-budget', 'management.summaryBudget'],
    ['.experience-revenue', 'management.summaryRevenue']
  ];

  function managementSummaryText(item) {
    var parts = [];
    MANAGEMENT_SUMMARY_FIELDS.forEach(function(pair) {
      var input = item.querySelector(pair[0]);
      var value = input ? String(input.value || '').trim() : '';
      if (value) parts.push(t(pair[1], { value: value }));
    });
    return parts.join(' · ');
  }

  function updateManagementSummary(item) {
    if (!item) return;
    var toggle = item.querySelector('.management-toggle');
    var summary = item.querySelector('.management-summary');
    var fields = item.querySelector('.management-fields');
    if (!toggle || !summary || !fields) return;
    // 展开编辑时不重复显示摘要，收起后才用一行概览提示已填内容
    summary.textContent = fields.classList.contains('hidden') ? managementSummaryText(item) : '';
  }

  function updateAllManagementSummaries() {
    document.querySelectorAll('.experience-item').forEach(updateManagementSummary);
  }

  function bindManagementToggles() {
    var container = $('experience-container');
    if (!container) return;
    container.addEventListener('click', function(event) {
      var button = event.target.closest('.management-toggle');
      if (!button) return;
      var item = button.closest('.experience-item');
      var fields = item ? item.querySelector('.management-fields') : null;
      if (!fields) return;
      var willOpen = fields.classList.contains('hidden');
      fields.classList.toggle('hidden', !willOpen);
      button.classList.toggle('is-open', willOpen);
      button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
      updateManagementSummary(item);
    });
    container.addEventListener('input', function(event) {
      var item = event.target.closest('.experience-item');
      if (item && event.target.closest('.management-fields')) updateManagementSummary(item);
    });
  }

  // ---------- 执业资质 ----------
  function syncQualificationPermanent(item) {
    var permanent = item.querySelector('.qualification-permanent');
    var until = item.querySelector('.qualification-valid-until');
    if (!permanent || !until) return;
    until.disabled = Boolean(permanent.checked);
    until.classList.toggle('bg-gray-100', Boolean(permanent.checked));
  }

  function bindQualificationExtras(item) {
    var permanent = item.querySelector('.qualification-permanent');
    if (!permanent) return;
    syncQualificationPermanent(item);
    permanent.addEventListener('change', function() { syncQualificationPermanent(item); });
  }

  function bindEntryButtons() {
    Object.keys(ENTRY_CONFIGS).forEach(function(kind) {
      var button = $(ENTRY_CONFIGS[kind].addButton);
      if (!button) return;
      button.addEventListener('click', function() {
        var container = $(ENTRY_CONFIGS[kind].container);
        container.appendChild(newEntry(kind));
        syncEntryTools(container);
        onFormMutation();
      });
    });
    var conferenceButton = $('add-research-conference');
    if (conferenceButton) {
      conferenceButton.addEventListener('click', function() {
        var container = $('research-container');
        container.appendChild(newEntry('research', 'conference'));
        syncEntryTools(container);
        onFormMutation();
      });
    }
  }

  // ---------- 技能 / 荣誉 / 证书 ----------
  function chipConfigForItem(item) {
    var kind = item && item.getAttribute ? item.getAttribute('data-chip-kind') : '';
    return kind && CHIP_CONFIGS[kind] ? CHIP_CONFIGS[kind] : null;
  }

  function chipItems(kind, container, exclude) {
    var config = CHIP_CONFIGS[kind];
    var scope = container || (config ? $(config.container) : null);
    if (!config || !scope) return [];
    return Array.prototype.filter.call(scope.children, function(child) {
      return child !== exclude && child.nodeType === 1 && child.classList.contains(config.itemClass);
    });
  }

  // chip 行只有一个输入框，工具条保持更紧凑；手柄支持拖动和 ArrowUp/ArrowDown。
  function decorateChipItem(item, kind, translate) {
    if (!item || !kind || !CHIP_CONFIGS[kind]) return;
    item.classList.add('chip-item');
    item.setAttribute('data-chip-kind', kind);
    if (item.querySelector(':scope > .chip-tools')) return;
    var tools = document.createElement('div');
    tools.className = 'chip-tools';
    tools.innerHTML =
      '<button type="button" class="chip-drag-handle" draggable="true" title="拖动排序" aria-label="拖动排序" aria-keyshortcuts="ArrowUp ArrowDown"><i class="fa fa-bars" aria-hidden="true"></i></button>' +
      '<span class="chip-ordinal" aria-hidden="true"></span>' +
      '<button type="button" class="chip-move-up" title="上移" aria-label="上移"><i class="fa fa-chevron-up" aria-hidden="true"></i></button>' +
      '<button type="button" class="chip-move-down" title="下移" aria-label="下移"><i class="fa fa-chevron-down" aria-hidden="true"></i></button>';
    item.insertBefore(tools, item.firstChild);
    if (translate !== false) localize(tools);
    if (kind === 'skills') decorateSkillDetail(item);
    if (kind === 'certificates') decorateCertificateDetail(item);
  }

  // D2：技能详情默认收起，保留原来的紧凑 chip 列表；展开后才出现分类与熟练度。
  function updateSkillDetailState(item) {
    if (!item) return;
    var toggle = item.querySelector('.skill-detail-toggle');
    var category = item.querySelector('.skill-category');
    var level = item.querySelector('.skill-level');
    if (!toggle) return;
    var hasValue = Boolean(
      (category && String(category.value || '').trim()) ||
      (level && String(level.value || '').trim())
    );
    toggle.classList.toggle('has-value', hasValue);
  }

  function decorateSkillDetail(item) {
    if (!item || item.getAttribute('data-skill-detail-bound') === '1') return;
    var toggle = item.querySelector('.skill-detail-toggle');
    var panel = item.querySelector('.skill-detail');
    if (!toggle || !panel) return;
    item.setAttribute('data-skill-detail-bound', '1');
    toggle.addEventListener('click', function() {
      var opening = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !opening);
      toggle.classList.toggle('is-open', opening);
      toggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening) {
        var category = panel.querySelector('.skill-category');
        if (category) {
          try { category.focus({ preventScroll: true }); } catch (error) { category.focus(); }
        }
      }
    });
    ['input', 'change'].forEach(function(type) {
      panel.addEventListener(type, function() {
        updateSkillDetailState(item);
        onFormMutation();
      });
    });
    updateSkillDetailState(item);
  }

  function readSkillDetails() {
    var details = [];
    chipItems('skills').forEach(function(item) {
      var input = item.querySelector('.skill-input');
      var name = input ? String(input.value || '').trim() : '';
      if (!name) return;
      var category = item.querySelector('.skill-category');
      var level = item.querySelector('.skill-level');
      var levelValue = level ? String(level.value || '').trim() : '';
      details.push({
        name: name,
        category: category ? String(category.value || '').trim() : '',
        level: SKILL_LEVEL_KEYS[levelValue] ? levelValue : ''
      });
    });
    return details;
  }

  function applySkillDetails(details) {
    var list = Array.isArray(details) ? details : [];
    chipItems('skills').forEach(function(item, index) {
      var detail = list[index] && typeof list[index] === 'object' ? list[index] : {};
      var category = item.querySelector('.skill-category');
      var level = item.querySelector('.skill-level');
      if (category) category.value = detail.category || '';
      if (level) level.value = SKILL_LEVEL_KEYS[detail.level] ? detail.level : '';
      updateSkillDetailState(item);
    });
  }

  // 只导入/恢复了 skillDetails 而没有 skills 字符串时，仍能把技能填回表单。
  function skillTextForForm(data) {
    var value = text(data && data.skills);
    if (value) return value;
    if (Array.isArray(data && data.skillDetails)) {
      return data.skillDetails.map(function(detail) { return text(detail && detail.name); }).filter(Boolean).join(', ');
    }
    return '';
  }

  // D11：证书详情默认收起，证书名仍走原来的 chip；展开后才出现发证机构、编号与年份。
  function updateCertificateDetailState(item) {
    if (!item) return;
    var toggle = item.querySelector('.cert-detail-toggle');
    if (!toggle) return;
    var issuer = item.querySelector('.cert-issuer');
    var number = item.querySelector('.cert-number');
    var year = item.querySelector('.cert-year');
    toggle.classList.toggle('has-value', Boolean(
      (issuer && text(issuer.value)) ||
      (number && text(number.value)) ||
      (year && text(year.value))
    ));
  }

  function decorateCertificateDetail(item) {
    if (!item || item.getAttribute('data-cert-detail-bound') === '1') return;
    var toggle = item.querySelector('.cert-detail-toggle');
    var panel = item.querySelector('.cert-detail');
    if (!toggle || !panel) return;
    item.setAttribute('data-cert-detail-bound', '1');
    enhanceDateInputs(item);
    toggle.addEventListener('click', function() {
      var opening = panel.classList.contains('hidden');
      panel.classList.toggle('hidden', !opening);
      toggle.classList.toggle('is-open', opening);
      toggle.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening) {
        var issuer = panel.querySelector('.cert-issuer');
        if (issuer) {
          try { issuer.focus({ preventScroll: true }); } catch (error) { issuer.focus(); }
        }
      }
    });
    ['input', 'change'].forEach(function(type) {
      panel.addEventListener(type, function() {
        updateCertificateDetailState(item);
        onFormMutation();
      });
    });
    updateCertificateDetailState(item);
  }

  function readCertificateDetails() {
    var details = [];
    chipItems('certificates').forEach(function(item) {
      var input = item.querySelector('.cert-input');
      var name = input ? text(input.value) : '';
      if (!name) return;
      var issuer = item.querySelector('.cert-issuer');
      var number = item.querySelector('.cert-number');
      var year = item.querySelector('.cert-year');
      details.push({
        name: name,
        issuer: issuer ? text(issuer.value) : '',
        number: number ? text(number.value) : '',
        year: year ? text(year.value) : ''
      });
    });
    return details;
  }

  function applyCertificateDetails(details) {
    var list = Array.isArray(details) ? details : [];
    var pool = list.filter(function(detail) { return detail && typeof detail === 'object'; }).map(function(detail) { return Object.assign({}, detail); });
    chipItems('certificates').forEach(function(item, index) {
      var input = item.querySelector('.cert-input');
      var name = input ? text(input.value) : '';
      var detailIndex = -1;
      if (name) {
        detailIndex = pool.findIndex(function(detail) { return text(detail.name) === name; });
      }
      if (detailIndex < 0 && index < pool.length) detailIndex = index;
      var detail = detailIndex >= 0 ? pool.splice(detailIndex, 1)[0] : {};
      var issuer = item.querySelector('.cert-issuer');
      var number = item.querySelector('.cert-number');
      var year = item.querySelector('.cert-year');
      if (issuer) issuer.value = text(detail.issuer);
      if (number) number.value = text(detail.number);
      if (year) year.value = text(detail.year);
      updateCertificateDetailState(item);
    });
  }

  // 只有 certificateDetails、没有 certificates 字符串的导入稿，也能把证书名填回表单。
  function certificateTextForForm(data) {
    var value = text(data && data.certificates);
    if (value) return value;
    if (Array.isArray(data && data.certificateDetails)) {
      return data.certificateDetails.map(function(detail) { return text(detail && detail.name); }).filter(Boolean).join('\n');
    }
    return '';
  }

  function syncChipTools(kind) {
    var items = chipItems(kind);
    items.forEach(function(item, index) {
      var ordinal = item.querySelector('.chip-ordinal');
      if (ordinal) ordinal.textContent = String(index + 1);
      var up = item.querySelector('.chip-move-up');
      var down = item.querySelector('.chip-move-down');
      var handle = item.querySelector('.chip-drag-handle');
      if (up) up.disabled = index === 0;
      if (down) down.disabled = index === items.length - 1;
      if (handle) {
        handle.disabled = items.length < 2;
        handle.classList.toggle('is-disabled', items.length < 2);
      }
    });
  }

  function commitChipOrder(item, kind) {
    if (!activeManuscript() || !item) return;
    syncChipTools(kind);
    commitActive(true);
    setPreviewRendering(true);
    schedulePreview(true);
    if (item.scrollIntoView) {
      try { item.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (error) {}
    }
    var handle = item.querySelector('.chip-drag-handle');
    if (handle && !handle.disabled) {
      try { handle.focus({ preventScroll: true }); } catch (error) { handle.focus(); }
    }
    announceEntryOrder(chipItems(kind).indexOf(item) + 1);
  }

  function moveChip(item, kind, direction) {
    if (!item || chipDragState || entryDragState) return false;
    var items = chipItems(kind, item.parentElement);
    var index = items.indexOf(item);
    var targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= items.length) return false;
    var reference = direction < 0 ? items[targetIndex] : (items[targetIndex + 1] || null);
    item.parentElement.insertBefore(item, reference);
    commitChipOrder(item, kind);
    return true;
  }

  function updateChipDropLine(clientY) {
    var state = chipDragState;
    if (!state || !state.line) return;
    var items = chipItems(state.kind, state.container, state.item);
    var placement = null;
    for (var i = 0; i < items.length; i += 1) {
      var rect = items[i].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) {
        placement = items[i];
        break;
      }
    }
    if (placement) state.container.insertBefore(state.line, placement);
    else state.container.appendChild(state.line);
    state.line.classList.remove('hidden');
  }

  function startChipAutoScroll() {
    if (chipAutoScrollTimer) clearInterval(chipAutoScrollTimer);
    chipAutoScrollTimer = setInterval(function() {
      if (!chipDragState) return;
      var scroller = $('form-scroll');
      if (!scroller) return;
      var rect = scroller.getBoundingClientRect();
      var edge = Math.min(84, Math.max(42, scroller.clientHeight * 0.18));
      var speed = 0;
      if (chipDragLastY < rect.top + edge && chipDragLastY > rect.top - 30) {
        speed = -Math.ceil((rect.top + edge - chipDragLastY) / edge * 14);
      } else if (chipDragLastY > rect.bottom - edge && chipDragLastY < rect.bottom + 30) {
        speed = Math.ceil((chipDragLastY - (rect.bottom - edge)) / edge * 14);
      }
      if (!speed) return;
      var before = scroller.scrollTop;
      scroller.scrollTop = before + speed;
      if (scroller.scrollTop !== before && chipDragState) {
        updateChipDropLine(chipDragLastY);
      }
    }, 16);
  }

  function finishChipDrag(apply, focus) {
    var state = chipDragState;
    if (!state) return;
    chipDragState = null;
    if (chipAutoScrollTimer) {
      clearInterval(chipAutoScrollTimer);
      chipAutoScrollTimer = null;
    }
    if (state.line && state.line.parentElement) state.line.remove();
    state.item.classList.remove('is-dragging');
    syncChipTools(state.kind);
    if (apply) {
      commitChipOrder(state.item, state.kind);
    } else if (focus && state.handle && state.handle.isConnected) {
      try { state.handle.focus({ preventScroll: true }); } catch (error) { state.handle.focus(); }
    }
  }

  function cancelChipDrag() {
    finishChipDrag(false, false);
  }

  function bindChipOrdering() {
    var formPanel = $('form-panel');
    if (!formPanel) return;

    formPanel.addEventListener('click', function(event) {
      var up = event.target.closest ? event.target.closest('.chip-move-up') : null;
      var down = event.target.closest ? event.target.closest('.chip-move-down') : null;
      var button = up || down;
      if (!button || button.disabled) return;
      var item = button.closest('.chip-item');
      var config = item ? chipConfigForItem(item) : null;
      if (!item || !config) return;
      event.preventDefault();
      moveChip(item, item.getAttribute('data-chip-kind'), up ? -1 : 1);
    });

    formPanel.addEventListener('keydown', function(event) {
      var handle = event.target.closest ? event.target.closest('.chip-drag-handle') : null;
      if (!handle || handle.disabled) return;
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      var item = handle.closest('.chip-item');
      if (!item) return;
      event.preventDefault();
      moveChip(item, item.getAttribute('data-chip-kind'), event.key === 'ArrowUp' ? -1 : 1);
    });

    formPanel.addEventListener('dragstart', function(event) {
      var handle = event.target.closest ? event.target.closest('.chip-drag-handle') : null;
      if (!handle || handle.disabled || entryDragState || chipDragState) return;
      var item = handle.closest('.chip-item');
      var kind = item ? item.getAttribute('data-chip-kind') : '';
      var container = item ? item.parentElement : null;
      if (!item || !kind || !container || chipItems(kind, container).length < 2) {
        event.preventDefault();
        return;
      }
      if (formDebounce) {
        clearTimeout(formDebounce);
        formDebounce = null;
      }
      commitActive(true);
      var line = document.createElement('div');
      line.className = 'chip-drop-line hidden';
      container.appendChild(line);
      chipDragState = {
        item: item,
        kind: kind,
        container: container,
        handle: handle,
        line: line
      };
      item.classList.add('is-dragging');
      chipDragLastY = event.clientY;
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        try { event.dataTransfer.setData('text/plain', 'chip:' + kind); } catch (error) {}
        try { event.dataTransfer.setDragImage(handle, 10, 11); } catch (error) {}
      }
      startChipAutoScroll();
      updateChipDropLine(event.clientY);
    });

    formPanel.addEventListener('dragover', function(event) {
      if (!chipDragState) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      chipDragLastY = event.clientY;
      updateChipDropLine(event.clientY);
    });

    formPanel.addEventListener('drop', function(event) {
      if (!chipDragState) return;
      event.preventDefault();
      var state = chipDragState;
      if (state.line && state.line.parentElement === state.container) {
        state.container.insertBefore(state.item, state.line);
      }
      finishChipDrag(true, true);
    });

    formPanel.addEventListener('dragend', function() {
      if (chipDragState) finishChipDrag(false, true);
    });

    document.addEventListener('keydown', function(event) {
      if (event.key !== 'Escape' || !chipDragState) return;
      event.preventDefault();
      finishChipDrag(false, true);
    });

    window.addEventListener('blur', function() {
      if (chipDragState) finishChipDrag(false, false);
    });
  }

  function updateChipRemoveButtons(kind) {
    var config = CHIP_CONFIGS[kind];
    var items = document.querySelectorAll('.' + config.itemClass);
    items.forEach(function(item) {
      var button = item.querySelector('.' + config.removeClass);
      if (!button) return;
      button.classList.remove('hidden');
    });
  }

  function addChip(kind, value, batch) {
    var config = CHIP_CONFIGS[kind];
    var container = $(config.container);
    var item = prototypes[kind].cloneNode(true);
    var input = item.querySelector('.' + config.inputClass);
    input.value = value || '';
    var remove = item.querySelector('.' + config.removeClass);
    remove.addEventListener('click', function() {
      item.remove();
      updateChipRemoveButtons(kind);
      syncChipTools(kind);
      onFormMutation();
    });
    container.appendChild(item);
    decorateChipItem(item, kind, false);
    localize(item);
    decorateFormAccessibility(item);
    syncA11yLabels(item);
    if (!batch) {
      updateChipRemoveButtons(kind);
      syncChipTools(kind);
    }
  }

  function fillChips(kind, values, pattern) {
    var config = CHIP_CONFIGS[kind];
    var container = $(config.container);
    cancelChipDrag();
    container.innerHTML = '';
    var list = [];
    if (Array.isArray(values)) {
      list = values.map(function(v) { return String(v || '').trim(); }).filter(Boolean);
    } else if (typeof values === 'string' && values) {
      list = values.split(pattern).map(function(v) { return v.trim(); }).filter(Boolean);
    }
    if (!list.length) return;
    list.forEach(function(value) { addChip(kind, value, true); });
    updateChipRemoveButtons(kind);
    syncChipTools(kind);
  }

  function bindChipButtons() {
    $('add-skill').addEventListener('click', function() { addChip('skills', ''); onFormMutation(); });
    $('add-honor').addEventListener('click', function() { addChip('honors', ''); onFormMutation(); });
    $('add-cert').addEventListener('click', function() { addChip('certificates', ''); onFormMutation(); });
    var addTransitionSkill = $('add-transition-skill');
    if (addTransitionSkill) addTransitionSkill.addEventListener('click', function() { addChip('transitionSkills', ''); onFormMutation(); });
  }

  // ---------- 头像 ----------
  function setAvatar(src) {
    var container = $('avatar-preview-container');
    var preview = $('avatar-preview');
    var icon = container.querySelector('i');
    var hint = container.querySelector('span');
    if (typeof src === 'string' && src.trim()) {
      preview.src = src;
      preview.classList.remove('hidden');
      if (icon) icon.classList.add('hidden');
      if (hint) hint.classList.add('hidden');
    } else {
      preview.removeAttribute('src');
      preview.classList.add('hidden');
      if (icon) icon.classList.remove('hidden');
      if (hint) hint.classList.remove('hidden');
    }
  }

  function processAvatar(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) {
      showToast(t('toast.imageOnly'), true);
      return;
    }
    var reader = new FileReader();
    reader.onload = function() {
      var image = new Image();
      image.onload = function() {
        try {
          var size = Math.min(image.width, image.height);
          var canvas = document.createElement('canvas');
          canvas.width = 320;
          canvas.height = 320;
          var context = canvas.getContext('2d');
          context.fillStyle = '#FFFFFF';
          context.fillRect(0, 0, 320, 320);
          context.drawImage(
            image,
            (image.width - size) / 2,
            (image.height - size) / 2,
            size,
            size,
            0,
            0,
            320,
            320
          );
          setAvatar(canvas.toDataURL('image/jpeg', 0.82));
          commitActive(true);
          schedulePreview();
        } catch (error) {
          console.error('头像处理失败:', error);
          showToast(t('toast.avatarProcessFailed'), true);
        }
      };
      image.onerror = function() { showToast(t('toast.avatarUnreadable'), true); };
      image.src = String(reader.result);
    };
    reader.onloaderror = function() { showToast(t('toast.avatarLoadFailed'), true); };
    reader.readAsDataURL(file);
  }

  // ---------- 表单数据 ----------
  function fieldValue(id) {
    var el = $(id);
    return el ? String(el.value || '').trim() : '';
  }

  function setFieldValue(id, value) {
    var el = $(id);
    if (el) el.value = value === undefined || value === null ? '' : String(value);
  }

  function readChipValues(kind) {
    var values = [];
    document.querySelectorAll('.' + CHIP_CONFIGS[kind].inputClass).forEach(function(input) {
      var value = String(input.value || '').trim();
      if (value) values.push(value);
    });
    return values;
  }

  function readDisplaySettings() {
    var sections = {};
    DISPLAY_SECTION_KEYS.forEach(function(item) {
      var box = $(item.id);
      sections[item.key] = box ? box.checked : true;
    });
    return {
      avatar: $('display-avatar') ? $('display-avatar').checked : true,
      age: $('display-age') ? $('display-age').checked : true,
      politicalStatus: $('display-political') ? $('display-political').checked : true,
      civilService: $('display-civil-service') ? $('display-civil-service').checked : true,
      sections: sections
    };
  }

  function applyDisplaySettings(display) {
    var source = display || {};
    var sections = source.sections && typeof source.sections === 'object' ? source.sections : {};
    if ($('display-avatar')) $('display-avatar').checked = source.avatar !== false;
    if ($('display-age')) $('display-age').checked = source.age !== false;
    if ($('display-political')) $('display-political').checked = source.politicalStatus !== false;
    if ($('display-civil-service')) $('display-civil-service').checked = source.civilService !== false;
    DISPLAY_SECTION_KEYS.forEach(function(item) {
      var box = $(item.id);
      if (box) box.checked = sections[item.key] !== false;
    });
    updateDisplaySummary();
  }

  function updateDisplaySummary() {
    var settings = readDisplaySettings();
    var hidden = 0;
    if (!settings.avatar) hidden += 1;
    if (!settings.age) hidden += 1;
    if (!settings.politicalStatus) hidden += 1;
    if (!settings.civilService) hidden += 1;
    DISPLAY_SECTION_KEYS.forEach(function(item) {
      if (!settings.sections[item.key]) hidden += 1;
    });
    var summary = $('display-summary');
    if (summary) {
      summary.textContent = hidden
        ? t('display.hiddenCount', { n: hidden })
        : t('display.allShown');
    }
  }

  // ---------- 样式自定义：强调色 + 整页字号 ----------
  // 强调色只改章节标题/色带胶囊，默认（空值）时页面与旧版逐像素一致；
  // 字号用 zoom 缩放整页，物理尺寸不变，但会重新分页。
  var ACCENT_PRESETS = ['#2563EB', '#0F766E', '#B91C1C', '#7C3AED', '#C2410C', '#0369A1', '#4D7C0F'];
  var FONT_SCALE_MIN = 0.5;
  var FONT_SCALE_MAX = 1.5;
  var FONT_SCALE_STEP = 0.01;
  var FONT_ROLE_META = [
    { id: 'name', labelKey: 'font.role.name' },
    { id: 'heading', labelKey: 'font.role.heading' },
    { id: 'entry', labelKey: 'font.role.entry' },
    { id: 'subtitle', labelKey: 'font.role.subtitle' },
    { id: 'body', labelKey: 'font.role.body' }
  ];
  var FONT_PRESET_META = [
    { id: '', labelKey: 'font.preset.template' },
    { id: 'sans', labelKey: 'font.preset.sans' },
    { id: 'serif', labelKey: 'font.preset.serif' },
    { id: 'hei', labelKey: 'font.preset.hei' },
    { id: 'song', labelKey: 'font.preset.song' },
    { id: 'kai', labelKey: 'font.preset.kai' },
    { id: 'fangsong', labelKey: 'font.preset.fangsong' },
    { id: 'mono', labelKey: 'font.preset.mono' }
  ];
  var currentStyle = { accent: null, fontScale: 1, fonts: {} };
  var fontScaleTimer = null;
  // E1 页面目标：warn 只提示，fit 使用单独记录的 fitScale 排版；
  // 自动压缩只在用户点击「一页·压缩」时执行，且不低于 85% 可读下限。
  var FIT_SCALE_FLOOR = 0.85;
  var currentPagePlan = { mode: 'auto', fitScale: null };
  var pageFitInFlight = false;
  // 模板功能差异化：只有当前模板声明支持的能力才会出现在面板里
  var FEATURE_VALUES = { skillStyle: ['inline', 'columns'], dateStyle: ['dot', 'month'], experienceLayout: ['timeline'] };
  var currentFeatures = { skillStyle: '', dateStyle: '', experienceLayout: '' };

  function normalizeFeatureState(input) {
    var source = input && typeof input === 'object' ? input : {};
    var result = { skillStyle: '', dateStyle: '', experienceLayout: '' };
    Object.keys(FEATURE_VALUES).forEach(function(key) {
      var value = String(source[key] || '');
      if (FEATURE_VALUES[key].indexOf(value) !== -1) result[key] = value;
    });
    return result;
  }

  function readFeatureSettings() {
    return {
      skillStyle: currentFeatures.skillStyle,
      dateStyle: currentFeatures.dateStyle,
      experienceLayout: currentFeatures.experienceLayout
    };
  }

  function applyFeatureSettings(features) {
    currentFeatures = normalizeFeatureState(features);
    renderStylePanel();
  }

  function activeTemplateVariants() {
    var manuscript = activeManuscript();
    var template = manuscript && window.ResumeTemplates &&
      window.ResumeTemplates[String(manuscript.templateId)];
    return (template && template.features && template.features.variants) || {};
  }

  function variantOptionsHtml(key, options, current) {
    return '<div class="seg-group" role="group">' + options.map(function(option) {
      var value = option.value || '';
      return '<button class="seg-btn' + (value === (current || '') ? ' is-active' : '') + '" type="button"' +
        ' data-feature="' + key + '" data-value="' + value + '">' + option.label + '</button>';
    }).join('') + '</div>';
  }

  function renderVariantRows() {
    var wrap = $('variant-rows');
    if (!wrap) return;
    var variants = activeTemplateVariants();
    var rows = [];
    if (Array.isArray(variants.skillStyle) && variants.skillStyle.length) {
      var skillOptions = [{ value: '', label: t('variant.default') }].concat(variants.skillStyle.map(function(value) {
        return { value: value, label: value === 'inline' ? t('variant.inline') : t('variant.columns') };
      }));
      rows.push('<div class="variant-row"><span class="variant-name">' + t('variant.skill') + '</span>' +
        variantOptionsHtml('skillStyle', skillOptions, currentFeatures.skillStyle) + '</div>');
    }
    if (Array.isArray(variants.experienceLayout) && variants.experienceLayout.length) {
      var expOptions = [{ value: '', label: t('variant.default') }].concat(variants.experienceLayout.map(function(value) {
        return { value: value, label: t('variant.timeline') };
      }));
      rows.push('<div class="variant-row"><span class="variant-name">' + t('variant.experience') + '</span>' +
        variantOptionsHtml('experienceLayout', expOptions, currentFeatures.experienceLayout) + '</div>');
    }
    if (Array.isArray(variants.dateStyle) && variants.dateStyle.length) {
      var dateOptions = [{ value: '', label: t('variant.default') }].concat(variants.dateStyle.map(function(value) {
        return { value: value, label: value === 'dot' ? '2024.09' : t('variant.dateMonth') };
      }));
      rows.push('<div class="variant-row"><span class="variant-name">' + t('variant.date') + '</span>' +
        variantOptionsHtml('dateStyle', dateOptions, currentFeatures.dateStyle) + '</div>');
    }
    wrap.innerHTML = rows.join('');
    var empty = $('variant-empty');
    if (empty) empty.textContent = rows.length ? '' : t('variant.none');
    var field = $('variant-field');
    if (field) field.classList.toggle('hidden', rows.length === 0);
  }

  function setFeature(key, value) {
    var patch = {};
    patch[key] = value;
    currentFeatures = normalizeFeatureState(Object.assign({}, currentFeatures, patch));
    renderStylePanel();
    if (!activeManuscript()) return;
    commitActive(true);
    schedulePreview(true);
  }

  function normalizeFontState(input) {
    if (window.ResumeLayout && window.ResumeLayout.normalizeFonts) {
      return window.ResumeLayout.normalizeFonts(input);
    }
    var source = input && typeof input === 'object' ? input : {};
    var result = {};
    FONT_ROLE_META.forEach(function(role) { result[role.id] = ''; });
    return result;
  }

  function normalizeStyleState(input) {
    var source = input && typeof input === 'object' ? input : {};
    var accent = String(source.accent || '').trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(accent)) accent = null;
    var percent = Math.round(Number(source.fontScale) * 100);
    var scale = isFinite(percent) && percent >= FONT_SCALE_MIN * 100 && percent <= FONT_SCALE_MAX * 100 ? percent / 100 : 1;
    return { accent: accent, fontScale: scale, fonts: normalizeFontState(source.fonts) };
  }

  function normalizePagePlanState(input) {
    if (window.ResumeLayout && window.ResumeLayout.normalizePagePlan) {
      return window.ResumeLayout.normalizePagePlan(input);
    }
    return { mode: 'auto', fitScale: null };
  }

  function readPagePlan() {
    return normalizePagePlanState(currentPagePlan);
  }

  function applyPagePlan(plan) {
    currentPagePlan = normalizePagePlanState(plan);
    renderPagePlanUI();
  }

  // fit 模式只替换渲染用字号，不覆盖用户手动设置的字号；
  // 因此预览、PDF 和切稿都通过同一个 helper 取有效数据。
  function renderDataForScale(data, scale) {
    var next = Object.assign({}, data || {});
    next.style = Object.assign({}, (data && data.style) || {}, { fontScale: scale });
    return next;
  }

  function effectiveFontScale(data) {
    var plan = normalizePagePlanState(data && data.pagePlan);
    if (plan.mode === 'fit' && plan.fitScale) return plan.fitScale;
    return normalizeStyleState(data && data.style).fontScale;
  }

  function renderDataFor(data) {
    return renderDataForScale(data, effectiveFontScale(data));
  }

  function pagePlanTotal() {
    var manuscript = activeManuscript();
    var total = manuscript && manuscript.pageCount ? manuscript.pageCount : previewPages.length;
    return Math.max(Number(total) || 0, 1);
  }

  function renderPagePlanUI() {
    var options = $('page-plan-options');
    if (!options) return;
    var plan = normalizePagePlanState(currentPagePlan);
    var total = pagePlanTotal();
    var over = plan.mode !== 'auto' && total > 1;
    var within = plan.mode !== 'auto' && total <= 1;
    var labels = { auto: t('pagePlan.auto'), warn: t('pagePlan.warn'), fit: t('pagePlan.fit') };
    options.querySelectorAll('[data-page-plan]').forEach(function(button) {
      var mode = button.getAttribute('data-page-plan');
      var active = mode === plan.mode;
      button.textContent = labels[mode] || mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
      button.disabled = pageFitInFlight;
    });
    var state = $('page-plan-state');
    if (state) {
      if (pageFitInFlight) state.textContent = t('pagePlan.fitting');
      else if (plan.mode === 'auto') state.textContent = t('pagePlan.autoState');
      else state.textContent = t('pagePlan.targetState', { n: total, target: 1 });
    }
    var hint = $('page-plan-hint');
    if (hint) {
      var text = '';
      if (pageFitInFlight) {
        text = t('pagePlan.fitting');
      } else if (plan.mode === 'auto') {
        text = t('pagePlan.autoHint');
      } else if (plan.mode === 'fit' && plan.fitScale) {
        var percent = Math.round(plan.fitScale * 100);
        text = total > 1
          ? t('pagePlan.fitOver', { scale: percent, n: total })
          : t('pagePlan.fitOk', { scale: percent });
      } else {
        text = total > 1 ? t('pagePlan.over', { n: total }) : t('pagePlan.within');
      }
      hint.textContent = text;
      hint.classList.toggle('is-over', over);
      hint.classList.toggle('is-ok', within);
    }
    var badge = $('preview-page-badge');
    if (badge) {
      badge.classList.toggle('is-over-target', over);
      badge.classList.toggle('is-on-target', within);
      badge.textContent = plan.mode === 'auto'
        ? t('preview.pageBadge', { n: total })
        : t('pagePlan.badgeText', { n: total, target: 1 });
      badge.title = plan.mode === 'auto' ? '' : t('pagePlan.badgeTitle', { n: total, target: 1 });
    }
  }

  // 手动改字号时取消自动压缩，避免滑杆显示 100% 但版面仍按 88% 排版
  function clearPageFitForManualScale() {
    if (currentPagePlan.mode !== 'fit') return;
    currentPagePlan = normalizePagePlanState({ mode: 'warn', fitScale: null });
    renderPagePlanUI();
  }

  function setPagePlan(mode) {
    if (pageFitInFlight) return;
    if (mode === 'fit') {
      tryFitToPage();
      return;
    }
    currentPagePlan = normalizePagePlanState({ mode: mode, fitScale: null });
    renderPagePlanUI();
    if (!activeManuscript()) return;
    commitActive(true);
    schedulePreview(true);
  }

  async function tryFitToPage() {
    if (pageFitInFlight) return;
    var manuscript = activeManuscript();
    if (!manuscript) return;
    pageFitInFlight = true;
    renderPagePlanUI();
    try {
      // 先把当前表单落库，避免拿旧数据做压缩判断
      commitActive(true);
      manuscript = activeManuscript();
      var fitManuscriptId = manuscript.id;
      var fitVersion = manuscript.renderVersion || 0;
      var base = normalizeStyleState(currentStyle).fontScale;
      var upper = Math.round(base * 100);
      var lower = Math.round(Math.min(FIT_SCALE_FLOOR, base) * 100);
      var countAt = async function(percent) {
        var rendered = await window.ResumeLayout.renderResume({
          data: renderDataForScale(manuscript.data, percent / 100),
          templateId: manuscript.templateId,
          lang: resumeLang()
        });
        return rendered.pages.length;
      };
      // 让「正在压缩」先绘制出来，再开始多次测量
      await new Promise(function(resolve) { requestAnimationFrame(function() { resolve(); }); });
      var best = null;
      var upperCount = await countAt(upper);
      if (upperCount <= 1) {
        best = upper;
      } else {
        var lowerCount = await countAt(lower);
        if (lowerCount <= 1) {
          var lo = lower;
          var hi = upper;
          while (lo <= hi) {
            var mid = Math.floor((lo + hi) / 2);
            var count = await countAt(mid);
            if (count <= 1) {
              best = mid;
              lo = mid + 1;
            } else {
              hi = mid - 1;
            }
          }
        }
      }
      if (best !== null) {
        // 测量期间切稿或改内容会让结果失效，不能把 fitScale 写到别的稿上
        var current = activeManuscript();
        if (!current || current.id !== fitManuscriptId || (current.renderVersion || 0) !== fitVersion) {
          showToast(t('pagePlan.fitStale'));
          return;
        }
        if (best === upper) {
          // 本来就是 1 页：不记录无意义的压缩比例，回到「只提示」即可
          currentPagePlan = normalizePagePlanState({ mode: 'warn', fitScale: null });
          commitActive(true);
          schedulePreview(true);
          showToast(t('pagePlan.fitAlready'));
        } else {
          currentPagePlan = normalizePagePlanState({ mode: 'fit', fitScale: best / 100 });
          commitActive(true);
          schedulePreview(true);
          showToast(t('pagePlan.fitSuccess', { scale: best }));
        }
      } else {
        currentPagePlan = normalizePagePlanState({ mode: 'warn', fitScale: null });
        commitActive(true);
        schedulePreview(true);
        showToast(t('pagePlan.fitFailed', { min: lower }), true);
      }
    } catch (error) {
      console.error('页面目标压缩失败:', error);
      currentPagePlan = normalizePagePlanState({ mode: 'warn', fitScale: null });
      showToast(t('pagePlan.fitError'), true);
    } finally {
      pageFitInFlight = false;
      renderStylePanel();
    }
  }

  function fontScalePercent() {
    return Math.round(currentStyle.fontScale * 100);
  }

  function renderFontScaleUI() {
    var percent = fontScalePercent();
    var minPercent = Math.round(FONT_SCALE_MIN * 100);
    var maxPercent = Math.round(FONT_SCALE_MAX * 100);
    var range = $('font-scale-range');
    if (range) {
      range.min = String(minPercent);
      range.max = String(maxPercent);
      range.step = String(Math.round(FONT_SCALE_STEP * 100));
      range.value = String(percent);
      range.style.setProperty('--fill', (((percent - minPercent) / (maxPercent - minPercent)) * 100) + '%');
      range.setAttribute('aria-label', t('style.scaleAria', { n: percent }));
    }
    var value = $('font-scale-value');
    if (value) value.textContent = percent + '%';
    var minus = $('font-scale-minus');
    if (minus) {
      minus.disabled = percent <= minPercent;
      minus.title = t('style.decrease');
      minus.setAttribute('aria-label', t('style.decrease'));
    }
    var plus = $('font-scale-plus');
    if (plus) {
      plus.disabled = percent >= maxPercent;
      plus.title = t('style.increase');
      plus.setAttribute('aria-label', t('style.increase'));
    }
    var reset = $('font-scale-reset');
    if (reset) {
      reset.textContent = t('style.reset');
      reset.disabled = percent === 100;
    }
    var minLabel = $('font-scale-min-label');
    if (minLabel) minLabel.textContent = minPercent + '%';
    var maxLabel = $('font-scale-max-label');
    if (maxLabel) maxLabel.textContent = maxPercent + '%';
  }

  function cancelFontScaleCommit() {
    if (!fontScaleTimer) return;
    clearTimeout(fontScaleTimer);
    fontScaleTimer = null;
  }

  // 滑杆拖动时先即时更新百分比，停下来 160ms 再落库并重排，避免每个像素都触发一次整页测量
  function queueFontScale(value) {
    cancelFontScaleCommit();
    clearPageFitForManualScale();
    currentStyle = normalizeStyleState(Object.assign({}, currentStyle, { fontScale: value }));
    renderFontScaleUI();
    if (!activeManuscript()) return;
    fontScaleTimer = setTimeout(commitFontScale, 160);
  }

  function commitFontScale() {
    cancelFontScaleCommit();
    if (!activeManuscript()) return;
    commitActive(true);
    schedulePreview(true);
  }

  function stepFontScale(delta) {
    var percent = Math.round((currentStyle.fontScale + delta) * 100);
    percent = Math.max(FONT_SCALE_MIN * 100, Math.min(FONT_SCALE_MAX * 100, percent));
    setStyle({ fontScale: percent / 100 });
  }

  function readStyleSettings() {
    return {
      accent: currentStyle.accent || null,
      fontScale: currentStyle.fontScale,
      fonts: normalizeFontState(currentStyle.fonts)
    };
  }

  function applyStyleSettings(style) {
    cancelFontScaleCommit();
    currentStyle = normalizeStyleState(style);
    renderStylePanel();
  }

  function buildAccentSwatches() {
    var wrap = $('accent-swatches');
    if (!wrap || wrap.childElementCount) return;
    var options = [{ accent: '', label: t('style.templateDefault') }].concat(ACCENT_PRESETS.map(function(color) {
      return { accent: color, label: color };
    }));
    wrap.innerHTML = options.map(function(option) {
      return '<button type="button" class="accent-swatch' + (option.accent ? '' : ' is-default') + '"' +
        ' data-accent="' + option.accent + '" title="' + option.label + '" aria-label="' + option.label + '"' +
        (option.accent ? ' style="--swatch:' + option.accent + '"' : '') + '></button>';
    }).join('');
    wrap.addEventListener('click', function(event) {
      var target = event.target.closest('[data-accent]');
      if (!target) return;
      setStyle({ accent: target.getAttribute('data-accent') || '' });
    });
  }

  function renderStylePanel() {
    var wrap = $('accent-swatches');
    if (!wrap) return;
    wrap.querySelectorAll('[data-accent]').forEach(function(button) {
      var value = button.getAttribute('data-accent') || '';
      button.classList.toggle('is-active', value === (currentStyle.accent || ''));
    });
    var valueEl = $('accent-value');
    if (valueEl) valueEl.textContent = currentStyle.accent || t('style.templateDefault');
    var colorInput = $('accent-color-input');
    if (colorInput && currentStyle.accent) colorInput.value = currentStyle.accent.toLowerCase();
    renderFontScaleUI();
    renderFontPanel();
    renderPagePlanUI();
    renderVariantRows();
    updateStyleHint();
  }

  function updateStyleHint(total) {
    var hint = $('font-scale-hint');
    if (!hint) return;
    var count = Number(total);
    if (!count) {
      var manuscript = activeManuscript();
      count = (manuscript && manuscript.pageCount) || previewPages.length || 1;
    }
    hint.textContent = t('style.fontHint', { n: count });
  }

  function setStyle(patch) {
    cancelFontScaleCommit();
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'fontScale')) clearPageFitForManualScale();
    if (patch && Object.prototype.hasOwnProperty.call(patch, 'fonts')) clearPageFitForManualScale();
    currentStyle = normalizeStyleState(Object.assign({}, currentStyle, patch || {}));
    renderStylePanel();
    if (!activeManuscript()) return;
    commitActive(true);
    schedulePreview(true);
  }

  function closeStylePanel() {
    var popover = $('style-popover');
    var btn = $('style-settings-btn');
    if (!popover) return;
    if (fontScaleTimer) commitFontScale();
    popover.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function renderFontPanel() {
    var fonts = normalizeFontState(currentStyle.fonts);
    FONT_ROLE_META.forEach(function(role) {
      var select = $('font-role-' + role.id);
      if (!select) return;
      select.innerHTML = FONT_PRESET_META.map(function(preset) {
        return '<option value="' + preset.id + '">' + t(preset.labelKey) + '</option>';
      }).join('');
      select.value = fonts[role.id] || '';
    });
    var reset = $('font-reset');
    if (reset) {
      reset.disabled = FONT_ROLE_META.every(function(role) { return !fonts[role.id]; });
      reset.textContent = t('font.reset');
      reset.title = t('font.resetHint');
    }
  }

  function closeFontPanel() {
    var popover = $('font-popover');
    var btn = $('font-settings-btn');
    if (!popover) return;
    if (fontScaleTimer) commitFontScale();
    popover.classList.add('hidden');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  function bindFontPanel() {
    var btn = $('font-settings-btn');
    var popover = $('font-popover');
    if (!btn || !popover) return;
    btn.addEventListener('click', function(event) {
      event.stopPropagation();
      closeStylePanel();
      var open = popover.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (!open) renderFontPanel();
    });
    var close = $('font-popover-close');
    if (close) close.addEventListener('click', closeFontPanel);
    popover.addEventListener('click', function(event) { event.stopPropagation(); });
    document.addEventListener('click', function() {
      if (!popover.classList.contains('hidden')) closeFontPanel();
    });
    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && !popover.classList.contains('hidden')) closeFontPanel();
    });
    FONT_ROLE_META.forEach(function(role) {
      var select = $('font-role-' + role.id);
      if (!select) return;
      select.addEventListener('change', function() {
        var fonts = normalizeFontState(currentStyle.fonts);
        fonts[role.id] = this.value || '';
        setStyle({ fonts: fonts });
      });
    });
    var reset = $('font-reset');
    if (reset) reset.addEventListener('click', function() {
      setStyle({ fonts: normalizeFontState(null) });
    });
    renderFontPanel();
  }

  function bindStylePanel() {
    var btn = $('style-settings-btn');
    var popover = $('style-popover');
    if (!btn || !popover) return;
    buildAccentSwatches();
    btn.addEventListener('click', function(event) {
      event.stopPropagation();
      closeFontPanel();
      var open = popover.classList.toggle('hidden');
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (!open) {
        updateStyleHint();
        renderStylePanel();
      }
    });
    var close = $('style-popover-close');
    if (close) close.addEventListener('click', closeStylePanel);
    popover.addEventListener('click', function(event) { event.stopPropagation(); });
    document.addEventListener('click', function() {
      if (!popover.classList.contains('hidden')) closeStylePanel();
    });
    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && !popover.classList.contains('hidden')) closeStylePanel();
    });
    var colorInput = $('accent-color-input');
    if (colorInput) {
      colorInput.addEventListener('input', function() { setStyle({ accent: this.value }); });
    }
    var scaleRange = $('font-scale-range');
    if (scaleRange) {
      scaleRange.addEventListener('input', function() { queueFontScale(Number(this.value) / 100); });
      scaleRange.addEventListener('change', commitFontScale);
    }
    var scaleMinus = $('font-scale-minus');
    if (scaleMinus) scaleMinus.addEventListener('click', function() { stepFontScale(-FONT_SCALE_STEP); });
    var scalePlus = $('font-scale-plus');
    if (scalePlus) scalePlus.addEventListener('click', function() { stepFontScale(FONT_SCALE_STEP); });
    var scaleReset = $('font-scale-reset');
    if (scaleReset) scaleReset.addEventListener('click', function() { setStyle({ fontScale: 1 }); });
    var pagePlanOptions = $('page-plan-options');
    if (pagePlanOptions) {
      pagePlanOptions.addEventListener('click', function(event) {
        var target = event.target.closest('[data-page-plan]');
        if (!target || target.disabled) return;
        setPagePlan(target.getAttribute('data-page-plan'));
      });
    }
    var variantRows = $('variant-rows');
    if (variantRows) {
      variantRows.addEventListener('click', function(event) {
        var target = event.target.closest('[data-feature]');
        if (!target) return;
        setFeature(target.getAttribute('data-feature'), target.getAttribute('data-value') || '');
      });
    }
    bindFontPanel();
    renderStylePanel();
  }

  // ---------- 栏目顺序：拖动切换板块先后 ----------
  // 只重排内容板块；基本信息/联系方式固定在顶部，由模板自己决定侧栏与主栏归属
  function templateSectionIds(templateId) {
    var template = window.ResumeTemplates && window.ResumeTemplates[String(templateId)];
    var layout = (template && template.layout) || {};
    var ids = [];
    (layout.main || []).concat(layout.sidebar || []).forEach(function(id) {
      if (ids.indexOf(id) === -1) ids.push(id);
    });
    return ids.filter(function(id) { return SECTION_ORDER_KEYS.indexOf(id) !== -1; });
  }

  // 以当前模板的设计顺序作为起点，模板没声明的板块补在后面
  function seedSectionOrder(templateId) {
    var ids = templateSectionIds(templateId);
    SECTION_ORDER_KEYS.forEach(function(id) {
      if (ids.indexOf(id) === -1) ids.push(id);
    });
    return ids;
  }

  function effectiveSectionOrder() {
    if (currentSectionOrder.length) return currentSectionOrder.slice();
    var manuscript = activeManuscript();
    return seedSectionOrder(manuscript ? manuscript.templateId : '');
  }

  function updateOrderSummary() {
    var summary = $('order-summary');
    if (!summary) return;
    var custom = currentSectionOrder.length > 0;
    summary.textContent = t(custom ? 'order.custom' : 'order.default');
    summary.classList.toggle('is-custom', custom);
  }

  function renderSectionOrderPanel() {
    var list = $('order-list');
    if (!list) return;
    var manuscript = activeManuscript();
    var rendered = manuscript ? templateSectionIds(manuscript.templateId) : [];
    var html = '';
    effectiveSectionOrder().forEach(function(id, index) {
      var missing = rendered.length > 0 && rendered.indexOf(id) === -1;
      html += '<div class="order-item' + (missing ? ' is-missing' : '') + '" draggable="true" data-order-key="' + escapeHtml(id) + '">' +
        '<i class="fa fa-bars order-grip" aria-hidden="true"></i>' +
        '<span class="order-index">' + (index + 1) + '</span>' +
        '<span class="order-name">' + escapeHtml(t('section.' + id)) + '</span>' +
        (missing ? '<span class="order-note">' + escapeHtml(t('order.notRendered')) + '</span>' : '') +
        '</div>';
    });
    list.innerHTML = html;
    updateOrderSummary();
  }

  function toggleOrderPanel(force) {
    var button = $('order-settings-btn');
    var popover = $('order-popover');
    if (!button || !popover) return;
    var open = typeof force === 'boolean' ? force : popover.classList.contains('hidden');
    popover.classList.toggle('hidden', !open);
    button.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) renderSectionOrderPanel();
  }

  // 拖完后从 DOM 读回顺序：写进数据、刷新序号、提交并立刻重排预览
  function applySectionOrderFromDom() {
    var list = $('order-list');
    if (!list) return;
    var keys = Array.prototype.map.call(list.querySelectorAll('.order-item'), function(item) {
      return item.getAttribute('data-order-key');
    }).filter(Boolean);
    if (!keys.length) return;
    if (keys.join('|') === effectiveSectionOrder().join('|')) {
      updateOrderSummary();
      return;
    }
    currentSectionOrder = keys;
    Array.prototype.forEach.call(list.querySelectorAll('.order-index'), function(node, index) {
      node.textContent = String(index + 1);
    });
    commitActive(true);
    updateOrderSummary();
    schedulePreview(true);
  }

  function bindSectionOrderPanel() {
    var popover = $('order-popover');
    var list = $('order-list');
    if (!popover || !list) return;
    var button = $('order-settings-btn');
    if (button) {
      button.addEventListener('click', function() { toggleOrderPanel(); });
    }
    list.addEventListener('dragstart', function(event) {
      var item = event.target && event.target.closest ? event.target.closest('.order-item') : null;
      if (!item) return;
      orderDragKey = item.getAttribute('data-order-key');
      item.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        try { event.dataTransfer.setData('text/plain', orderDragKey); } catch (err) {}
      }
    });
    list.addEventListener('dragover', function(event) {
      if (!orderDragKey) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      var dragging = list.querySelector('.order-item.is-dragging');
      var over = event.target && event.target.closest ? event.target.closest('.order-item') : null;
      if (!dragging || !over || over === dragging) return;
      var rect = over.getBoundingClientRect();
      var placeAfter = event.clientY > rect.top + rect.height / 2;
      list.insertBefore(dragging, placeAfter ? over.nextSibling : over);
    });
    list.addEventListener('drop', function(event) {
      if (orderDragKey) event.preventDefault();
    });
    list.addEventListener('dragend', function() {
      var dragging = list.querySelector('.order-item.is-dragging');
      if (dragging) dragging.classList.remove('is-dragging');
      if (!orderDragKey) return;
      orderDragKey = null;
      applySectionOrderFromDom();
    });
    var reset = $('order-reset-btn');
    if (reset) {
      reset.addEventListener('click', function() {
        currentSectionOrder = [];
        renderSectionOrderPanel();
        commitActive(true);
        schedulePreview(true);
      });
    }
  }

  function collectFormData() {
    var data = {
      display: readDisplaySettings(),
      sectionOrder: currentSectionOrder.slice(),
      style: readStyleSettings(),
      pagePlan: readPagePlan(),
      features: readFeatureSettings(),
      fullname: fieldValue('fullname'),
      age: fieldValue('age'),
      politicalStatus: fieldValue('political-status'),
      nativePlace: fieldValue('native-place'),
      birthDate: fieldValue('birth-date'),
      ethnicity: fieldValue('ethnicity'),
      phone: fieldValue('phone'),
      email: fieldValue('email'),
      jobIntention: fieldValue('job-intention'),
      expectedCity: fieldValue('expected-city'),
      expectedSalary: fieldValue('expected-salary'),
      availableFrom: fieldValue('available-from'),
      address: fieldValue('address'),
      website: fieldValue('website'),
      academicHomepage: fieldValue('academic-homepage'),
      avatar: $('avatar-preview').classList.contains('hidden') ? null : $('avatar-preview').getAttribute('src'),
      education: readEntries('education'),
      experience: readEntries('experience'),
      projects: readEntries('projects'),
      campus: readEntries('campus'),
      research: readEntries('research'),
      papers: readEntries('papers'),
      patents: readEntries('patents'),
      copyrights: readEntries('copyrights'),
      qualifications: readEntries('qualifications'),
      languages: readEntries('languages'),
      transitionSkills: readChipValues('transitionSkills'),
      trainings: readEntries('trainings'),
      careerGap: fieldValue('career-gap'),
      referees: readEntries('referees'),
      customSections: readEntries('customSections'),
      skills: readChipValues('skills').join(', '),
      skillDetails: readSkillDetails(),
      honors: readChipValues('honors').join('\n'),
      certificates: readChipValues('certificates').join('\n'),
      certificateDetails: readCertificateDetails(),
      selfIntro: fieldValue('self-intro')
    };
    return data;
  }

  function commitActive(silent) {
    var manuscript = activeManuscript();
    if (!manuscript) return null;
    var next = collectFormData();
    var fingerprint = dataFingerprint(next);
    var changed = manuscript.fingerprint !== fingerprint;
    if (changed) {
      manuscript.data = next;
      manuscript.fingerprint = fingerprint;
      manuscript.renderVersion = (manuscript.renderVersion || 0) + 1;
    }
    manuscript.updatedAt = nowIso();
    updateActiveMeta(manuscript);
    if (autoSave) scheduleSnapshot();
    if (changed) scheduleHistoryRecord();
    if (!silent) setSaveState(autoSave ? t('save.saving') : t('save.sessionOnly'));
    return manuscript;
  }

  // 用内容指纹判断数据是否真的变了：头像/项目配图可能很大，只取长度与前缀参与比较
  function dataFingerprint(data) {
    var copy = Object.assign({}, data || {});
    var avatar = copy.avatar;
    copy.avatar = avatar ? String(avatar.length) + ':' + String(avatar).slice(0, 24) : '';
    if (Array.isArray(copy.projects)) {
      copy.projects = copy.projects.map(function(project) {
        var item = Object.assign({}, project || {});
        item.images = (Array.isArray(project && project.images) ? project.images : []).map(function(image) {
          var src = String((image && image.src) || '');
          return {
            src: src ? String(src.length) + ':' + src.slice(0, 24) : '',
            caption: (image && image.caption) || ''
          };
        });
        return item;
      });
    }
    return JSON.stringify(copy);
  }

  function historyEntryFor(manuscript) {
    var data = clone((manuscript && manuscript.data) || {});
    return { data: data, fingerprint: dataFingerprint(data) };
  }

  function needsHistoryNormalization(data) {
    if (!data) return true;
    if (data.features == null || data.pagePlan == null || data.style == null || data.display == null) return true;
    if (!Array.isArray(data.sectionOrder)) return true;
    if (!Array.isArray(data.skillDetails)) return true;
    if (!Array.isArray(data.certificateDetails)) return true;
    if (!Array.isArray(data.transitionSkills)) return true;
    if (!Array.isArray(data.trainings)) return true;
    if (!Array.isArray(data.referees)) return true;
    if (!Array.isArray(data.customSections)) return true;
    return ['education', 'experience', 'projects', 'campus', 'research', 'papers', 'patents', 'copyrights', 'qualifications', 'languages', 'trainings', 'referees', 'customSections'].some(function(key) {
      return !Array.isArray(data[key]);
    });
  }

  function historyState(manuscript) {
    var state = historyByManuscript[manuscript.id];
    if (!state || !state.entries || !state.entries.length) {
      state = { entries: [historyEntryFor(manuscript)], index: 0 };
      historyByManuscript[manuscript.id] = state;
    }
    return state;
  }

  function ensureHistory(manuscript) {
    var state = historyState(manuscript);
    var entry = historyEntryFor(manuscript);
    var current = state.entries[state.index];
    if (!current || current.fingerprint !== entry.fingerprint) {
      state.entries = [entry];
      state.index = 0;
    }
    historyPending = false;
    updateHistoryButtons();
    return state;
  }

  function scheduleHistoryRecord() {
    if (historyApplying || !activeManuscript()) return;
    historyRecordId = activeId;
    historyPending = true;
    if (historyRecordTimer) clearTimeout(historyRecordTimer);
    historyRecordTimer = setTimeout(function() {
      var id = historyRecordId;
      historyRecordTimer = null;
      historyRecordId = '';
      recordHistoryNow(id);
    }, 360);
    updateHistoryButtons();
  }

  function recordHistoryNow(id) {
    if (historyApplying) return;
    var manuscript = findManuscript(id || activeId);
    if (!manuscript) return;
    var state = historyState(manuscript);
    var entry = historyEntryFor(manuscript);
    var current = state.entries[state.index];
    if (!current || current.fingerprint !== entry.fingerprint) {
      state.entries = state.entries.slice(0, state.index + 1);
      state.entries.push(entry);
      if (state.entries.length > HISTORY_LIMIT) state.entries.shift();
      state.index = state.entries.length - 1;
    }
    if (manuscript.id === activeId) historyPending = false;
    updateHistoryButtons();
  }

  function flushHistoryRecord() {
    var id = historyRecordId || activeId;
    if (historyRecordTimer) {
      clearTimeout(historyRecordTimer);
      historyRecordTimer = null;
      historyRecordId = '';
    }
    if (historyPending) recordHistoryNow(id);
  }

  function updateHistoryButtons() {
    var undoBtn = $('undo-btn');
    var redoBtn = $('redo-btn');
    if (!undoBtn && !redoBtn) return;
    var state = activeId ? historyByManuscript[activeId] : null;
    var canUndo = Boolean(state && state.index > 0);
    var canRedo = Boolean(state && state.index < state.entries.length - 1 && !historyPending);
    if (state && historyPending && historyRecordId === activeId) canUndo = true;
    if (undoBtn) undoBtn.disabled = historyApplying || !canUndo;
    if (redoBtn) redoBtn.disabled = historyApplying || !canRedo;
  }

  function restoreHistoryEntry(entry) {
    var manuscript = activeManuscript();
    if (!manuscript || !entry) return;
    var scroller = $('form-scroll');
    var scrollTop = scroller ? scroller.scrollTop : 0;
    var page = previewPageIndex;
    historyApplying = true;
    manuscript.data = clone(entry.data);
    manuscript.fingerprint = entry.fingerprint;
    manuscript.renderVersion = (manuscript.renderVersion || 0) + 1;
    manuscript.updatedAt = nowIso();
    applyManuscript(manuscript);
    if (scroller) scroller.scrollTop = scrollTop;
    previewPageIndex = page;
    previewResetScrollPending = false;
    historyApplying = false;
    historyPending = false;
    if (autoSave) scheduleSnapshot();
    setSaveState(autoSave ? t('save.autosave') : t('save.sessionOnly'));
    updateActiveMeta(manuscript);
    updateHistoryButtons();
    schedulePreview(true);
  }

  function undo() {
    if (historyApplying || !activeManuscript()) return false;
    if (formDebounce) {
      clearTimeout(formDebounce);
      formDebounce = null;
    }
    commitActive(true);
    flushHistoryRecord();
    var state = ensureHistory(activeManuscript());
    if (state.index <= 0) {
      updateHistoryButtons();
      return false;
    }
    state.index -= 1;
    restoreHistoryEntry(state.entries[state.index]);
    showToast(t('history.undone'));
    return true;
  }

  function redo() {
    if (historyApplying || !activeManuscript()) return false;
    if (formDebounce) {
      clearTimeout(formDebounce);
      formDebounce = null;
    }
    commitActive(true);
    flushHistoryRecord();
    var state = ensureHistory(activeManuscript());
    if (state.index >= state.entries.length - 1) {
      updateHistoryButtons();
      return false;
    }
    state.index += 1;
    restoreHistoryEntry(state.entries[state.index]);
    showToast(t('history.redone'));
    return true;
  }

  function resetValidation() {
    document.querySelectorAll('.error-message').forEach(function(el) { el.classList.add('hidden'); });
    document.querySelectorAll('.form-input-error').forEach(function(el) { el.classList.remove('form-input-error'); });
    document.querySelectorAll('.form-warning').forEach(function(el) {
      el.classList.add('hidden');
      el.textContent = '';
    });
    var summary = $('form-validation-summary');
    if (summary) summary.classList.add('hidden');
    var summaryText = $('form-validation-text');
    if (summaryText) summaryText.textContent = '';
  }

  function scheduleValidation(immediate) {
    if (validationTimer) clearTimeout(validationTimer);
    if (immediate) {
      validationTimer = null;
      runValidation();
      return;
    }
    validationTimer = setTimeout(function() {
      validationTimer = null;
      runValidation();
    }, 160);
  }

  function readValidationRecord(item, config) {
    var record = {};
    Object.keys(config.fields).forEach(function(field) {
      var element = item.querySelector(config.fields[field]);
      if (!element) return;
      record[field] = element.type === 'checkbox' ? Boolean(element.checked) : String(element.value || '').trim();
    });
    return record;
  }

  function dateWarningFor(input) {
    if (!input || !input.parentElement) return null;
    var warning = input.parentElement.querySelector('.date-warning');
    if (!warning) {
      warning = document.createElement('p');
      warning.className = 'form-warning date-warning hidden';
      input.parentElement.appendChild(warning);
    }
    return warning;
  }

  function showDateWarning(input, message) {
    var warning = dateWarningFor(input);
    if (!warning) return;
    warning.textContent = warning.textContent ? warning.textContent + '；' + message : message;
    warning.classList.remove('hidden');
  }

  function showEntryWarning(item, message) {
    if (!item) return;
    var warning = item.querySelector('.entry-warning');
    if (!warning) {
      warning = document.createElement('p');
      warning.className = 'form-warning entry-warning';
      item.appendChild(warning);
    }
    warning.textContent = warning.textContent ? warning.textContent + '；' + message : message;
    warning.classList.remove('hidden');
  }

  function runValidation() {
    if (!activeManuscript() || !window.ResumeValidation) return;
    document.querySelectorAll('.form-warning').forEach(function(el) {
      el.classList.add('hidden');
      el.textContent = '';
    });
    var count = 0;
    VALIDATION_SECTIONS.forEach(function(config) {
      // D16：隐藏条目不进入实际投递，不参与重复/时间重叠校验。
      var items = Array.prototype.slice.call(document.querySelectorAll(config.selector)).filter(function(item) {
        return !item.classList.contains('is-entry-hidden');
      });
      var records = items.map(function(item) { return readValidationRecord(item, config); });
      var warnings = window.ResumeValidation.validateRecords(records, config);
      warnings.forEach(function(warning) {
        var item = items[warning.index];
        if (!item) return;
        if (warning.type === 'duplicate') {
          showEntryWarning(item, t('validation.duplicate', { n: warning.otherIndex + 1 }));
        } else if (warning.type === 'overlap') {
          showDateWarning(item.querySelector(config.fields[warning.field]), t('validation.overlap', { n: warning.otherIndex + 1 }));
        } else if (warning.type === 'rangeOrder') {
          showDateWarning(item.querySelector(config.fields[warning.field]), t('validation.rangeOrder'));
        }
        count += 1;
      });
    });
    var summary = $('form-validation-summary');
    var summaryText = $('form-validation-text');
    if (summary && summaryText) {
      summaryText.textContent = count ? t('validation.summary', { n: count }) : '';
      summary.classList.toggle('hidden', !count);
    }
  }

  // ---------- 字数统计与超长提示（E9） ----------
  function textStatsData() {
    var manuscript = activeManuscript();
    return manuscript && manuscript.data ? manuscript.data : {};
  }

  function renderTextStats() {
    if (!window.ResumeTextStats) return;
    var data = textStatsData();
    var stats = window.ResumeTextStats.countResume(data);
    var warnings = window.ResumeTextStats.longTextWarnings(data);
    var quantify = window.ResumeQuantify ? window.ResumeQuantify.analyze(data) : null;
    lastTextWarnings = warnings;
    lastQuantifyEntries = quantify ? quantify.entries.slice() : [];
    var countEl = $('text-stats-count');
    if (countEl) countEl.textContent = t(stats.total === 1 ? 'stats.charOne' : 'stats.chars', { n: stats.total });
    var warnEl = $('text-stats-warn');
    if (warnEl) {
      warnEl.textContent = String(warnings.length);
      warnEl.classList.toggle('hidden', !warnings.length);
    }
    var button = $('text-stats-btn');
    if (button) {
      var label = t('stats.title');
      if (warnings.length) label += ' · ' + t('stats.overCount', { n: warnings.length });
      if (quantify && quantify.missing) label += ' · ' + t('stats.quantifyCount', { n: quantify.missing });
      button.title = label;
      button.setAttribute('aria-label', label);
      button.classList.toggle('has-warning', warnings.length > 0);
    }
    renderLengthWarnings(warnings);
    renderQuantifyHints(quantify);
    var popover = $('text-stats-popover');
    if (popover && !popover.classList.contains('hidden')) renderTextStatsPopover(stats, warnings, quantify);
  }

  function deferTextStats() {
    if (textStatsDeferTimer) clearTimeout(textStatsDeferTimer);
    textStatsDeferTimer = setTimeout(function() {
      textStatsDeferTimer = null;
      renderTextStats();
    }, 140);
  }

  function renderLengthWarnings(warnings) {
    document.querySelectorAll('#form-panel .length-warning').forEach(function(el) { el.remove(); });
    warnings.forEach(function(warning) {
      var field = null;
      if (warning.kind === 'self') {
        field = document.querySelector(warning.selector);
      } else {
        field = document.querySelectorAll(warning.selector)[warning.index];
      }
      if (!field || !field.parentElement) return;
      var hint = document.createElement('p');
      hint.className = 'length-warning';
      hint.textContent = t('stats.over', { n: warning.length, limit: warning.limit });
      field.insertAdjacentElement('afterend', hint);
    });
  }

  function renderQuantifyHints(quantify) {
    document.querySelectorAll('#form-panel .quantify-hint').forEach(function(el) { el.remove(); });
    if (!quantify || !quantify.entries || !quantify.entries.length) return;
    quantify.entries.forEach(function(entry) {
      if (entry.quantified) return;
      var field = document.querySelectorAll(entry.selector)[entry.index];
      if (!field || !field.parentElement) return;
      // 描述已经超建议长度时只保留超长警告，避免「加数字」与「再删短」互相打架。
      if (field.nextElementSibling && field.nextElementSibling.classList.contains('length-warning')) return;
      var hint = document.createElement('p');
      hint.className = 'quantify-hint';
      var icon = document.createElement('i');
      icon.className = 'fa fa-bar-chart';
      icon.setAttribute('aria-hidden', 'true');
      var copy = document.createElement('span');
      copy.textContent = t('stats.quantifyHint');
      hint.appendChild(icon);
      hint.appendChild(copy);
      field.insertAdjacentElement('afterend', hint);
    });
  }

  function textStatsRow(label, value) {
    var row = document.createElement('div');
    row.className = 'text-stats-row';
    var name = document.createElement('span');
    name.textContent = label;
    var count = document.createElement('strong');
    count.textContent = String(value);
    row.appendChild(name);
    row.appendChild(count);
    return row;
  }

  function textStatsQuantifyBlock(quantify) {
    var block = document.createElement('div');
    block.className = 'text-stats-quantify';
    var head = document.createElement('div');
    head.className = 'text-stats-quantify-head';
    var label = document.createElement('span');
    label.textContent = t('stats.quantifyTitle');
    var count = document.createElement('strong');
    count.textContent = quantify && quantify.total
      ? t('stats.quantifySummary', { done: quantify.quantified, total: quantify.total })
      : '—';
    head.appendChild(label);
    head.appendChild(count);
    block.appendChild(head);

    var note = document.createElement('p');
    note.className = 'text-stats-quantify-note';
    note.textContent = t('stats.quantifyNote');
    block.appendChild(note);

    if (!quantify || !quantify.total) {
      var empty = document.createElement('p');
      empty.className = 'text-stats-quantify-empty';
      empty.textContent = t('stats.quantifyEmpty');
      block.appendChild(empty);
      return block;
    }
    if (!quantify.missing) {
      var all = document.createElement('p');
      all.className = 'text-stats-quantify-empty';
      all.textContent = t('stats.quantifyAll');
      block.appendChild(all);
      return block;
    }

    var list = document.createElement('div');
    list.className = 'text-stats-quantify-list';
    quantify.entries.forEach(function(entry, index) {
      if (entry.quantified) return;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'text-stats-quantify-item';
      button.setAttribute('data-stats-quantify', String(index));
      var entryLabel = document.createElement('b');
      entryLabel.textContent = entry.entry || t(entry.labelKey);
      var meta = document.createElement('small');
      meta.textContent = t('stats.quantifyItem');
      button.appendChild(entryLabel);
      button.appendChild(meta);
      list.appendChild(button);
    });
    block.appendChild(list);
    return block;
  }

  function renderTextStatsPopover(stats, warnings, quantify) {
    var popover = $('text-stats-popover');
    if (!popover) return;
    popover.innerHTML = '';
    var head = document.createElement('div');
    head.className = 'text-stats-pop-head';
    var title = document.createElement('strong');
    title.textContent = t('stats.title');
    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'text-stats-close';
    close.setAttribute('aria-label', t('stats.close'));
    close.textContent = '×';
    head.appendChild(title);
    head.appendChild(close);
    popover.appendChild(head);

    var total = document.createElement('div');
    total.className = 'text-stats-total';
    var totalCount = document.createElement('strong');
    totalCount.textContent = String(stats.total);
    var totalUnit = document.createElement('span');
    totalUnit.textContent = t('stats.unit');
    total.appendChild(totalCount);
    total.appendChild(totalUnit);
    popover.appendChild(total);

    var note = document.createElement('p');
    note.className = 'text-stats-note';
    note.textContent = t('stats.note');
    popover.appendChild(note);

    var sectionList = document.createElement('div');
    sectionList.className = 'text-stats-section-list';
    stats.sections.forEach(function(section) {
      sectionList.appendChild(textStatsRow(t('stats.section.' + section.key), section.count));
    });
    popover.appendChild(sectionList);
    popover.appendChild(textStatsQuantifyBlock(quantify));

    var warningHead = document.createElement('div');
    warningHead.className = 'text-stats-warning-head';
    warningHead.textContent = t('stats.warningTitle');
    popover.appendChild(warningHead);

    if (!warnings.length) {
      var empty = document.createElement('p');
      empty.className = 'text-stats-empty';
      empty.textContent = t('stats.none');
      popover.appendChild(empty);
    } else {
      warnings.forEach(function(warning, index) {
        var button = document.createElement('button');
        button.type = 'button';
        button.className = 'text-stats-warning';
        button.setAttribute('data-stats-warning', String(index));
        var label = document.createElement('b');
        var prefix = warning.entry ? warning.entry + ' · ' : '';
        label.textContent = prefix + t(warning.labelKey);
        var meta = document.createElement('small');
        meta.textContent = t('stats.over', { n: warning.length, limit: warning.limit });
        button.appendChild(label);
        button.appendChild(meta);
        popover.appendChild(button);
      });
    }

    var foot = document.createElement('p');
    foot.className = 'text-stats-foot';
    foot.textContent = t('stats.advisory');
    popover.appendChild(foot);
  }

  function openTextStats() {
    var popover = $('text-stats-popover');
    var button = $('text-stats-btn');
    if (!popover) return;
    popover.classList.remove('hidden');
    if (button) button.setAttribute('aria-expanded', 'true');
    renderTextStats();
  }

  function closeTextStats() {
    var popover = $('text-stats-popover');
    var button = $('text-stats-btn');
    if (popover) popover.classList.add('hidden');
    if (button) button.setAttribute('aria-expanded', 'false');
  }

  function toggleTextStats() {
    var popover = $('text-stats-popover');
    if (!popover) return;
    if (popover.classList.contains('hidden')) openTextStats();
    else closeTextStats();
  }

  // ---------- 表单写作引导（E2） ----------
  // 引导只读现有字段，不写 data；所有文案由 i18n 实时生成，示例不会自动填入。
  function writingGuideData(key) {
    return window.ResumeWritingGuide ? window.ResumeWritingGuide.guideFor(key) : null;
  }

  function makeWritingGuideTrigger(key) {
    var trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'writing-guide-trigger';
    trigger.setAttribute('data-writing-guide-trigger', key);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-controls', 'writing-guide-popover');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.title = t('guide.triggerTitle');
    var icon = document.createElement('i');
    icon.className = 'fa fa-lightbulb-o';
    icon.setAttribute('aria-hidden', 'true');
    var label = document.createElement('span');
    label.textContent = t('guide.trigger');
    trigger.appendChild(icon);
    trigger.appendChild(label);
    return trigger;
  }

  function decorateWritingGuides(root) {
    if (!root) return;
    var fields = [];
    if (root.nodeType === 1 && root.matches && root.matches('[data-writing-guide]')) fields.push(root);
    if (root.querySelectorAll) fields = fields.concat(Array.prototype.slice.call(root.querySelectorAll('[data-writing-guide]')));
    fields.forEach(function(field) {
      if (!field || field.getAttribute('data-writing-guide-ready') === '1') return;
      var key = field.getAttribute('data-writing-guide');
      if (!writingGuideData(key)) return;
      var previous = field.previousElementSibling;
      var row = document.createElement('div');
      row.className = 'writing-guide-label-row';
      if (previous && previous.tagName === 'LABEL') {
        previous.parentNode.insertBefore(row, previous);
        row.appendChild(previous);
      } else {
        row.classList.add('is-compact');
        field.parentNode.insertBefore(row, field);
      }
      row.appendChild(makeWritingGuideTrigger(key));
      field.setAttribute('data-writing-guide-ready', '1');
    });
    if (writingGuideTrigger && !writingGuideTrigger.isConnected) closeWritingGuide(false);
  }

  function renderWritingGuide() {
    var guide = writingGuideData(writingGuideKey);
    if (!guide) return;
    var title = $('writing-guide-title');
    var subtitle = $('writing-guide-subtitle');
    var tip = $('writing-guide-tip');
    var exampleLabel = $('writing-guide-example-label');
    var example = $('writing-guide-example');
    var patternsLabel = $('writing-guide-patterns-label');
    var patterns = $('writing-guide-patterns');
    var length = $('writing-guide-length');
    var limit = $('writing-guide-limit');
    var note = $('writing-guide-note');
    if (title) title.textContent = t(guide.titleKey);
    if (subtitle) subtitle.textContent = t('guide.subtitle');
    if (tip) tip.textContent = t(guide.tipKey);
    if (exampleLabel) exampleLabel.textContent = t('guide.exampleLabel');
    if (example) example.textContent = t(guide.exampleKey);
    if (patternsLabel) patternsLabel.textContent = t('guide.patternsLabel');
    if (patterns) {
      patterns.innerHTML = '';
      guide.patternKeys.forEach(function(key) {
        var li = document.createElement('li');
        li.textContent = t(key);
        patterns.appendChild(li);
      });
    }
    if (length) length.textContent = t('guide.length', { min: guide.min, max: guide.max });
    if (limit) limit.textContent = t('guide.limit', { limit: guide.limit });
    if (note) note.textContent = t('guide.note');
  }

  function positionWritingGuide() {
    var popover = $('writing-guide-popover');
    if (!popover || !writingGuideTrigger || popover.classList.contains('hidden')) return;
    var row = writingGuideTrigger.closest ? writingGuideTrigger.closest('.writing-guide-label-row') : null;
    var anchor = row && row.nextElementSibling ? row.nextElementSibling : writingGuideTrigger;
    var rect = anchor.getBoundingClientRect();
    var panel = $('form-panel');
    var panelRect = panel ? panel.getBoundingClientRect() : { left: 12, right: window.innerWidth - 12, width: window.innerWidth - 24 };
    var width = Math.min(320, Math.max(200, window.innerWidth - 24), Math.max(180, panelRect.width - 24));
    popover.style.width = width + 'px';
    var height = popover.offsetHeight;
    var minLeft = Math.max(12, panelRect.left + 8);
    var maxLeft = Math.min(window.innerWidth - width - 12, panelRect.right - width - 8);
    if (maxLeft < minLeft) maxLeft = Math.max(12, window.innerWidth - width - 12);
    var left = Math.min(Math.max(minLeft, rect.right - width), maxLeft);
    var top = rect.bottom + 8;
    if (top + height > window.innerHeight - 12 && rect.top - height - 8 >= 12) top = rect.top - height - 8;
    top = Math.max(12, Math.min(top, Math.max(12, window.innerHeight - height - 12)));
    popover.style.left = left + 'px';
    popover.style.top = top + 'px';
  }

  function openWritingGuide(trigger) {
    var key = trigger && trigger.getAttribute('data-writing-guide-trigger');
    if (!writingGuideData(key)) return;
    var popover = $('writing-guide-popover');
    if (!popover) return;
    if (writingGuideTrigger === trigger && !popover.classList.contains('hidden')) {
      closeWritingGuide(true);
      return;
    }
    if (writingGuideTrigger) writingGuideTrigger.setAttribute('aria-expanded', 'false');
    writingGuideKey = key;
    writingGuideTrigger = trigger;
    popover.classList.remove('hidden');
    trigger.setAttribute('aria-expanded', 'true');
    renderWritingGuide();
    positionWritingGuide();
  }

  function closeWritingGuide(restoreFocus) {
    var popover = $('writing-guide-popover');
    var trigger = writingGuideTrigger;
    if (popover) popover.classList.add('hidden');
    if (trigger) {
      trigger.setAttribute('aria-expanded', 'false');
      if (restoreFocus) {
        try { trigger.focus({ preventScroll: true }); } catch (error) { trigger.focus(); }
      }
    }
    writingGuideKey = '';
    writingGuideTrigger = null;
  }

  function refreshWritingGuides() {
    document.querySelectorAll('[data-writing-guide-trigger]').forEach(function(trigger) {
      trigger.title = t('guide.triggerTitle');
      var label = trigger.querySelector('span');
      if (label) label.textContent = t('guide.trigger');
    });
    if (writingGuideKey && writingGuideTrigger) {
      renderWritingGuide();
      positionWritingGuide();
    }
  }

  function bindWritingGuides() {
    decorateWritingGuides(document);
    var popover = $('writing-guide-popover');
    if (!popover) return;
    var close = $('writing-guide-close');
    if (close) close.addEventListener('click', function(event) {
      event.stopPropagation();
      closeWritingGuide(true);
    });
    popover.addEventListener('click', function(event) { event.stopPropagation(); });
    document.addEventListener('click', function(event) {
      var trigger = event.target.closest && event.target.closest('[data-writing-guide-trigger]');
      if (trigger) {
        event.preventDefault();
        openWritingGuide(trigger);
        return;
      }
      if (!popover.classList.contains('hidden') && !popover.contains(event.target)) closeWritingGuide(false);
    });
    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && !popover.classList.contains('hidden')) closeWritingGuide(true);
    });
    var formScroll = $('form-scroll');
    if (formScroll) formScroll.addEventListener('scroll', function() {
      if (!popover.classList.contains('hidden')) closeWritingGuide(false);
    }, { passive: true });
    window.addEventListener('resize', function() {
      if (!popover.classList.contains('hidden')) closeWritingGuide(false);
    });
  }

  // ---------- D10 应届模式 ----------
  // 只调整表单里的提示、空状态和快捷入口，不改简历 data、预览排版与导出内容。
  function entryModeCounts() {
    return {
      projects: document.querySelectorAll('.project-item.entry-card:not(.is-entry-hidden)').length,
      campus: document.querySelectorAll('.campus-item.entry-card:not(.is-entry-hidden)').length,
      skills: readChipValues('skills').length
    };
  }

  function updateEntryModeCopy(enabled) {
    var toggle = $('entry-mode-toggle');
    var help = $('experience-section-desc');
    var count = $('entry-mode-count');
    if (toggle) {
      toggle.setAttribute('aria-pressed', enabled ? 'true' : 'false');
      toggle.title = t('entryMode.toggleTitle');
    }
    if (help) help.textContent = t(enabled ? 'entryMode.help' : 'entryMode.standardHelp');
    if (count) {
      var numbers = entryModeCounts();
      count.textContent = t('entryMode.count', numbers);
    }
  }

  function updateEntryModeUI(enabled) {
    if (typeof enabled !== 'boolean') {
      var manuscript = activeManuscript();
      enabled = Boolean(manuscript && manuscript.entryMode);
    }
    var section = $('experience-section');
    var coach = $('entry-mode-coach');
    var empty = $('experience-empty-hint');
    if (section) section.classList.toggle('is-entry-mode', enabled);
    if (coach) coach.classList.toggle('hidden', !enabled);
    if (empty) {
      var hasExperience = document.querySelectorAll('.experience-item.entry-card:not(.is-entry-hidden)').length > 0;
      empty.classList.toggle('hidden', !enabled || hasExperience);
    }
    updateEntryModeCopy(enabled);
  }

  function setEntryMode(enabled, silent) {
    var manuscript = activeManuscript();
    if (!manuscript) return;
    enabled = Boolean(enabled);
    if (Boolean(manuscript.entryMode) === enabled) {
      updateEntryModeUI(enabled);
      return;
    }
    manuscript.entryMode = enabled;
    manuscript.updatedAt = nowIso();
    updateEntryModeUI(enabled);
    if (autoSave) scheduleSnapshot();
    if (!silent) showToast(t(enabled ? 'entryMode.on' : 'entryMode.off'));
  }

  function applyEntryMode(enabled) {
    updateEntryModeUI(Boolean(enabled));
  }

  function focusEntryModeTarget(selector) {
    var inputs = document.querySelectorAll(selector);
    var input = inputs[inputs.length - 1];
    if (!input) return;
    try { input.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (error) { input.scrollIntoView(); }
    setTimeout(function() {
      try { input.focus({ preventScroll: true }); } catch (error) { input.focus(); }
    }, 80);
  }

  function handleEntryModeAction(action) {
    if (action === 'project') {
      $('add-project').click();
      focusEntryModeTarget('.project-name');
      return;
    }
    if (action === 'campus') {
      $('add-campus').click();
      focusEntryModeTarget('.campus-name');
      return;
    }
    if (action === 'skills') {
      $('add-skill').click();
      focusEntryModeTarget('.skill-input');
    }
  }

  function refreshEntryModeCopy() {
    updateEntryModeUI();
  }

  function bindEntryMode() {
    var toggle = $('entry-mode-toggle');
    if (!toggle) return;
    toggle.addEventListener('click', function() {
      setEntryMode(toggle.getAttribute('aria-pressed') !== 'true');
    });
    document.addEventListener('click', function(event) {
      var action = event.target.closest && event.target.closest('[data-entry-mode-action]');
      if (!action) return;
      event.preventDefault();
      handleEntryModeAction(action.getAttribute('data-entry-mode-action'));
    });
  }

  function bindTextStats() {
    var button = $('text-stats-btn');
    var popover = $('text-stats-popover');
    if (!button || !popover) return;
    button.addEventListener('click', function(event) {
      event.stopPropagation();
      toggleTextStats();
    });
    popover.addEventListener('click', function(event) {
      event.stopPropagation();
      var quantifyRow = event.target.closest('[data-stats-quantify]');
      if (quantifyRow) {
        var entry = lastQuantifyEntries[Number(quantifyRow.getAttribute('data-stats-quantify'))];
        if (!entry || entry.quantified) return;
        var quantifyField = document.querySelectorAll(entry.selector)[entry.index];
        closeTextStats();
        if (quantifyField) focusFormField(quantifyField);
        return;
      }
      var row = event.target.closest('[data-stats-warning]');
      if (!row) {
        if (event.target.closest('.text-stats-close')) closeTextStats();
        return;
      }
      var warning = lastTextWarnings[Number(row.getAttribute('data-stats-warning'))];
      if (!warning) return;
      var field = warning.kind === 'self'
        ? document.querySelector(warning.selector)
        : document.querySelectorAll(warning.selector)[warning.index];
      closeTextStats();
      if (field) focusFormField(field);
    });
    document.addEventListener('click', function() {
      if (!popover.classList.contains('hidden')) closeTextStats();
    });
    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && !popover.classList.contains('hidden')) closeTextStats();
    });
  }

  // ---------- 岗位关键词对照（E4） ----------
  function jdTextForManuscript(id) {
    var manuscript = findManuscript(id);
    return manuscript && manuscript.jdText ? String(manuscript.jdText) : '';
  }

  // JD 存在稿件元数据里：随自动保存快照和导出 JSON 保留，但不进入简历 data 与撤销历史
  function saveJdText(value) {
    var manuscript = activeManuscript();
    if (!manuscript) return;
    var next = value == null ? '' : String(value);
    if (String(manuscript.jdText || '') === next) return;
    manuscript.jdText = next;
    if (!next.trim()) delete manuscript.jdKeywords;
    manuscript.updatedAt = nowIso();
    updateActiveMeta(manuscript);
    setSaveState(autoSave ? t('save.saving') : t('save.sessionOnly'));
    if (autoSave) scheduleSnapshot();
  }

  function normalizeStoredJdKeywords(value) {
    if (!Array.isArray(value)) return null;
    var output = [];
    var seen = {};
    value.forEach(function(item) {
      if (item == null) return;
      var source = typeof item === 'string' ? { label: item } : item;
      var label = String(source.label == null ? '' : source.label).trim();
      if (!label) return;
      var key = label.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      var target = ['skills', 'experience', 'projects', 'education', 'selfIntro'].indexOf(source.target) !== -1 ? source.target : 'skills';
      var aliases = Array.isArray(source.aliases) ? source.aliases.filter(function(alias) {
        return alias != null && String(alias).trim();
      }).map(function(alias) { return String(alias).trim(); }) : [];
      if (!aliases.length) aliases = [label];
      output.push({ label: label, target: target, aliases: aliases });
    });
    return output;
  }

  function jdKeywordsForManuscript(manuscript) {
    if (!manuscript) return [];
    if (Array.isArray(manuscript.jdKeywords)) return manuscript.jdKeywords;
    var text = jdTextForManuscript(manuscript.id);
    return text && window.ResumeJdMatch ? window.ResumeJdMatch.extractKeywords(text) : [];
  }

  function saveJdKeywords(list) {
    var manuscript = activeManuscript();
    if (!manuscript) return;
    manuscript.jdKeywords = normalizeStoredJdKeywords(list) || [];
    manuscript.updatedAt = nowIso();
    updateActiveMeta(manuscript);
    setSaveState(autoSave ? t('save.saving') : t('save.sessionOnly'));
    if (autoSave) scheduleSnapshot();
  }

  function resetJdKeywords() {
    var manuscript = activeManuscript();
    if (!manuscript) return;
    delete manuscript.jdKeywords;
    manuscript.updatedAt = nowIso();
    updateActiveMeta(manuscript);
    setSaveState(autoSave ? t('save.saving') : t('save.sessionOnly'));
    if (autoSave) scheduleSnapshot();
  }

  function jdCountText(value) {
    var n = window.ResumeJdMatch ? window.ResumeJdMatch.count(value) : 0;
    return t('stats.chars', { n: n });
  }

  function jdTargetLabel(target) {
    return t('jd.target.' + (target || 'skills'));
  }

  function updateJdSummary(analysis, text) {
    var summary = $('jd-match-summary');
    var bar = $('jd-match-bar');
    if (!summary || !bar) return;
    var value = String(text == null ? '' : text).trim();
    var message = t('jd.summaryEmpty');
    var hasGap = false;
    if (value) {
      if (analysis && analysis.total) {
        hasGap = analysis.missing.length > 0;
        message = hasGap
          ? t('jd.summaryGap', { covered: analysis.covered.length, total: analysis.total, missing: analysis.missing.length })
          : t('jd.summaryAll', { total: analysis.total });
      } else if (analysis) {
        message = t('jd.summaryNone');
      } else {
        message = t('jd.summaryPending');
      }
    }
    summary.textContent = message;
    bar.classList.toggle('has-gap', hasGap);
  }

  function syncJdToggle(open) {
    var toggle = $('jd-match-toggle');
    if (!toggle) return;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    var label = toggle.querySelector('.jd-toggle-label');
    if (label) label.textContent = t(open ? 'jd.close' : 'jd.open');
  }

  function openJdMatch() {
    var panel = $('jd-match-panel');
    var input = $('jd-input');
    if (!panel) return;
    panel.classList.remove('hidden');
    syncJdToggle(true);
    renderJdMatch();
    if (input) input.focus({ preventScroll: true });
  }

  function closeJdMatch() {
    var panel = $('jd-match-panel');
    if (!panel) return;
    panel.classList.add('hidden');
    syncJdToggle(false);
  }

  function toggleJdMatch() {
    var panel = $('jd-match-panel');
    if (!panel) return;
    if (panel.classList.contains('hidden')) openJdMatch();
    else closeJdMatch();
  }

  function jdElement(tag, className, value) {
    var element = document.createElement(tag);
    if (className) element.className = className;
    if (value != null) element.textContent = value;
    return element;
  }

  function jdShowMessage(message) {
    var results = $('jd-results');
    if (!results) return;
    results.innerHTML = '';
    var box = jdElement('div', 'jd-empty');
    var icon = jdElement('i', 'fa fa-info-circle');
    icon.setAttribute('aria-hidden', 'true');
    box.appendChild(icon);
    box.appendChild(jdElement('span', '', message));
    results.appendChild(box);
    results.classList.remove('hidden');
  }

  function jdGroup(titleKey, items, missing) {
    var group = jdElement('div', 'jd-group');
    var head = jdElement('div', 'jd-group-head');
    head.appendChild(jdElement('span', '', t(titleKey)));
    head.appendChild(jdElement('span', '', t('jd.count', { n: items.length })));
    group.appendChild(head);
    if (!items.length) {
      group.appendChild(jdElement('p', 'jd-group-empty', t(missing ? 'jd.emptyMissing' : 'jd.emptyCovered')));
      return group;
    }
    var chips = jdElement('div', 'jd-chips');
    items.forEach(function(item, index) {
      if (!missing) {
        chips.appendChild(jdElement('span', 'jd-chip is-covered', item.label));
        return;
      }
      var chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'jd-chip is-missing';
      chip.setAttribute('data-jd-missing', String(index));
      chip.setAttribute('data-jd-target', item.target || 'skills');
      chip.title = t('jd.targetHint', { target: jdTargetLabel(item.target) });
      chip.appendChild(jdElement('span', 'jd-chip-label', item.label));
      var icon = jdElement('i', 'fa fa-arrow-right');
      icon.setAttribute('aria-hidden', 'true');
      chip.appendChild(icon);
      chips.appendChild(chip);
    });
    group.appendChild(chips);
    return group;
  }

  function renderJdResults(analysis, text) {
    var results = $('jd-results');
    if (!results) return;
    var value = String(text == null ? '' : text).trim();
    if (!value) {
      results.innerHTML = '';
      results.classList.add('hidden');
      return;
    }
    if (value.length < 8) {
      jdShowMessage(t('jd.tooShort'));
      return;
    }
    if (!analysis || !analysis.total) {
      jdShowMessage(t('jd.noKeywords'));
      return;
    }
    results.innerHTML = '';
    results.classList.remove('hidden');
    var score = jdElement('div', 'jd-score');
    var number = jdElement('div', 'jd-score-num', String(analysis.score));
    number.appendChild(jdElement('small', '', '%'));
    var body = jdElement('div', 'jd-score-body');
    var label = jdElement('div', 'jd-score-label');
    label.appendChild(jdElement('span', '', t('jd.score')));
    label.appendChild(jdElement('b', '', t('jd.coveredOf', { covered: analysis.covered.length, total: analysis.total })));
    body.appendChild(label);
    var meter = jdElement('div', 'jd-meter');
    var fill = jdElement('span');
    fill.style.width = Math.max(0, Math.min(100, analysis.score || 0)) + '%';
    meter.appendChild(fill);
    body.appendChild(meter);
    score.appendChild(number);
    score.appendChild(body);
    results.appendChild(score);

    var groups = jdElement('div', 'jd-groups');
    groups.appendChild(jdGroup('jd.covered', analysis.covered, false));
    groups.appendChild(jdGroup('jd.missing', analysis.missing, true));
    results.appendChild(groups);
    if (analysis.missing.length) {
      results.appendChild(jdElement('p', 'jd-hint', t('jd.clickHint')));
    }
    results.appendChild(jdElement('p', 'jd-foot', t('jd.foot')));
  }

  function jdKeywordEditorOpen() {
    var editor = $('jd-keywords-editor');
    return Boolean(editor && !editor.classList.contains('hidden'));
  }

  function setJdKeywordEditor(open) {
    var editor = $('jd-keywords-editor');
    var edit = $('jd-keyword-edit');
    if (!editor || !edit) return;
    editor.classList.toggle('hidden', !open);
    edit.setAttribute('aria-expanded', open ? 'true' : 'false');
    edit.textContent = t(open ? 'jd.keywordDone' : 'jd.keywordEdit');
    if (open) renderJdKeywordEditor();
  }

  function renderJdKeywordEditor() {
    var manuscript = activeManuscript();
    var list = $('jd-keyword-list');
    if (!manuscript || !list || !jdKeywordEditorOpen()) return;
    var keywords = lastJdAnalysis && Array.isArray(lastJdAnalysis.keywords)
      ? lastJdAnalysis.keywords
      : jdKeywordsForManuscript(manuscript);
    list.innerHTML = '';
    if (!keywords.length) {
      list.appendChild(jdElement('span', 'jd-keyword-empty', t('jd.keywordEmpty')));
      return;
    }
    keywords.forEach(function(item, index) {
      var tag = jdElement('span', 'jd-keyword-tag');
      tag.appendChild(jdElement('span', '', item.label));
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.setAttribute('data-jd-keyword-remove', String(index));
      remove.setAttribute('aria-label', t('jd.keywordRemove', { label: item.label }));
      remove.title = t('jd.keywordRemove', { label: item.label });
      var icon = jdElement('i', 'fa fa-times');
      icon.setAttribute('aria-hidden', 'true');
      remove.appendChild(icon);
      tag.appendChild(remove);
      list.appendChild(tag);
    });
  }

  function renderJdKeywordBar(manuscript, analysis, text) {
    var bar = $('jd-keyword-bar');
    var mode = $('jd-keyword-mode');
    var reset = $('jd-keyword-reset');
    var edit = $('jd-keyword-edit');
    var input = $('jd-keyword-input');
    var add = $('jd-keyword-add');
    var hint = $('jd-keyword-hint');
    if (!bar || !manuscript) return;
    if (String(text == null ? '' : text).trim().length < 8) {
      bar.classList.add('hidden');
      setJdKeywordEditor(false);
      return;
    }
    bar.classList.remove('hidden');
    var custom = Array.isArray(manuscript.jdKeywords);
    var total = analysis ? analysis.total : jdKeywordsForManuscript(manuscript).length;
    if (mode) mode.textContent = t(custom ? 'jd.keywordCustom' : 'jd.keywordAuto', { n: total });
    if (reset) {
      reset.textContent = t('jd.keywordReset');
      reset.classList.toggle('hidden', !custom);
    }
    if (edit) {
      edit.textContent = t(jdKeywordEditorOpen() ? 'jd.keywordDone' : 'jd.keywordEdit');
      edit.setAttribute('aria-expanded', jdKeywordEditorOpen() ? 'true' : 'false');
    }
    if (input) input.placeholder = t('jd.keywordAddPlaceholder');
    if (add) add.textContent = t('jd.keywordAdd');
    if (hint) hint.textContent = t('jd.keywordHint');
    if (jdKeywordEditorOpen()) renderJdKeywordEditor();
  }

  function addJdKeyword() {
    var manuscript = activeManuscript();
    var input = $('jd-keyword-input');
    if (!manuscript || !input) return;
    var value = input.value.trim();
    if (!value) return;
    var keywords = lastJdAnalysis && Array.isArray(lastJdAnalysis.keywords)
      ? clone(lastJdAnalysis.keywords)
      : clone(jdKeywordsForManuscript(manuscript));
    if (keywords.length >= 60) return;
    var resolved = window.ResumeJdMatch ? window.ResumeJdMatch.resolveKeyword(value) : null;
    if (!resolved) return;
    if (keywords.some(function(item) {
      return String(item.label || '').toLowerCase() === resolved.label.toLowerCase();
    })) {
      input.select();
      return;
    }
    keywords.push(resolved);
    saveJdKeywords(keywords);
    input.value = '';
    analyzeJdMatch();
  }

  function removeJdKeyword(index) {
    var manuscript = activeManuscript();
    if (!manuscript || !lastJdAnalysis || !Array.isArray(lastJdAnalysis.keywords)) return;
    var keywords = clone(lastJdAnalysis.keywords);
    if (index < 0 || index >= keywords.length) return;
    keywords.splice(index, 1);
    saveJdKeywords(keywords);
    analyzeJdMatch();
  }

  function renderJdMatch() {
    var manuscript = activeManuscript();
    var input = $('jd-input');
    if (!manuscript || !input) return;
    var panel = $('jd-match-panel');
    syncJdToggle(Boolean(panel && !panel.classList.contains('hidden')));
    var note = $('jd-save-note');
    if (note) note.textContent = t('jd.sessionNote');
    var text = jdTextForManuscript(manuscript.id);
    if (input.value !== text) input.value = text;
    var countEl = $('jd-input-count');
    if (countEl) countEl.textContent = jdCountText(text);
    var analysis = null;
    if (String(text).trim() && window.ResumeJdMatch) {
      analysis = window.ResumeJdMatch.analyze(text, manuscript.data, manuscript.jdKeywords);
    }
    lastJdAnalysis = analysis;
    updateJdSummary(analysis, text);
    renderJdKeywordBar(manuscript, analysis, text);
    renderJdResults(analysis, text);
  }

  function analyzeJdMatch() {
    var manuscript = activeManuscript();
    var input = $('jd-input');
    if (!manuscript || !input) return;
    var text = input.value;
    saveJdText(text);
    var countEl = $('jd-input-count');
    if (countEl) countEl.textContent = jdCountText(text);
    if (String(text).trim().length < 8) {
      lastJdAnalysis = null;
      updateJdSummary(null, text);
      renderJdKeywordBar(manuscript, null, text);
      jdShowMessage(t('jd.tooShort'));
      return;
    }
    var analysis = window.ResumeJdMatch ? window.ResumeJdMatch.analyze(text, manuscript.data, manuscript.jdKeywords) : null;
    if (!analysis) return;
    lastJdAnalysis = analysis;
    updateJdSummary(analysis, text);
    renderJdKeywordBar(manuscript, analysis, text);
    renderJdResults(analysis, text);
  }

  function clearJdMatch() {
    var manuscript = activeManuscript();
    var input = $('jd-input');
    if (!manuscript || !input) return;
    if (Array.isArray(manuscript.jdKeywords)) resetJdKeywords();
    saveJdText('');
    lastJdAnalysis = null;
    input.value = '';
    updateJdSummary(null, '');
    renderJdKeywordBar(manuscript, null, '');
    renderJdResults(null, '');
    var countEl = $('jd-input-count');
    if (countEl) countEl.textContent = jdCountText('');
    input.focus({ preventScroll: true });
  }

  function jdFieldForTarget(target) {
    if (target === 'experience') return document.querySelector('.experience-description');
    if (target === 'projects') return document.querySelector('.project-description');
    if (target === 'education') return document.querySelector('.education-courses');
    if (target === 'selfIntro') return $('self-intro');
    return document.querySelector('.skill-input');
  }

  function jdAddButtonForTarget(target) {
    if (target === 'experience') return $('add-experience');
    if (target === 'projects') return $('add-project');
    if (target === 'education') return $('add-education');
    return null;
  }

  function focusJdTarget(target) {
    var field = jdFieldForTarget(target);
    if (!field) {
      var addButton = jdAddButtonForTarget(target);
      if (addButton) addButton.click();
      field = jdFieldForTarget(target);
    }
    if (!field) return;
    closeJdMatch();
    focusFormField(field);
  }

  function bindJdMatch() {
    var toggle = $('jd-match-toggle');
    var input = $('jd-input');
    var analyze = $('jd-analyze');
    var clear = $('jd-clear');
    var results = $('jd-results');
    if (!toggle || !input) return;
    toggle.addEventListener('click', function(event) {
      event.stopPropagation();
      toggleJdMatch();
    });
    input.addEventListener('input', function() {
      var manuscript = activeManuscript();
      if (!manuscript) return;
      saveJdText(input.value);
      lastJdAnalysis = null;
      var countEl = $('jd-input-count');
      if (countEl) countEl.textContent = jdCountText(input.value);
      updateJdSummary(null, input.value);
      var keywordBar = $('jd-keyword-bar');
      if (keywordBar) keywordBar.classList.add('hidden');
      setJdKeywordEditor(false);
      if (results) results.classList.add('hidden');
    });
    input.addEventListener('keydown', function(event) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        analyzeJdMatch();
      }
    });
    if (analyze) analyze.addEventListener('click', function() { analyzeJdMatch(); });
    if (clear) clear.addEventListener('click', function() { clearJdMatch(); });
    var keywordEdit = $('jd-keyword-edit');
    var keywordReset = $('jd-keyword-reset');
    var keywordAdd = $('jd-keyword-add');
    var keywordInput = $('jd-keyword-input');
    var keywordEditor = $('jd-keywords-editor');
    if (keywordEdit) {
      keywordEdit.addEventListener('click', function() {
        setJdKeywordEditor(!jdKeywordEditorOpen());
      });
    }
    if (keywordReset) {
      keywordReset.addEventListener('click', function() {
        resetJdKeywords();
        analyzeJdMatch();
      });
    }
    if (keywordAdd) keywordAdd.addEventListener('click', addJdKeyword);
    if (keywordInput) {
      keywordInput.addEventListener('keydown', function(event) {
        if (event.key === 'Enter') {
          event.preventDefault();
          addJdKeyword();
        }
      });
    }
    if (keywordEditor) {
      keywordEditor.addEventListener('click', function(event) {
        var remove = event.target.closest('[data-jd-keyword-remove]');
        if (!remove) return;
        removeJdKeyword(Number(remove.getAttribute('data-jd-keyword-remove')));
      });
    }
    if (results) {
      results.addEventListener('click', function(event) {
        var chip = event.target.closest('[data-jd-missing]');
        if (!chip || !lastJdAnalysis) return;
        var item = lastJdAnalysis.missing[Number(chip.getAttribute('data-jd-missing'))];
        if (!item) return;
        focusJdTarget(item.target);
      });
    }
  }

  function onFormMutation() {
    if (!activeManuscript()) return;
    commitActive(true);
    renderTextStats();
    renderJdMatch();
    updateEntryModeUI();
    schedulePreview();
    scheduleValidation();
    if (autoSave) scheduleSnapshot();
  }

  function bindFormEvents() {
    var formPanel = $('form-panel');
    formPanel.addEventListener('input', function(event) {
      if (event.target && event.target.closest && event.target.closest('#jd-match-panel')) return;
      if (event.target && event.target.id === 'fullname') {
        var nameError = $('fullname-error');
        if (nameError) nameError.classList.toggle('hidden', Boolean(event.target.value.trim()));
        setAriaInvalid(event.target, !event.target.value.trim());
      }
      if (!activeManuscript()) return;
      setSaveState(autoSave ? t('save.saving') : t('save.sessionOnly'));
      scheduleValidation();
      clearTimeout(formDebounce);
      formDebounce = setTimeout(function() {
        commitActive(true);
        renderTextStats();
        renderJdMatch();
        updateEntryModeUI();
        schedulePreview();
      }, 260);
    });
    formPanel.addEventListener('change', function(event) {
      if (event.target && event.target.closest && event.target.closest('#jd-match-panel')) return;
      if (event.target && event.target.classList && event.target.classList.contains('display-check')) {
        updateDisplaySummary();
      }
      if (!activeManuscript()) return;
      scheduleValidation();
      clearTimeout(formDebounce);
      formDebounce = setTimeout(function() {
        commitActive(true);
        renderTextStats();
        renderJdMatch();
        updateEntryModeUI();
        schedulePreview();
      }, 260);
    });

    $('phone').addEventListener('input', function() {
      this.value = this.value.replace(/\D/g, '');
      var error = $('phone-error');
      if (this.value.trim() && !isValidChinesePhone(this.value.trim())) {
        error.classList.remove('hidden');
        this.classList.add('form-input-error');
        setAriaInvalid(this, true);
      } else {
        error.classList.add('hidden');
        this.classList.remove('form-input-error');
        setAriaInvalid(this, false);
      }
    });

    $('email').addEventListener('input', function() {
      this.value = this.value.replace(/[^a-zA-Z0-9@.]/g, '');
      var error = $('email-error');
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value.trim());
      if (this.value.trim() && !valid) {
        error.classList.remove('hidden');
        this.classList.add('form-input-error');
        setAriaInvalid(this, true);
      } else {
        error.classList.add('hidden');
        this.classList.remove('form-input-error');
        setAriaInvalid(this, false);
      }
    });

    $('avatar-preview-container').addEventListener('click', function() {
      $('avatar-upload').click();
    });
    $('avatar-upload').addEventListener('change', function() {
      if (this.files && this.files[0]) processAvatar(this.files[0]);
      this.value = '';
    });

    var displayBtn = $('display-settings-btn');
    var displayPopover = $('display-popover');
    if (displayBtn && displayPopover) {
      displayBtn.addEventListener('click', function() {
        var open = displayPopover.classList.toggle('hidden');
        displayBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
      });
    }
    bindSectionOrderPanel();
    bindStylePanel();
    var validationJump = $('form-validation-jump');
    if (validationJump) {
      validationJump.addEventListener('click', function() {
        var warning = document.querySelector('#form-panel .form-warning:not(.hidden)');
        if (!warning) return;
        var item = warning.closest('.education-item, .experience-item, .project-item, .campus-item, .research-item, .qualification-item, .paper-item, .patent-item, .copyright-item');
        var field = item ? item.querySelector('input:not([type="hidden"]), select, textarea') : warning.parentElement.querySelector('input, select, textarea');
        if (field) focusFormField(field);
        else scrollFormToField(warning);
      });
    }
    var displayIntlBtn = $('display-intl-btn');
    if (displayIntlBtn) {
      displayIntlBtn.addEventListener('click', function() {
        ['display-avatar', 'display-age', 'display-political', 'display-civil-service', 'display-section-referees'].forEach(function(id) {
          var box = $(id);
          if (box) box.checked = false;
        });
        updateDisplaySummary();
        if (!activeManuscript()) return;
        commitActive(true);
        schedulePreview();
      });
    }
    updateDisplaySummary();
  }

  function isValidChinesePhone(phone) {
    if (!/^\d{11}$/.test(phone)) return false;
    var prefix3 = phone.substring(0, 3);
    var prefix4 = phone.substring(0, 4);
    var validPrefixes3 = [
      '130', '131', '132', '133', '135', '136', '137', '138', '139',
      '150', '151', '152', '153', '155', '156', '157', '158', '159',
      '162', '165', '166', '167', '171', '172', '173', '175', '176',
      '177', '178', '180', '181', '182', '183', '184', '185', '186',
      '187', '188', '189', '190', '191', '192', '193', '195', '196',
      '197', '198', '199'
    ];
    var validPrefixes4 = [];
    for (var i = 0; i <= 8; i += 1) validPrefixes4.push('134' + i);
    for (var j = 0; j <= 9; j += 1) validPrefixes4.push('170' + j);
    return validPrefixes3.indexOf(prefix3) !== -1 || validPrefixes4.indexOf(prefix4) !== -1;
  }

  // ---------- 稿件应用 ----------
  function setPreviewRendering(on) {
    var stage = $('preview-stage');
    if (stage) stage.classList.toggle('is-rendering', on);
  }

  function previewErrorText(error) {
    var raw = error && error.message ? String(error.message) : '';
    if (!raw || raw === '[object Object]') raw = t('preview.unknownError');
    return raw.length > 320 ? raw.slice(0, 320) + '…' : raw;
  }

  function clearPreviewError() {
    previewErrorState = null;
    var box = $('preview-error');
    if (box) box.classList.add('hidden');
  }

  function showPreviewError(error, manuscript) {
    var sameManuscript = previewDisplayedId === manuscript.id && previewPages.length > 0;
    if (!sameManuscript) {
      previewPages = [];
      previewPageIndex = 0;
      var canvas = $('preview-canvas');
      if (canvas) canvas.innerHTML = '';
    }
    previewErrorState = {
      manuscriptId: manuscript.id,
      name: manuscript.name || '',
      templateId: manuscript.templateId || '',
      lang: resumeLang(),
      hadPreview: sameManuscript,
      message: previewErrorText(error),
      stack: error && error.stack ? String(error.stack) : ''
    };
    renderPreviewErrorCopy();
    var box = $('preview-error');
    if (box) box.classList.remove('hidden');
  }

  function renderPreviewErrorCopy() {
    if (!previewErrorState) return;
    var title = $('preview-error-title');
    var message = $('preview-error-message');
    var hint = $('preview-error-hint');
    if (title) title.textContent = t('preview.failed');
    if (message) message.textContent = t('preview.errorReason', { message: previewErrorState.message });
    if (hint) hint.textContent = previewErrorState.hadPreview ? t('preview.errorHintKeep') : t('preview.errorHintEmpty');
  }

  function previewDiagnosticsText() {
    var state = previewErrorState;
    if (!state) return '';
    return [
      'ResumeCraft preview diagnostics',
      'time: ' + new Date().toISOString(),
      'manuscript: ' + state.name + ' (' + state.manuscriptId + ')',
      'template: ' + state.templateId,
      'lang: ' + state.lang,
      'message: ' + state.message,
      'stack:',
      state.stack || '(none)'
    ].join('\n');
  }

  function fallbackCopyText(text) {
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.left = '-9999px';
      area.style.top = '0';
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand('copy');
      area.remove();
      return ok;
    } catch (error) {
      return false;
    }
  }

  function copyTextToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function() {
        return true;
      }).catch(function() {
        return fallbackCopyText(text);
      });
    }
    return Promise.resolve(fallbackCopyText(text));
  }

  function copyPreviewDiagnostics() {
    var text = previewDiagnosticsText();
    if (!text) return;
    copyTextToClipboard(text).then(function(ok) {
      showToast(ok ? t('preview.diagnosticsCopied') : t('preview.diagnosticsCopyFailed'), !ok);
    });
  }

  function retryPreviewRender() {
    var manuscript = activeManuscript();
    if (!manuscript) return;
    previewCache.delete(previewCacheKey(manuscript));
    setPreviewRendering(true);
    var badge = $('preview-page-badge');
    if (badge) badge.textContent = t('preview.rendering');
    renderPreviewNow();
  }

  function applyManuscript(manuscript) {
    if (!manuscript) return;
    if (previewErrorState && previewErrorState.manuscriptId !== manuscript.id) clearPreviewError();
    closeTextStats();
    cancelEntryDrag();
    cancelChipDrag();
    var data = manuscript.data || {};
    applyDisplaySettings(data.display);
    applyPagePlan(data.pagePlan);
    applyStyleSettings(data.style);
    applyFeatureSettings(data.features);
    currentSectionOrder = Array.isArray(data.sectionOrder) ? data.sectionOrder.slice() : [];
    renderSectionOrderPanel();
    setFieldValue('fullname', data.fullname);
    setFieldValue('age', data.age);
    setFieldValue('political-status', data.politicalStatus);
    setFieldValue('native-place', data.nativePlace);
    setFieldValue('birth-date', data.birthDate);
    setFieldValue('ethnicity', data.ethnicity);
    setFieldValue('phone', data.phone);
    setFieldValue('email', data.email);
    setFieldValue('job-intention', data.jobIntention);
    setFieldValue('expected-city', data.expectedCity);
    setFieldValue('expected-salary', data.expectedSalary);
    setFieldValue('available-from', data.availableFrom);
    setFieldValue('address', data.address);
    setFieldValue('website', data.website);
    setFieldValue('academic-homepage', data.academicHomepage);
    setFieldValue('self-intro', data.selfIntro);
    setFieldValue('career-gap', data.careerGap);
    setAvatar(data.avatar);

    fillEntries('education', data.education);
    fillEntries('experience', data.experience);
    fillEntries('projects', data.projects);
    fillEntries('campus', data.campus);
    fillEntries('research', data.research);
    fillEntries('papers', data.papers);
    fillEntries('patents', data.patents);
    fillEntries('copyrights', data.copyrights);
    fillEntries('qualifications', data.qualifications);
    fillEntries('languages', data.languages);
    fillChips('transitionSkills', data.transitionSkills, /\r?\n/);
    fillEntries('trainings', data.trainings);
    fillEntries('referees', data.referees);
    fillEntries('customSections', data.customSections);
    fillChips('skills', skillTextForForm(data), /[,，、;；\n]/);
    applySkillDetails(data.skillDetails);
    fillChips('honors', data.honors, /\r?\n/);
    fillChips('certificates', certificateTextForForm(data), /\r?\n/);
    applyCertificateDetails(data.certificateDetails);
    applyEntryMode(manuscript.entryMode);

    resetValidation();
    previewPageIndex = 0;
    previewResetScrollPending = true;
    $('form-scroll').scrollTop = 0;
    updateHeader(manuscript);
    // 首次进入某份旧稿且缺少 features / pagePlan / 数组字段时，用表单状态归一化 data；
    // 字段齐全的稿件不重复扫描整张表单，避免拖慢切换。
    if (!historyByManuscript[manuscript.id] && needsHistoryNormalization(manuscript.data)) {
      var normalized = collectFormData();
      manuscript.data = normalized;
      manuscript.fingerprint = dataFingerprint(normalized);
    }
    ensureHistory(manuscript);
    deferTextStats();
    renderJdMatch();
    setSaveState(autoSave ? t('save.autosave') : t('save.sessionOnly'));
    // 切换稿件期间把旧预览压暗，等重排完成后由 renderPreviewNow 恢复
    setPreviewRendering(true);
    scheduleValidation(true);
  }

  function updateHeader(manuscript) {
    if (!manuscript) {
      $('editor-manuscript-name').textContent = t('editor.untitled');
      return;
    }
    $('editor-manuscript-name').textContent = manuscript.name;
    $('editor-template-name').textContent = templateName(manuscript.templateId);
    var chip = $('editor-template-chip');
    var dot = chip.querySelector('.dot');
    if (dot) dot.style.background = templateColor(manuscript.templateId);
    chip.title = t('template.switch');
  }

  function updateActiveMeta(manuscript) {
    var item = document.querySelector('[data-ms-id="' + manuscript.id + '"]');
    if (!item) return;
    var meta = item.querySelector('.manuscript-meta');
    if (meta) meta.textContent = manuscriptMeta(manuscript);
  }

  function manuscriptMeta(manuscript) {
    var pages = manuscript.pageCount ? t('meta.pages', { n: manuscript.pageCount }) : '';
    return templateName(manuscript.templateId) + pages + ' · ' + formatTimeAgo(manuscript.updatedAt);
  }

  // ---------- 稿件列表 ----------
  function readRailSort() {
    try {
      var saved = localStorage.getItem(RAIL_SORT_KEY);
      if (saved && isRailSortValue(saved)) railSort = saved;
    } catch (error) { /* 隐私模式按默认顺序 */ }
  }

  function writeRailSort() {
    try { localStorage.setItem(RAIL_SORT_KEY, railSort); } catch (error) { /* ignore */ }
  }

  function readRailSortDirs() {
    try {
      var saved = JSON.parse(localStorage.getItem(RAIL_SORT_DIR_KEY) || 'null');
      if (!saved) return;
      ['manual', 'updated', 'name'].forEach(function(key) {
        if (saved[key] === 'asc' || saved[key] === 'desc') railSortDirs[key] = saved[key];
      });
    } catch (error) { /* 隐私模式用默认方向 */ }
  }

  function writeRailSortDirs() {
    try { localStorage.setItem(RAIL_SORT_DIR_KEY, JSON.stringify(railSortDirs)); } catch (error) { /* ignore */ }
  }

  function railSortLabel(value) {
    if (value === 'updated') return t('rail.sortUpdated');
    if (value === 'name') return t('rail.sortName');
    return t('rail.sortManual');
  }

  function currentRailSortDir() {
    return railSortDirs[railSort] === 'desc' ? 'desc' : 'asc';
  }

  function railSortDirLabel(dir) {
    return t(dir === 'desc' ? 'rail.sortDesc' : 'rail.sortAsc');
  }

  function manuscriptMatchesSearch(manuscript) {
    var query = railSearchQuery.trim().toLowerCase();
    if (!query) return true;
    var fullname = manuscript.data && manuscript.data.fullname ? manuscript.data.fullname : '';
    return [manuscript.name, fullname, templateName(manuscript.templateId)]
      .join('\n').toLowerCase().indexOf(query) !== -1;
  }

  function railOrderedManuscripts() {
    var list = manuscripts.filter(manuscriptMatchesSearch);
    var direction = currentRailSortDir() === 'desc' ? -1 : 1;
    list.sort(function(a, b) {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1;
      if (railSort === 'updated') {
        var diff = Date.parse(a.updatedAt) - Date.parse(b.updatedAt);
        if (diff) return diff * direction;
      } else if (railSort === 'name') {
        var byName = String(a.name).localeCompare(String(b.name), 'zh-Hans-CN', { numeric: true, sensitivity: 'base' });
        if (byName) return byName * direction;
      }
      return (manuscripts.indexOf(a) - manuscripts.indexOf(b)) * direction;
    });
    return list;
  }

  function updateRailSearchClear() {
    var clear = $('manuscript-search-clear');
    if (clear) clear.classList.toggle('hidden', !railSearchQuery);
  }

  function setRailSearch(value) {
    railSearchQuery = value == null ? '' : String(value);
    updateRailSearchClear();
    var list = $('manuscript-list');
    if (list) list.scrollTop = 0;
    renderRail();
  }

  function updateRailSortMenu() {
    var menu = $('rail-sort-menu');
    if (!menu) return;
    var button = $('rail-sort-btn');
    var direction = currentRailSortDir();
    var directionLabel = railSortDirLabel(direction);
    if (button) {
      var label = t('rail.sortTitle') + ' · ' + railSortLabel(railSort) + ' · ' + directionLabel;
      button.title = label;
      button.setAttribute('aria-label', label);
      var icon = button.querySelector('i');
      if (icon) icon.className = 'fa ' + (direction === 'asc' ? 'fa-sort-amount-asc' : 'fa-sort-amount-desc') + ' text-[12px]';
    }
    var dirButton = $('rail-sort-dir');
    if (dirButton) {
      var dirIcon = $('rail-sort-dir-icon');
      var dirLabel = $('rail-sort-dir-label');
      if (dirIcon) dirIcon.className = 'fa ' + (direction === 'asc' ? 'fa-arrow-up' : 'fa-arrow-down') + ' rail-sort-dir-icon';
      if (dirLabel) dirLabel.textContent = directionLabel;
      dirButton.setAttribute('aria-label', t('rail.sortDirection') + '：' + directionLabel);
    }
    menu.querySelectorAll('[data-rail-sort]').forEach(function(option) {
      var current = option.getAttribute('data-rail-sort') === railSort;
      option.classList.toggle('is-current', current);
      option.setAttribute('aria-checked', current ? 'true' : 'false');
    });
  }

  function openRailSortMenu() {
    var menu = $('rail-sort-menu');
    var button = $('rail-sort-btn');
    if (!menu || !button) return;
    closeManuscriptMenu();
    updateRailSortMenu();
    menu.classList.remove('hidden');
    button.classList.add('is-open');
    button.setAttribute('aria-expanded', 'true');
    var rect = button.getBoundingClientRect();
    var width = menu.offsetWidth || 140;
    var height = menu.offsetHeight || 120;
    menu.style.left = Math.max(10, Math.min(rect.right - width, window.innerWidth - width - 10)) + 'px';
    menu.style.top = Math.min(rect.bottom + 6, window.innerHeight - height - 10) + 'px';
  }

  function closeRailSortMenu() {
    var menu = $('rail-sort-menu');
    var button = $('rail-sort-btn');
    if (menu) menu.classList.add('hidden');
    if (button) {
      button.classList.remove('is-open');
      button.setAttribute('aria-expanded', 'false');
    }
  }

  function setRailSort(value) {
    if (!isRailSortValue(value)) return;
    closeRailSortMenu();
    if (railSort === value) return;
    railSort = value;
    writeRailSort();
    updateRailSortMenu();
    var list = $('manuscript-list');
    if (list) list.scrollTop = 0;
    renderRail();
  }

  function toggleRailSortDir() {
    railSortDirs[railSort] = currentRailSortDir() === 'asc' ? 'desc' : 'asc';
    writeRailSortDirs();
    var menu = $('rail-sort-menu');
    var wasOpen = menu && !menu.classList.contains('hidden');
    var list = $('manuscript-list');
    if (list) list.scrollTop = 0;
    renderRail();
    if (wasOpen) openRailSortMenu();
  }

  function toggleManuscriptPin(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    manuscript.pinned = !manuscript.pinned;
    renderRail();
    if (autoSave) writeSnapshotNow();
    showToast(t(manuscript.pinned ? 'toast.pinned' : 'toast.unpinned', { name: manuscript.name }));
  }

  function renderRail() {
    closeManuscriptMenu();
    closeRailSortMenu();
    var count = $('manuscript-count');
    count.textContent = String(manuscripts.length);
    updateRailSearchClear();
    var list = $('manuscript-list');
    var scrollTop = list.scrollTop;
    if (!manuscripts.length) {
      list.innerHTML = '<div class="rail-empty">' + t('rail.empty') + '</div>';
      list.scrollTop = 0;
      return;
    }
    var visible = railOrderedManuscripts();
    if (!visible.length) {
      list.innerHTML = '<div class="rail-empty">' + t('rail.noResults') +
        '<br><button type="button" class="rail-empty-action" data-rail-clear-search>' + t('rail.clearSearch') + '</button></div>';
      list.scrollTop = 0;
      var emptyClear = list.querySelector('[data-rail-clear-search]');
      if (emptyClear) emptyClear.addEventListener('click', function() {
        $('manuscript-search').value = '';
        setRailSearch('');
        $('manuscript-search').focus();
      });
      return;
    }
    list.innerHTML = visible.map(function(manuscript) {
      var active = manuscript.id === activeId ? ' is-active' : '';
      var pinned = manuscript.pinned ? ' is-pinned' : '';
      var pin = manuscript.pinned
        ? '<i class="fa fa-thumb-tack manuscript-pin" title="' + escapeHtml(t('rail.pinned')) + '" aria-label="' + escapeHtml(t('rail.pinned')) + '"></i>'
        : '';
      return '<div class="manuscript-item' + active + pinned + '" data-ms-id="' + manuscript.id + '">' +
        '<span class="manuscript-mark" style="background:' + templateColor(manuscript.templateId) + '"></span>' +
        '<div class="min-w-0 flex-1">' +
          '<div class="manuscript-name" title="' + escapeHtml(manuscript.name) + '">' + escapeHtml(manuscript.name) + '</div>' +
          '<div class="manuscript-meta">' + escapeHtml(manuscriptMeta(manuscript)) + '</div>' +
        '</div>' +
        pin +
        '<button class="manuscript-menu-btn flex items-center justify-center" data-menu-id="' + manuscript.id + '" aria-label="' + t('rail.actions') + '">' +
          '<i class="fa fa-ellipsis-v text-[11px]"></i>' +
        '</button>' +
      '</div>';
    }).join('');

    list.querySelectorAll('.manuscript-item').forEach(function(item) {
      var id = item.getAttribute('data-ms-id');
      item.addEventListener('click', function(event) {
        if (event.target.closest('.manuscript-menu-btn')) return;
        switchManuscript(id);
      });
      var menuButton = item.querySelector('.manuscript-menu-btn');
      if (menuButton) {
        menuButton.addEventListener('click', function(event) {
          event.stopPropagation();
          openManuscriptMenu(id, menuButton);
        });
      }
    });
    list.scrollTop = scrollTop;
  }

  function switchManuscript(id) {
    if (!id || id === activeId) return;
    cancelEntryDrag();
    cancelChipDrag();
    var previousId = activeId;
    commitActive(true);
    flushHistoryRecord();
    activeId = id;
    closeManuscriptMenu();
    var manuscript = activeManuscript();
    if (!manuscript) return;
    applyManuscript(manuscript);
    syncRailSelection(previousId);
    // 稿件切换是明确的一次性动作，不需要等输入防抖，立即重排
    schedulePreview(true);
    if (autoSave) scheduleSnapshot();
    setSaveState(autoSave ? t('save.autosave') : t('save.sessionOnly'));
    closeMobilePanels();
  }

  // 只同步高亮与元信息，避免每次切换都重建整个稿件列表和事件监听
  function syncRailSelection(previousId) {
    closeManuscriptMenu();
    if (railSort !== 'manual') {
      renderRail();
      return;
    }
    $('manuscript-count').textContent = String(manuscripts.length);
    document.querySelectorAll('.manuscript-item').forEach(function(item) {
      item.classList.toggle('is-active', item.getAttribute('data-ms-id') === activeId);
    });
    manuscripts.forEach(function(manuscript) {
      if (manuscript.id === activeId || manuscript.id === previousId) updateActiveMeta(manuscript);
    });
  }

  function openManuscriptMenu(id, button) {
    var menu = $('manuscript-menu');
    var manuscript = findManuscript(id);
    menuManuscriptId = id;
    closeRailSortMenu();
    if (!manuscript) return;
    var pinButton = $('manuscript-menu-pin');
    if (pinButton) {
      var pinLabel = pinButton.querySelector('span');
      if (pinLabel) pinLabel.textContent = t(manuscript.pinned ? 'rail.unpin' : 'rail.pin');
      pinButton.setAttribute('aria-label', t(manuscript.pinned ? 'rail.unpin' : 'rail.pin'));
      pinButton.classList.toggle('is-pinned', Boolean(manuscript.pinned));
    }
    menu.classList.remove('hidden');
    menu.setAttribute('data-menu-ms', id);
    var rect = button.getBoundingClientRect();
    var width = 148;
    var height = menu.offsetHeight || 190;
    menu.style.left = Math.max(10, Math.min(rect.right - width, window.innerWidth - width - 10)) + 'px';
    menu.style.top = Math.max(10, Math.min(rect.bottom + 6, window.innerHeight - height - 10)) + 'px';
  }

  function closeManuscriptMenu() {
    menuManuscriptId = null;
    var menu = $('manuscript-menu');
    if (menu) menu.classList.add('hidden');
  }

  function closeMobilePanels() {
    var rail = document.querySelector('.rail');
    var preview = document.querySelector('.preview-pane');
    var backdrop = $('mobile-backdrop');
    if (rail) rail.classList.remove('is-mobile-open');
    if (preview) preview.classList.remove('is-mobile-open');
    if (backdrop) backdrop.classList.remove('is-open');
    document.body.classList.remove('mobile-panel-open');
  }

  function openMobileRail() {
    closeMobilePanels();
    var rail = document.querySelector('.rail');
    var backdrop = $('mobile-backdrop');
    if (!rail) return;
    rail.classList.add('is-mobile-open');
    if (backdrop) backdrop.classList.add('is-open');
    document.body.classList.add('mobile-panel-open');
  }

  function openMobilePreview() {
    closeMobilePanels();
    var preview = document.querySelector('.preview-pane');
    if (!preview) return;
    preview.classList.add('is-mobile-open');
    document.body.classList.add('mobile-panel-open');
    closeManuscriptMenu();
    setTimeout(function() { fitPreview({ preserveScroll: true }); }, 80);
  }

  function uniqueCopyName(base) {
    var trimmed = text(base).slice(0, 36) || t('editor.untitled');
    var candidate = trimmed + '-copy';
    var index = 2;
    while (manuscripts.some(function(manuscript) { return manuscript.name === candidate; })) {
      candidate = trimmed + '-copy-' + index;
      index += 1;
    }
    return candidate.slice(0, 40);
  }

  function duplicateManuscript(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    commitActive(true);
    flushHistoryRecord();
    var copy = createManuscript(uniqueCopyName(manuscript.name), manuscript.templateId, manuscript.data, manuscript.jdText, manuscript.jdKeywords, manuscript.entryMode);
    var index = manuscripts.indexOf(manuscript);
    manuscripts.splice(index + 1, 0, copy);
    activeId = copy.id;
    applyManuscript(copy);
    renderRail();
    schedulePreview();
    if (autoSave) scheduleSnapshot();
    showToast(t('toast.copied', { name: copy.name }));
  }

  function deleteManuscript(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    pendingImport = null;
    openConfirm({
      title: t('confirm.deleteTitle'),
      message: t('confirm.deleteMessage', { name: manuscript.name }),
      confirmText: t('confirm.deleteOk'),
      onConfirm: function() {
        var index = manuscripts.indexOf(manuscript);
        var wasActive = activeId === manuscript.id;
        if (wasActive) {
          flushHistoryRecord();
          historyPending = false;
        }
        manuscripts.splice(index, 1);
        delete historyByManuscript[manuscript.id];
        try { localStorage.removeItem(AVATAR_KEY_PREFIX + manuscript.id); } catch (error) {}
        if (!manuscripts.length) {
          activeId = null;
          previewPages = [];
          previewSeq += 1;
          $('preview-canvas').innerHTML = '';
          renderRail();
          updateAutoSaveUI();
          showWelcome();
          if (autoSave) writeSnapshotNow();
          return;
        }
        if (wasActive) {
          var next = manuscripts[Math.min(index, manuscripts.length - 1)];
          activeId = next.id;
          applyManuscript(next);
          schedulePreview();
        }
        renderRail();
        if (autoSave) writeSnapshotNow();
        showToast(t('toast.deleted'));
      }
    });
  }

  function openRenameModal(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    commitActive(true);
    renameManuscriptId = id;
    var input = $('rename-name-input');
    input.value = manuscript.name;
    setRenameNameError('');
    showModal('rename-modal');
    input.focus();
    input.select();
  }

  function manuscriptNameError(name, ignoreId) {
    if (!name) return t('name.required');
    if (name.length > 40) return t('name.tooLong');
    var duplicated = manuscripts.some(function(manuscript) {
      return manuscript.id !== ignoreId && manuscript.name === name;
    });
    return duplicated ? t('name.duplicate') : '';
  }

  function renameNameError() {
    return manuscriptNameError(text($('rename-name-input').value), renameManuscriptId);
  }

  function setRenameNameError(message) {
    var input = $('rename-name-input');
    var error = $('rename-name-error');
    input.classList.toggle('is-error', Boolean(message));
    error.classList.toggle('show', Boolean(message));
    setAriaInvalid(input, Boolean(message));
    if (message) error.textContent = message;
  }

  function confirmRename() {
    var manuscript = findManuscript(renameManuscriptId);
    if (!manuscript) {
      hideModal('rename-modal');
      renameManuscriptId = null;
      return;
    }
    var name = text($('rename-name-input').value);
    var error = renameNameError();
    if (error) {
      setRenameNameError(error);
      return;
    }
    manuscript.name = name.slice(0, 40);
    manuscript.updatedAt = nowIso();
    hideModal('rename-modal');
    renameManuscriptId = null;
    renderRail();
    if (activeId === manuscript.id) updateHeader(manuscript);
    if (autoSave) writeSnapshotNow();
    showToast(t('toast.renamed', { name: manuscript.name }));
  }

  // ---------- 切换模板 ----------
  // 只改版式不改内容：卡片封面与「新建稿件」同一套（示例内容渲染第一页），确认后只写回 templateId。
  function openTemplateSwitchModal(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    var list = registry();
    if (list.length < 2) {
      showToast(t('template.onlyOne'), true);
      return;
    }
    if (id === activeId) commitActive(true);
    templateSwitchId = id;
    templateSwitchTemplate = String(manuscript.templateId || list[0].id);
    showModal('template-modal');
    renderTemplateSwitchCards();
    resetTemplateFilter('switch');
  }

  function renderTemplateSwitchCards() {
    var grid = $('template-switch-grid');
    if (!grid) return;
    var list = registry();
    var manuscript = findManuscript(templateSwitchId);
    var currentTemplate = manuscript ? String(manuscript.templateId) : '';
    var count = $('template-switch-count');
    if (count) count.textContent = String(list.length);
    grid.innerHTML = list.map(function(tmpl) {
      var id = String(tmpl.id);
      var selected = id === String(templateSwitchTemplate) ? ' is-selected' : '';
      var tag = id === currentTemplate
        ? '<span class="template-card-tag">' + t('template.current') + '</span>'
        : '';
      return '<button type="button" class="create-card' + selected + '" data-template="' + tmpl.id + '">' +
        '<div class="create-card-preview" id="template-cover-' + tmpl.id + '">' +
          '<div class="create-card-skeleton"></div>' +
        '</div>' +
        '<div class="create-card-info">' +
          '<div class="min-w-0">' +
            '<div class="create-card-name">' + escapeHtml(templateName(tmpl.id)) + '</div>' +
            templateCardFitHtml(tmpl) +
            templateCardTagsHtml(tmpl) +
          '</div>' +
          tag +
          '<span class="create-card-check"><i class="fa fa-check"></i></span>' +
        '</div>' +
      '</button>';
    }).join('');
    grid.querySelectorAll('.create-card').forEach(function(card) {
      card.addEventListener('click', function() {
        var templateId = card.getAttribute('data-template');
        if (templateId === templateSwitchTemplate) return;
        templateSwitchTemplate = templateId;
        syncTemplateSwitchSelection();
      });
    });
    updateTemplateSwitchApply();
    startTemplateSwitchCovers();
  }

  // 只切高亮，不重建卡片，封面保持已渲染好的结果
  function syncTemplateSwitchSelection() {
    var grid = $('template-switch-grid');
    if (grid) {
      grid.querySelectorAll('.create-card').forEach(function(card) {
        card.classList.toggle('is-selected', card.getAttribute('data-template') === String(templateSwitchTemplate));
      });
    }
    updateTemplateSwitchApply();
  }

  function updateTemplateSwitchApply() {
    var button = $('template-switch-apply');
    if (!button) return;
    var manuscript = findManuscript(templateSwitchId);
    var unchanged = Boolean(manuscript) && String(manuscript.templateId) === String(templateSwitchTemplate);
    button.disabled = unchanged;
    button.textContent = unchanged ? t('template.inUse') : t('template.apply');
    var icon = document.createElement('i');
    icon.className = unchanged ? 'fa fa-check-circle-o' : 'fa fa-check';
    button.insertBefore(icon, button.firstChild);
  }

  // 封面按「模板 + 高度」缓存：示例内容固定，切换弹窗反复打开或与新建弹窗共用时都不必重排
  function templateCoverHtml(tmpl, height) {
    var key = String(tmpl.id) + '|' + height;
    if (templateCoverCache[key]) return Promise.resolve(templateCoverCache[key]);
    return window.ResumeLayout.renderResume({
      data: sampleForTemplate(tmpl),
      templateId: tmpl.id,
      lang: 'zh'
    }).then(function(rendered) {
      var html = coverHtml(rendered.pages[0], height);
      templateCoverCache[key] = html;
      return html;
    });
  }

  function startTemplateSwitchCovers() {
    var seq = ++templateSwitchSeq;
    var list = registry();
    (async function() {
      for (var i = 0; i < list.length; i += 1) {
        var tmpl = list[i];
        var target = $('template-cover-' + tmpl.id);
        if (!target) continue;
        try {
          var html = await templateCoverHtml(tmpl, target.clientHeight);
          if (seq !== templateSwitchSeq) return;
          target = $('template-cover-' + tmpl.id);
          if (target) target.innerHTML = html;
        } catch (error) {
          console.error('模板封面生成失败:', error);
          if (seq !== templateSwitchSeq) return;
          target = $('template-cover-' + tmpl.id);
          if (target) target.innerHTML = '<div class="cover-failed text-[10px] text-slate-400 flex items-center justify-center h-full">' + t('create.coverFailed') + '</div>';
        }
      }
    })();
  }

  function applyTemplateSwitch() {
    var manuscript = findManuscript(templateSwitchId);
    if (!manuscript || !templateSwitchTemplate) {
      hideModal('template-modal');
      return;
    }
    if (String(manuscript.templateId) === String(templateSwitchTemplate)) {
      hideModal('template-modal');
      return;
    }
    manuscript.templateId = String(templateSwitchTemplate);
    // 模板变了要立刻失效预览缓存（key 含 templateId，renderVersion 再兜一层）
    manuscript.renderVersion = (manuscript.renderVersion || 0) + 1;
    manuscript.updatedAt = nowIso();
    hideModal('template-modal');
    renderRail();
    if (manuscript.id === activeId) {
      updateHeader(manuscript);
      renderStylePanel();
      schedulePreview(true);
    }
    if (autoSave) writeSnapshotNow();
    showToast(t('toast.templateChanged', { name: manuscript.name, template: templateName(manuscript.templateId) }));
  }

  // ---------- 启动页 / 工作区 ----------
  function showWelcome() {
    $('app-shell').classList.add('hidden');
    $('welcome-screen').classList.remove('hidden');
    document.body.style.overflow = '';
    closeManuscriptMenu();
    updateWelcomeNote();
  }

  function updateWelcomeNote() {
    var note = $('welcome-local-note');
    if (!note) return;
    var span = note.querySelector('span');
    if (!span) return;
    if (autoSave) {
      span.textContent = t('welcome.noteAutosave');
    } else {
      span.textContent = t('welcome.noteSession');
    }
  }

  function enterWorkspace() {
    $('welcome-screen').classList.add('hidden');
    $('app-shell').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    renderRail();
    var manuscript = activeManuscript();
    if (manuscript) {
      applyManuscript(manuscript);
      schedulePreview();
    }
    updateAutoSaveUI();
  }

  // ---------- 界面语言 ----------
  function updateLanguageSwitches() {
    var lang = I18N ? I18N.getLang() : 'zh';
    document.querySelectorAll('.lang-switch [data-lang]').forEach(function(button) {
      var active = button.getAttribute('data-lang') === lang;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function updateCreateCardNames() {
    var grid = $('create-template-grid');
    if (!grid) return;
    grid.querySelectorAll('.create-card').forEach(function(card) {
      var nameEl = card.querySelector('.create-card-name');
      if (nameEl) nameEl.textContent = templateName(card.getAttribute('data-template'));
      var failed = card.querySelector('.cover-failed');
      if (failed) failed.textContent = t('create.coverFailed');
    });
  }

  // 切换语言后刷新所有由 JS 生成、不随静态文案翻译的文本
  function refreshDynamicCopy() {
    updateLanguageSwitches();
    updateWelcomeNote();
    updateAutoSaveUI();
    updateDisplaySummary();
    updateAllManagementSummaries();
    refreshEntryLinkSummaries();
    syncAllEntryVisibilityCopy();
    renderSectionOrderPanel();
    renderStylePanel();
    renderTextStats();
    refreshWritingGuides();
    refreshEntryModeCopy();
    renderJdMatch();
    refreshTemplateFilterCopy();
    renderRail();
    updateRailSortMenu();
    var manuscript = activeManuscript();
    if (manuscript) {
      updateHeader(manuscript);
      updateActiveMeta(manuscript);
      setSaveState(autoSave ? t('save.autosave') : t('save.sessionOnly'));
    }
    updatePreviewMeta();
    if (previewErrorState) renderPreviewErrorCopy();
    if (!$('download-result').classList.contains('hidden')) {
      showDownloadResult(pdfFailures, pdfLastOk, pdfPartial);
    }
    if (previewWarnings.length) {
      $('preview-warning-text').textContent = localizeWarning(previewWarnings[0]);
    }
    if (!$('download-modal').classList.contains('hidden')) renderDownloadList();
    if (!$('create-modal').classList.contains('hidden')) {
      updateCreateCardNames();
      updateCreateSelection();
    }
    if (pendingImport) {
      $('import-summary-title').textContent = t('import.summary', { n: pendingImport.items.length });
    }
    if (!$('template-modal').classList.contains('hidden') && templateSwitchId) {
      // 只改卡片上的文案（模板名 / 当前标记），封面是中文示例内容，不随界面语言重排
      var switchGrid = $('template-switch-grid');
      var currentTemplate = '';
      var switchManuscript = findManuscript(templateSwitchId);
      if (switchManuscript) currentTemplate = String(switchManuscript.templateId);
      if (switchGrid) {
        switchGrid.querySelectorAll('.create-card').forEach(function(card) {
          var id = card.getAttribute('data-template');
          var nameEl = card.querySelector('.create-card-name');
          if (nameEl) nameEl.textContent = templateName(id);
          var info = card.querySelector('.create-card-info');
          var tag = card.querySelector('.template-card-tag');
          if (id === currentTemplate && !tag && info) {
            tag = document.createElement('span');
            tag.className = 'template-card-tag';
            info.insertBefore(tag, info.lastElementChild);
          }
          if (tag) {
            tag.textContent = t('template.current');
            if (id !== currentTemplate) tag.remove();
          }
        });
      }
      updateTemplateSwitchApply();
    }
    document.title = t('app.title');
    renderShortcutSettings();
    renderShortcutHelp();
    var previewRetry = $('preview-error-retry');
    if (previewRetry) previewRetry.textContent = t('preview.retry');
    var previewCopy = $('preview-error-copy');
    if (previewCopy) previewCopy.textContent = t('preview.copyDiagnostics');
    var downloadRetry = $('download-retry-btn');
    if (downloadRetry) downloadRetry.textContent = t('download.retryFailed');
    syncA11yLabels();
    decorateFormAccessibility($('form-panel'));
  }

  function setLanguage(next) {
    if (!I18N) return;
    I18N.setLang(next);
    refreshDynamicCopy();
    // 界面语言即简历语言：预览与 PDF 都按当前语言重排
    schedulePreview();
    scheduleValidation(true);
  }

  function bindLanguageSwitches() {
    document.querySelectorAll('.lang-switch').forEach(function(group) {
      group.addEventListener('click', function(event) {
        var button = event.target.closest('[data-lang]');
        if (!button) return;
        setLanguage(button.getAttribute('data-lang'));
      });
    });
  }

  // 界面语言与简历语言共用同一个偏好（resumecraft.lang）；
  // 排版层只认这一份语言，避免「界面英文、导出还是中文」这类不一致。
  function resumeLang() {
    return I18N && typeof I18N.getLang === 'function' && I18N.getLang() === 'en' ? 'en' : 'zh';
  }

  // ---------- 新建稿件 ----------
  function ensureCreateCards() {
    var grid = $('create-template-grid');
    if (!grid || grid.children.length) return;
    var list = registry();
    $('create-template-count').textContent = String(list.length);
    if (!list.length) {
      grid.innerHTML = '<div class="text-[12px] text-slate-400 py-8 col-span-full text-center">' + t('create.noTemplates') + '</div>';
      return;
    }
    if (!selectedCreateTemplate || !isValidTemplateId(selectedCreateTemplate)) {
      selectedCreateTemplate = String(list[0].id);
    }
    grid.innerHTML = list.map(function(tmpl) {
      var color = templateColor(tmpl.id);
      return '<button type="button" class="create-card" data-template="' + tmpl.id + '" style="--card-color:' + color + '">' +
        '<div class="create-card-preview" id="create-cover-' + tmpl.id + '">' +
          '<div class="create-card-skeleton"></div>' +
        '</div>' +
        '<div class="create-card-info">' +
          '<div class="min-w-0">' +
            '<div class="create-card-name">' + escapeHtml(templateName(tmpl.id)) + '</div>' +
            templateCardFitHtml(tmpl) +
            templateCardTagsHtml(tmpl) +
          '</div>' +
          '<span class="create-card-check"><i class="fa fa-check"></i></span>' +
        '</div>' +
      '</button>';
    }).join('');
    updateCreateSelection();
    startCreateCovers();
  }

  function sampleForTemplate(tmpl) {
    var samples = window.ResumeSamples || {};
    var key = TEMPLATE_SAMPLE_KEYS[String(tmpl.id)];
    if (key && samples[key]) return samples[key];
    var sidebar = SIDEBAR_TEMPLATE_IDS[String(tmpl.id)];
    return sidebar ? samples.sidebar : samples.single;
  }

  function coverHtml(page, previewHeight) {
    var height = previewHeight || 260;
    var scale = height / 1123;
    var width = Math.round(800 * scale);
    return '<div style="width:' + width + 'px;height:' + height + 'px;overflow:hidden;background:#fff;pointer-events:none;">' +
      '<div style="transform:scale(' + scale + ');transform-origin:top left;width:800px;">' +
        page.outerHTML +
      '</div>' +
    '</div>';
  }

  function startCreateCovers() {
    if (createCoversStarted) return;
    createCoversStarted = true;
    var list = registry();
    (async function() {
      for (var i = 0; i < list.length; i += 1) {
        var tmpl = list[i];
        var target = $('create-cover-' + tmpl.id);
        if (!target) continue;
        try {
          // 封面只用于比较版式风格，示例内容是中文，固定按中文排版；与切换模板弹窗共用缓存
          target.innerHTML = await templateCoverHtml(tmpl, target.clientHeight);
        } catch (error) {
          console.error('模板封面生成失败:', error);
          if (target) target.innerHTML = '<div class="cover-failed text-[10px] text-slate-400 flex items-center justify-center h-full">' + t('create.coverFailed') + '</div>';
        }
      }
    })();
  }

  function updateCreateSelection() {
    var grid = $('create-template-grid');
    if (grid) grid.querySelectorAll('.create-card').forEach(function(card) {
      card.classList.toggle('is-selected', card.getAttribute('data-template') === selectedCreateTemplate);
    });
    updateCreateButton();
  }

  function createNameError() {
    return manuscriptNameError(text($('manuscript-name-input').value), null);
  }

  function setCreateNameError(message) {
    var input = $('manuscript-name-input');
    var error = $('manuscript-name-error');
    input.classList.toggle('is-error', Boolean(message));
    error.classList.toggle('show', Boolean(message));
    setAriaInvalid(input, Boolean(message));
    if (message) error.textContent = message;
  }

  function updateCreateButton() {
    var hasTemplate = Boolean(selectedCreateTemplate && isValidTemplateId(selectedCreateTemplate));
    var name = text($('manuscript-name-input').value);
    $('create-manuscript-confirm').disabled = !hasTemplate || !name || Boolean(createNameError());
  }

  function openCreateModal(origin) {
    createOrigin = origin || 'workspace';
    closeMobilePanels();
    if (createOrigin === 'workspace') commitActive(true);
    closeManuscriptMenu();
    showModal('create-modal');
    ensureCreateCards();
    resetTemplateFilter('create');
    $('manuscript-name-input').value = '';
    if ($('create-entry-mode')) $('create-entry-mode').checked = false;
    setCreateNameError('');
    updateCreateSelection();
  }

  function createManuscriptFromModal() {
    var name = text($('manuscript-name-input').value);
    var error = createNameError();
    if (error) {
      setCreateNameError(error);
      return;
    }
    if (!selectedCreateTemplate || !isValidTemplateId(selectedCreateTemplate)) {
      showToast(t('create.selectTemplate'), true);
      return;
    }
    var manuscript = createManuscript(name, selectedCreateTemplate, blankResume(), '', null, Boolean($('create-entry-mode') && $('create-entry-mode').checked));
    manuscripts.push(manuscript);
    flushHistoryRecord();
    activeId = manuscript.id;
    hideModal('create-modal');
    enterWorkspace();
    applyManuscript(manuscript);
    renderRail();
    schedulePreview();
    if (autoSave) writeSnapshotNow();
    focusElement($('fullname'));
    showToast(t('toast.created', { name: manuscript.name }));
  }

  // ---------- 本机保存 ----------
  function readAutoSaveSetting() {
    try { return localStorage.getItem(AUTOSAVE_KEY) === '1'; } catch (error) { return false; }
  }
  function writeAutoSaveSetting(enabled) {
    try { localStorage.setItem(AUTOSAVE_KEY, enabled ? '1' : '0'); return true; } catch (error) { return false; }
  }
  function readSnapshot() {
    try {
      var raw = localStorage.getItem(SNAPSHOT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.format !== DRAFT_FORMAT || !Array.isArray(parsed.manuscripts)) return null;
      var items = parsed.manuscripts.map(function(item) { return sanitizeManuscript(item, t('import.restoredName'), true, parsed.schemaVersion); }).filter(Boolean);
      if (!items.length) return null;
      if (items.some(function(item) { return item.schemaFuture; })) {
        console.warn('自动保存快照来自更高版本，部分字段可能无法识别');
      }
      items.forEach(function(item) {
        if (item.data && !item.data.avatar) {
          try {
            var savedAvatar = localStorage.getItem(AVATAR_KEY_PREFIX + item.id);
            if (savedAvatar && savedAvatar.indexOf('data:image/') === 0) item.data.avatar = savedAvatar;
          } catch (error) {}
        }
      });
      var active = items.some(function(item) { return item.id === parsed.activeId; }) ? parsed.activeId : items[0].id;
      return { manuscripts: items, activeId: active };
    } catch (error) {
      return null;
    }
  }

  function avatarIsSeparated(id, avatar) {
    if (!avatar || avatar.indexOf('data:image/') !== 0) return false;
    try { return localStorage.getItem(AVATAR_KEY_PREFIX + id) === avatar; } catch (error) { return false; }
  }

  function readSeparatedAvatar(id) {
    try {
      var stored = localStorage.getItem(AVATAR_KEY_PREFIX + id);
      return stored && stored.indexOf('data:image/') === 0 ? stored : '';
    } catch (error) {
      return '';
    }
  }

  function buildPayload(embedAvatars) {
    return {
      format: DRAFT_FORMAT,
      version: DRAFT_VERSION,
      // 简历数据自身的结构版本；与包格式 version 分开，旧文件缺省按 0 迁移
      schemaVersion: window.ResumeLayout.SCHEMA_VERSION,
      savedAt: nowIso(),
      activeId: activeId,
      manuscripts: manuscripts.map(function(manuscript) {
        var data = clone(manuscript.data);
        if (avatarIsSeparated(manuscript.id, data.avatar)) {
          // 快照不重复写大头像；导出时必须携带真实头像，避免换设备导入后丢失
          data.avatar = embedAvatars ? readSeparatedAvatar(manuscript.id) : '';
        }
        return {
          id: manuscript.id,
          name: manuscript.name,
          templateId: manuscript.templateId,
          createdAt: manuscript.createdAt,
          updatedAt: manuscript.updatedAt,
          pinned: Boolean(manuscript.pinned),
          entryMode: Boolean(manuscript.entryMode),
          jdText: manuscript.jdText || '',
          jdKeywords: Array.isArray(manuscript.jdKeywords) ? clone(manuscript.jdKeywords) : null,
          data: data
        };
      })
    };
  }

  function writeSnapshotNow() {
    if (!autoSave) return true;
    try {
      // 头像 dataURL 体积大且不常变，拆到独立键，快照本体不再整体重写头像
      manuscripts.forEach(function(manuscript) {
        var avatar = manuscript.data && manuscript.data.avatar;
        if (avatar && avatar.indexOf('data:image/') === 0) {
          // 头像很少变，已存且内容一致时跳过，避免每次快照都重写几 MB 字符串
          var key = AVATAR_KEY_PREFIX + manuscript.id;
          try {
            if (localStorage.getItem(key) !== avatar) localStorage.setItem(key, avatar);
          } catch (error) { /* 空间不足时保留在快照内 */ }
        }
      });
      // 清理已删除稿件的孤儿头像键
      Object.keys(localStorage).forEach(function(key) {
        if (key.indexOf(AVATAR_KEY_PREFIX) === 0 &&
            !manuscripts.some(function(manuscript) { return AVATAR_KEY_PREFIX + manuscript.id === key; })) {
          try { localStorage.removeItem(key); } catch (error) {}
        }
      });
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(buildPayload()));
      setSaveState(t('save.savedAt', { time: formatClock() }), true);
      return true;
    } catch (error) {
      console.error('本机自动保存失败:', error);
      setSaveState(t('save.failed'), false);
      showToast(t('save.quota'), true);
      return false;
    }
  }

  function scheduleSnapshot() {
    if (!autoSave) return;
    clearTimeout(snapshotTimer);
    snapshotTimer = setTimeout(function() { writeSnapshotNow(); }, 600);
  }

  function setSaveState(message, saved) {
    var el = $('save-state');
    if (!el) return;
    el.textContent = message;
    el.classList.toggle('is-saved', Boolean(saved));
  }

  function updateAutoSaveUI() {
    var toggle = $('autosave-toggle');
    var dot = $('autosave-dot');
    var label = $('autosave-status-label');
    var state = $('settings-autosave-state');
    var count = $('settings-manuscript-count');
    if (toggle) toggle.checked = autoSave;
    if (dot) dot.classList.toggle('is-on', autoSave);
    if (label) label.textContent = autoSave ? t('settings.autosaveOn') : t('settings.autosaveOff');
    if (state) state.textContent = autoSave ? t('settings.statusOn') : t('settings.statusOff');
    if (count) count.textContent = t('settings.count', { n: manuscripts.length });
    updateWelcomeNote();
    if (!autoSave) setSaveState(t('save.sessionOnly'));
  }

  function toggleAutoSave() {
    var toggle = $('autosave-toggle');
    if (toggle.checked) {
      autoSave = true;
      if (!writeAutoSaveSetting(true)) {
        autoSave = false;
        toggle.checked = false;
        showToast(t('save.unavailable'), true);
        updateAutoSaveUI();
        return;
      }
      updateAutoSaveUI();
      if (!writeSnapshotNow()) {
        autoSave = false;
        writeAutoSaveSetting(false);
        toggle.checked = false;
        updateAutoSaveUI();
        return;
      }
      showToast(t('save.on'));
      return;
    }

    openConfirm({
      title: t('save.offTitle'),
      message: t('save.offMessage'),
      confirmText: t('save.offOk'),
      onConfirm: function() {
        autoSave = false;
        writeAutoSaveSetting(false);
        try {
          localStorage.removeItem(SNAPSHOT_KEY);
          // 同步清理独立存放的头像，避免隐私残留与空间占用
          Object.keys(localStorage).forEach(function(key) {
            if (key.indexOf(AVATAR_KEY_PREFIX) === 0) localStorage.removeItem(key);
          });
        } catch (error) {}
        updateAutoSaveUI();
        setSaveState(t('save.sessionOnly'));
        showToast(t('save.off'));
      },
      onCancel: function() {
        toggle.checked = true;
        updateAutoSaveUI();
      }
    });
  }

  // ---------- 预览 ----------
  function schedulePreview(immediate) {
    clearTimeout(previewTimer);
    previewSeq += 1;
    previewTimer = setTimeout(function() { renderPreviewNow(); }, immediate ? 0 : 280);
  }

  function updatePreviewMeta() {
    var total = Math.max(previewPages.length, 1);
    $('preview-page-badge').textContent = t('preview.pageBadge', { n: total });
    $('page-total').textContent = String(total);
    var prefix = $('page-label-prefix');
    var suffix = $('page-label-suffix');
    if (prefix) prefix.textContent = t('preview.pagePrefix');
    if (suffix) suffix.textContent = t('preview.pageSuffix');
    var select = $('page-select');
    // 页数没变时只改选中项，避免每次重排都重建一遍 option
    if (select && select.getAttribute('data-total') !== String(total)) {
      var options = '';
      for (var i = 1; i <= total; i += 1) options += '<option value="' + i + '">' + i + '</option>';
      select.innerHTML = options;
      select.setAttribute('data-total', String(total));
    }
    if (select) select.value = String(previewPageIndex + 1);
    $('prev-page-btn').disabled = previewPageIndex <= 0;
    $('next-page-btn').disabled = previewPageIndex >= total - 1;
    renderPagePlanUI();
  }

  function findFormItemConfig(section) {
    for (var i = 0; i < FORM_ITEM_SECTIONS.length; i += 1) {
      if (FORM_ITEM_SECTIONS[i].section === section) return FORM_ITEM_SECTIONS[i];
    }
    return null;
  }

  function formItemIndex(section, item) {
    var config = findFormItemConfig(section);
    var container = config ? $(config.container) : null;
    if (!container || !item) return -1;
    return Array.prototype.indexOf.call(container.querySelectorAll(config.selector), item);
  }

  function formItemForSection(section, index) {
    var config = findFormItemConfig(section);
    var container = config ? $(config.container) : null;
    if (!container) return null;
    return container.querySelectorAll(config.selector)[Math.max(0, index || 0)] || null;
  }

  function formControls(container) {
    if (!container) return [];
    return Array.prototype.slice.call(container.querySelectorAll('input, textarea, select')).filter(function(control) {
      return control.type !== 'hidden' && !control.disabled;
    });
  }

  function basicFieldsForSection(section) {
    var ids = BASIC_SECTION_FIELD_IDS[section] || [];
    return ids.map(function(id) { return $(id); }).filter(Boolean);
  }

  function groupIndex(group) {
    var parts = String(group || '').split(':');
    var value = Number(parts[parts.length - 1]);
    return value >= 0 && value === Math.floor(value) ? value : -1;
  }

  function formContext(section, group, element, itemKey) {
    return {
      section: section,
      group: group,
      itemKey: itemKey || '',
      value: element && typeof element.value === 'string' ? element.value : ''
    };
  }

  function formFieldContext(element) {
    if (!element || !element.closest || !element.closest('#form-panel')) return null;
    var id = element.id || '';
    if (BASIC_FIELD_SECTIONS[id]) {
      var basicSection = BASIC_FIELD_SECTIONS[id];
      return formContext(basicSection, basicSection, element);
    }
    if (id === 'self-intro') {
      return formContext('selfIntro', 'selfIntro', element);
    }
    if (element.closest('#avatar-preview-container') || id === 'avatar-upload') {
      return formContext('profile', 'profile', element);
    }
    var qualificationItem = element.closest('.qualification-item');
    if (qualificationItem) {
      var qualificationIndex = formItemIndex('qualifications', qualificationItem);
      return formContext('certificates', 'qualifications:' + Math.max(0, qualificationIndex), element);
    }
    for (var i = 0; i < FORM_ITEM_SECTIONS.length; i += 1) {
      var config = FORM_ITEM_SECTIONS[i];
      var item = element.closest(config.selector);
      if (!item) continue;
      var index = formItemIndex(config.section, item);
      return formContext(config.section, config.section + ':' + Math.max(0, index), element);
    }
    if (element.classList.contains('skill-input')) return formContext('skills', 'skills', element);
    if (element.classList.contains('honor-input')) {
      var honorIndex = Array.prototype.indexOf.call(document.querySelectorAll('#form-panel .honor-input'), element);
      return formContext('honors', 'honors', element, 'honors:' + Math.max(0, honorIndex));
    }
    if (element.classList.contains('cert-input')) {
      var certIndex = Array.prototype.indexOf.call(document.querySelectorAll('#form-panel .cert-input'), element);
      return formContext('certificates', 'certificates', element, 'certificates:' + Math.max(0, certIndex));
    }
    if (element.classList.contains('transition-skill-input')) {
      return formContext('transition', 'transitionSkills', element);
    }
    if (id === 'career-gap') {
      return formContext('transition', 'transitionGap', element);
    }
    return null;
  }

  function fieldsForPreviewBlock(section, group) {
    if (section === 'profile' || section === 'contact') return basicFieldsForSection(section);
    if (section === 'skills') {
      return Array.prototype.slice.call(document.querySelectorAll('#form-panel .skill-input'));
    }
    if (section === 'transition') {
      if (group === 'transitionSkills') {
        return Array.prototype.slice.call(document.querySelectorAll('#form-panel .transition-skill-input'));
      }
      if (group === 'transitionGap') {
        var careerGap = $('career-gap');
        return careerGap ? [careerGap] : [];
      }
      var trainingIndex = groupIndex(group);
      return formControls(formItemForSection('transition', trainingIndex >= 0 ? trainingIndex : 0));
    }
    if (section === 'honors') {
      return Array.prototype.slice.call(document.querySelectorAll('#form-panel .honor-input'));
    }
    if (section === 'certificates' && /^qualifications:/.test(String(group || ''))) {
      var qualificationIndex = groupIndex(group);
      var qualification = formItemForSection('qualifications', qualificationIndex >= 0 ? qualificationIndex : 0);
      return formControls(qualification);
    }
    if (section === 'certificates') {
      return Array.prototype.slice.call(document.querySelectorAll('#form-panel .cert-input'));
    }
    if (section === 'selfIntro') {
      var selfIntro = $('self-intro');
      return selfIntro ? [selfIntro] : [];
    }
    var config = findFormItemConfig(section);
    if (!config) return [];
    var index = groupIndex(group);
    var item = formItemForSection(section, index >= 0 ? index : 0);
    return formControls(item);
  }

  function normalizeLocatorText(value) {
    return String(value == null ? '' : value).replace(/\s+/g, '').toLowerCase();
  }

  function fieldByClass(fields, className) {
    for (var i = 0; i < fields.length; i += 1) {
      if (fields[i].classList && fields[i].classList.contains(className)) return fields[i];
    }
    return null;
  }

  function chooseFieldForBlock(fields, clickedText, blockId) {
    if (!fields.length) return null;
    var qualificationKind = '';
    // 执业资质一条记录会生成 header/meta/scope 三个块，块 id 的数字是条目索引，
    // 不能像荣誉/证书那样直接拿来当字段索引；先按块类型锁定字段。
    if (blockId) {
      var qualificationMatch = String(blockId).match(/(?:^|:)qualifications:(\d+):(header|meta|scope)(?::|$)/);
      if (qualificationMatch) {
        qualificationKind = qualificationMatch[2];
        if (qualificationKind === 'header') {
          return fieldByClass(fields, 'qualification-name') || fields[0];
        }
        if (qualificationKind === 'scope') {
          return fieldByClass(fields, 'qualification-scope') || fields[fields.length - 1];
        }
      }
      // 荣誉/证书块 id 携带条目索引：同值文本也能定位到正确的输入框
      var indexedMatch = String(blockId).match(/(?:^|:)(honors|certificates):(\d+)(?::|$)/);
      if (indexedMatch) {
        var indexed = fields[Number(indexedMatch[2])];
        if (indexed) return indexed;
      }
    }
    var target = normalizeLocatorText(clickedText);
    if (!target) {
      return qualificationKind === 'meta'
        ? (fieldByClass(fields, 'qualification-number') || fields[0])
        : fields[0];
    }
    var best = null;
    var bestScore = -1;
    fields.forEach(function(field) {
      var value = normalizeLocatorText(field.value);
      if (!value) return;
      var score = -1;
      if (value === target) score = 10000 + value.length;
      else if (target.indexOf(value) !== -1) score = 1000 + value.length;
      else if (value.indexOf(target) !== -1) score = 500 + target.length;
      if (score > bestScore) {
        bestScore = score;
        best = field;
      }
    });
    if (best) return best;
    return qualificationKind === 'meta'
      ? (fieldByClass(fields, 'qualification-number') || fields[0])
      : fields[0];
  }

  function pagesForContext(context) {
    if (!context) return [];
    var pages = [];
    previewPages.forEach(function(page, pageIndex) {
      var blocks = page.querySelectorAll('[data-resume-block]');
      for (var i = 0; i < blocks.length; i += 1) {
        var block = blocks[i];
        if (context.itemKey) {
          var id = block.getAttribute('data-resume-block') || '';
          var match = id.match(/(?:^|:)(honors|certificates|qualifications):(\d+)(?::|$)/);
          if (match && match[1] + ':' + match[2] === context.itemKey) {
            pages.push(pageIndex);
            break;
          }
          continue;
        }
        if (context.section && block.getAttribute('data-resume-section') !== context.section) continue;
        if (context.group && block.getAttribute('data-resume-group') !== context.group) continue;
        pages.push(pageIndex);
        break;
      }
    });
    return pages;
  }

  function choosePageForContext(context) {
    var pages = pagesForContext(context);
    if (!pages.length) return null;
    // 跨页条目：当前页可见其续段时留在当前页，否则回到条目首次出现的页
    return pages.indexOf(previewPageIndex) !== -1 ? previewPageIndex : pages[0];
  }

  function scrollFormToField(field) {
    var scroller = $('form-scroll');
    if (!scroller || !field) return;
    var controlRect = field.getBoundingClientRect();
    var scrollerRect = scroller.getBoundingClientRect();
    var top = scroller.scrollTop + controlRect.top - scrollerRect.top - Math.max(24, Math.round(scroller.clientHeight * 0.26));
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function formFieldHighlightTarget(field) {
    for (var i = 0; i < FORM_ITEM_SECTIONS.length; i += 1) {
      var item = field.closest(FORM_ITEM_SECTIONS[i].selector);
      if (item) return item;
    }
    var chip = field.closest('.skill-item, .honor-item, .cert-item');
    if (chip) return chip;
    return field.parentElement || field;
  }

  function flashFormField(field) {
    if (!field) return;
    if (formLocateTimer) clearTimeout(formLocateTimer);
    document.querySelectorAll('#form-panel .form-locate-flash').forEach(function(element) {
      element.classList.remove('form-locate-flash');
    });
    var target = formFieldHighlightTarget(field);
    if (!target) return;
    target.classList.remove('form-locate-flash');
    void target.offsetWidth;
    target.classList.add('form-locate-flash');
    formLocateTimer = setTimeout(function() {
      target.classList.remove('form-locate-flash');
      formLocateTimer = null;
    }, 1100);
  }

  function focusFormField(field) {
    if (!field) return;
    field.focus({ preventScroll: true });
    if (typeof field.setSelectionRange === 'function') {
      try {
        var end = String(field.value || '').length;
        field.setSelectionRange(end, end);
      } catch {}
    }
    scrollFormToField(field);
    flashFormField(field);
  }

  function flashPreviewElement(target) {
    if (!target) return;
    if (previewLocateTimer) clearTimeout(previewLocateTimer);
    document.querySelectorAll('#preview-canvas .preview-locate-flash').forEach(function(element) {
      element.classList.remove('preview-locate-flash');
    });
    target.classList.remove('preview-locate-flash');
    void target.offsetWidth;
    target.classList.add('preview-locate-flash');
    previewLocateTimer = setTimeout(function() {
      target.classList.remove('preview-locate-flash');
      previewLocateTimer = null;
    }, 950);
  }

  function flashPreviewContext(context) {
    if (!context || !previewPages.length) return;
    var page = previewPages[Math.max(0, Math.min(previewPageIndex, previewPages.length - 1))];
    if (!page) return;
    var target = null;
    var blocks = page.querySelectorAll('[data-resume-block]');
    for (var i = 0; i < blocks.length; i += 1) {
      if (context.group && blocks[i].getAttribute('data-resume-group') === context.group) {
        target = blocks[i];
        break;
      }
    }
    if (!target) {
      for (var j = 0; j < blocks.length; j += 1) {
        if (context.section && blocks[j].getAttribute('data-resume-section') === context.section) {
          target = blocks[j];
          break;
        }
      }
    }
    if (!target) return;
    flashPreviewElement(target);
  }

  function syncPreviewToContext(context) {
    var page = choosePageForContext(context);
    if (page === null) return;
    if (page !== previewPageIndex) showPreviewPage(page);
    flashPreviewContext(context);
  }

  function handleFormFocusIn(event) {
    if (locatingFromPreview) return;
    // D16：隐藏条目不参与预览，聚焦时不再退回到板块标题，避免看起来像定位成功。
    var card = event.target.closest ? event.target.closest('.entry-card.is-entry-hidden') : null;
    if (card && event.target.closest('input, textarea, select')) {
      if (card.getAttribute('data-hidden-hint') !== '1') {
        card.setAttribute('data-hidden-hint', '1');
        showToast(t('toast.entryHiddenLocate'));
      }
      return;
    }
    var context = formFieldContext(event.target);
    if (context) syncPreviewToContext(context);
  }

  function handlePreviewClick(event) {
    var block = event.target.closest ? event.target.closest('[data-resume-block]') : null;
    if (!block) return;
    var anchor = event.target.closest('a');
    if (anchor && (event.metaKey || event.ctrlKey)) return;
    var section = block.getAttribute('data-resume-section') || '';
    var group = block.getAttribute('data-resume-group') || '';
    var fields = fieldsForPreviewBlock(section, group);
    var clickedText = event.target === block ? '' : event.target.textContent;
    if (normalizeLocatorText(clickedText).length < 2) clickedText = block.textContent;
    var field = chooseFieldForBlock(fields, clickedText, block.getAttribute('data-resume-block') || '');
    if (!field) return;
    event.preventDefault();
    locatingFromPreview = true;
    try {
      focusFormField(field);
      flashPreviewElement(block);
    } finally {
      locatingFromPreview = false;
    }
  }

  function capturePreviewScroll() {
    var stage = $('preview-stage');
    if (!stage) return null;
    var maxTop = Math.max(0, stage.scrollHeight - stage.clientHeight);
    var maxLeft = Math.max(0, stage.scrollWidth - stage.clientWidth);
    return {
      top: maxTop > 0 ? Math.max(0, Math.min(1, stage.scrollTop / maxTop)) : 0,
      left: maxLeft > 0 ? Math.max(0, Math.min(1, stage.scrollLeft / maxLeft)) : 0
    };
  }

  function restorePreviewScroll(state) {
    if (!state) return;
    var stage = $('preview-stage');
    if (!stage) return;
    var maxTop = Math.max(0, stage.scrollHeight - stage.clientHeight);
    var maxLeft = Math.max(0, stage.scrollWidth - stage.clientWidth);
    stage.scrollTop = Math.round((state.top || 0) * maxTop);
    stage.scrollLeft = Math.round((state.left || 0) * maxLeft);
  }

  function resetPreviewScroll() {
    var stage = $('preview-stage');
    if (!stage) return;
    stage.scrollTop = 0;
    stage.scrollLeft = 0;
  }

  function previewFitScaleFor(stage) {
    var availableWidth = Math.max(200, stage.clientWidth - 36);
    var availableHeight = Math.max(200, stage.clientHeight - 36);
    var scale = Math.min(availableWidth / 800, availableHeight / 1123);
    return Math.max(0.22, Math.min(scale, 1.22));
  }

  function updatePreviewZoomUI(scale) {
    var label = $('zoom-reset-btn');
    var zoomOut = $('zoom-out-btn');
    var zoomIn = $('zoom-in-btn');
    var percent = Math.round(scale * 100);
    if (label) {
      label.textContent = percent + '%';
      label.title = previewZoomScale === null ? t('preview.zoomFitTitle') : t('preview.zoomResetTitle');
      label.setAttribute('aria-label', t('preview.zoomAria', {
        percent: percent,
        state: previewZoomScale === null ? t('preview.zoomStateFit') : t('preview.zoomStateReset')
      }));
    }
    if (zoomOut) zoomOut.disabled = previewZoomScale === null || scale <= previewFitScale + 0.001;
    if (zoomIn) zoomIn.disabled = scale >= PREVIEW_MAX_ZOOM - 0.001;
  }

  function fitPreview(options) {
    var stage = $('preview-stage');
    var frame = $('preview-frame');
    var scaler = $('preview-scaler');
    if (!stage || !frame || !scaler) return;
    var preserveScroll = Boolean(options && typeof options === 'object' && options.preserveScroll);
    var scrollState = preserveScroll ? capturePreviewScroll() : null;
    previewFitScale = previewFitScaleFor(stage);
    if (previewZoomScale !== null && previewZoomScale < previewFitScale) previewZoomScale = null;
    var scale = previewZoomScale === null ? previewFitScale : Math.min(previewZoomScale, PREVIEW_MAX_ZOOM);
    frame.style.width = Math.round(800 * scale) + 'px';
    frame.style.height = Math.round(1123 * scale) + 'px';
    scaler.style.transform = 'scale(' + scale + ')';
    updatePreviewZoomUI(scale);
    if (scrollState) restorePreviewScroll(scrollState);
  }

  function stepPreviewZoom(direction) {
    var stage = $('preview-stage');
    if (!stage || !$('preview-frame')) return;
    previewFitScale = previewFitScaleFor(stage);
    var current = previewZoomScale === null ? previewFitScale : previewZoomScale;
    var target = null;
    var i;
    if (direction > 0) {
      for (i = 0; i < PREVIEW_ZOOM_STEPS.length; i += 1) {
        if (PREVIEW_ZOOM_STEPS[i] > current + 0.001) {
          target = PREVIEW_ZOOM_STEPS[i];
          break;
        }
      }
    } else {
      for (i = PREVIEW_ZOOM_STEPS.length - 1; i >= 0; i -= 1) {
        if (PREVIEW_ZOOM_STEPS[i] < current - 0.001 && PREVIEW_ZOOM_STEPS[i] >= previewFitScale - 0.001) {
          target = PREVIEW_ZOOM_STEPS[i];
          break;
        }
      }
      if (target === null) target = previewFitScale;
    }
    if (target === null) return;
    previewZoomScale = Math.abs(target - previewFitScale) < 0.001 ? null : Math.min(target, PREVIEW_MAX_ZOOM);
    fitPreview({ preserveScroll: true });
  }

  function resetPreviewZoom() {
    previewZoomScale = null;
    fitPreview({ preserveScroll: true });
  }

  function showPreviewPage(index, scrollState) {
    if (!previewPages.length) return;
    previewPageIndex = Math.max(0, Math.min(index, previewPages.length - 1));
    var canvas = $('preview-canvas');
    canvas.innerHTML = '';
    var frame = document.createElement('div');
    frame.id = 'preview-frame';
    var scaler = document.createElement('div');
    scaler.id = 'preview-scaler';
    scaler.appendChild(previewPages[previewPageIndex]);
    frame.appendChild(scaler);
    canvas.appendChild(frame);
    updatePreviewMeta();
    fitPreview();
    requestAnimationFrame(function() {
      fitPreview();
      if (scrollState) restorePreviewScroll(scrollState);
      else resetPreviewScroll();
    });
  }

  function localizeWarning(message) {
    var value = String(message || '');
    if (!I18N || I18N.getLang() !== 'en') return value;
    var split = /^第 (\d+) 页有无法继续拆分的内容，请检查字号或内容$/.exec(value);
    if (split) return 'Page ' + split[1] + ' has a block too large to split — adjust the font size or content';
    var overflow = /^第 (\d+) 页存在异常溢出$/.exec(value);
    if (overflow) return 'Page ' + overflow[1] + ' overflows its boundary';
    return value;
  }

  function updatePreviewWarning(warnings) {
    var el = $('preview-warning');
    var textEl = $('preview-warning-text');
    previewWarnings = warnings && warnings.length ? warnings.slice() : [];
    if (!warnings || !warnings.length) {
      el.classList.add('hidden');
      return;
    }
    textEl.textContent = localizeWarning(warnings[0]);
    el.classList.remove('hidden');
  }

  // 渲染入口：同一时刻只允许一个排版在跑。渲染期间又来新请求时只置脏，
  // 当前渲染完成后补跑一次（合并连续输入产生的重排），过期渲染不应用结果。
  async function renderPreviewNow() {
    if (previewRenderInFlight) {
      previewRenderPending = true;
      return;
    }
    previewRenderInFlight = true;
    try {
      await doRenderPreview();
    } finally {
      previewRenderInFlight = false;
      if (previewRenderPending) {
        previewRenderPending = false;
        renderPreviewNow();
      }
    }
  }

  function previewCacheKey(manuscript) {
    return manuscript.id + '|' + manuscript.templateId + '|' + resumeLang() + '|' + (manuscript.renderVersion || 0);
  }

  function rememberPreview(key, rendered) {
    previewCache.delete(key);
    previewCache.set(key, { pages: rendered.pages, warnings: rendered.warnings || [] });
    while (previewCache.size > PREVIEW_CACHE_LIMIT) {
      var oldest = previewCache.keys().next().value;
      previewCache.delete(oldest);
    }
  }

  async function doRenderPreview() {
    var manuscript = activeManuscript();
    if (!manuscript) {
      setPreviewRendering(false);
      return;
    }
    var id = manuscript.id;
    var seq = ++previewSeq;
    var previousPageIndex = previewPageIndex;
    var previousScroll = capturePreviewScroll();
    $('preview-page-badge').textContent = t('preview.rendering');
    try {
      var cacheKey = previewCacheKey(manuscript);
      var cached = previewCache.get(cacheKey);
      var rendered;
      if (cached) {
        // 命中缓存：把已排好的页面直接挂回预览，省掉一次完整重排
        rendered = cached;
      } else {
        rendered = await window.ResumeLayout.renderResume({
          data: renderDataFor(manuscript.data),
          templateId: manuscript.templateId,
          lang: resumeLang()
        });
        if (seq !== previewSeq || id !== activeId || previewRenderPending) return;
        rememberPreview(cacheKey, rendered);
      }
      if (seq !== previewSeq || id !== activeId || previewRenderPending) return;
      previewPages = rendered.pages;
      previewDisplayedId = id;
      clearPreviewError();
      if (previewPageIndex >= previewPages.length) previewPageIndex = 0;
      var activeContext = previewResetScrollPending ? null : formFieldContext(document.activeElement);
      var activePage = choosePageForContext(activeContext);
      if (activePage !== null && activePage < previewPages.length) previewPageIndex = activePage;
      manuscript.pageCount = previewPages.length;
      updatePreviewMeta();
      updateStyleHint(previewPages.length);
      var keepScroll = !previewResetScrollPending && previewPageIndex === previousPageIndex;
      showPreviewPage(previewPageIndex, keepScroll ? previousScroll : null);
      previewResetScrollPending = false;
      updatePreviewWarning(rendered.warnings);
      updateActiveMeta(manuscript);
      setPreviewRendering(false);
    } catch (error) {
      if (seq !== previewSeq) return;
      console.error('简历排版失败:', error);
      $('preview-page-badge').textContent = t('preview.failed');
      showPreviewError(error, manuscript);
      setPreviewRendering(false);
    }
  }

  // ---------- 导入 ----------
  function parseDraftFile(raw, fileName) {
    var parsed;
    try { parsed = JSON.parse(raw); } catch (error) { throw new Error(t('import.invalidJson')); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error(t('import.notObject'));

    var items = [];
    if (Array.isArray(parsed.manuscripts)) {
      items = parsed.manuscripts;
    } else if (parsed.format === LEGACY_DRAFT_FORMAT && parsed.data && typeof parsed.data === 'object') {
      items = [{ name: parsed.data.fullname || t('import.fallbackName'), templateId: parsed.templateId, data: parsed.data }];
    } else if (parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
      items = [{ name: parsed.data.fullname || t('import.fallbackName'), templateId: parsed.templateId, data: parsed.data }];
    } else if (DRAFT_KEYS.some(function(key) { return Object.prototype.hasOwnProperty.call(parsed, key); })) {
      items = [{ name: parsed.fullname || t('import.fallbackName'), templateId: null, data: parsed }];
    }
    if (!items.length) throw new Error(t('import.noManuscripts'));

    // 记录导出时正在编辑的稿件位置（v2 整包携带 activeId；单稿/旧格式视为第 0 份）
    var activeIndex = null;
    if (Array.isArray(parsed.manuscripts) && typeof parsed.activeId === 'string' && parsed.activeId) {
      items.forEach(function(item, index) {
        if (text(item.id) === parsed.activeId) activeIndex = index;
      });
    }
    var result = [];
    var activeResultIndex = 0;
    var futureCount = 0;
    items.forEach(function(item, index) {
      var sanitized = sanitizeManuscript(item, fileName ? fileName.replace(/\.json$/i, '') : t('import.fallbackName'), false, parsed.schemaVersion);
      if (!sanitized) return;
      if (sanitized.schemaFuture) futureCount += 1;
      if (activeIndex === index) activeResultIndex = result.length;
      result.push(sanitized);
    });
    if (!result.length) throw new Error(t('import.noValid'));
    return { items: result, activeIndex: activeResultIndex, futureCount: futureCount };
  }

  function sanitizeManuscript(raw, fallbackName, preserveId, schemaVersion) {
    if (!raw || typeof raw !== 'object') return null;
    var source = raw.data && typeof raw.data === 'object' ? raw.data : raw;
    var hasKnown = DRAFT_KEYS.some(function(key) { return Object.prototype.hasOwnProperty.call(source, key); });
    if (!hasKnown) return null;
    var version = raw.schemaVersion != null
      ? raw.schemaVersion
      : (source.schemaVersion != null ? source.schemaVersion : schemaVersion);
    var migration = window.ResumeLayout.migrateResumeData(source, version);
    var data = window.ResumeLayout.normalizeResumeData(migration.data);
    var name = text(raw.name) || data.fullname || fallbackName || t('import.fallbackName');
    var templateId = isValidTemplateId(raw.templateId)
      ? String(raw.templateId)
      : String((registry()[0] || {}).id || '1');
    var createdAt = validIso(raw.createdAt) || nowIso();
    var updatedAt = validIso(raw.updatedAt) || createdAt;
    var jdText = raw.jdText != null ? raw.jdText : source.jdText;
    var jdKeywords = Array.isArray(raw.jdKeywords) ? raw.jdKeywords : (Array.isArray(source.jdKeywords) ? source.jdKeywords : null);
    var result = {
      id: preserveId && text(raw.id) ? text(raw.id) : uid(),
      name: name.slice(0, 40) || t('import.fallbackName'),
      templateId: templateId,
      data: data,
      jdText: jdText == null ? '' : String(jdText),
      jdKeywords: normalizeStoredJdKeywords(jdKeywords),
      createdAt: createdAt,
      updatedAt: updatedAt,
      pageCount: null,
      entryMode: raw.entryMode === true || raw.entryMode === 'true' || raw.entryMode === 1 || raw.entryMode === '1',
      pinned: raw.pinned === true || raw.pinned === 'true' || raw.pinned === 1 || raw.pinned === '1'
    };
    if (migration.future) result.schemaFuture = true;
    return result;
  }

  function openImportPicker() {
    closeMobilePanels();
    $('draft-file-input').value = '';
    $('draft-file-input').click();
  }

  function handleImportFile(file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function() {
      try {
        var parsed = parseDraftFile(String(reader.result), file.name);
        var items = parsed.items;
        pendingImport = { items: items, activeIndex: parsed.activeIndex, futureCount: parsed.futureCount || 0, fileName: file.name };
        $('import-summary-title').textContent = t('import.summary', { n: items.length });
        $('import-file-name').textContent = file.name;
        $('import-names').innerHTML = items.slice(0, 6).map(function(item) {
          return '<span class="import-name-pill">' + escapeHtml(item.name) + '</span>';
        }).join('') + (items.length > 6 ? '<span class="import-name-pill">+' + (items.length - 6) + '</span>' : '');
        var hasExisting = manuscripts.length > 0;
        $('import-options').classList.toggle('hidden', !hasExisting);
        var overwrite = document.querySelector('input[name="import-mode"][value="overwrite"]');
        var append = document.querySelector('input[name="import-mode"][value="append"]');
        if (overwrite) overwrite.checked = !hasExisting;
        if (append) append.checked = hasExisting;
        showModal('import-modal');
      } catch (error) {
        console.error('草稿导入失败:', error);
        showToast(t('import.failed', { message: error.message }), true);
      } finally {
        $('draft-file-input').value = '';
      }
    };
    reader.onerror = function() {
      showToast(t('import.readFailed'), true);
      $('draft-file-input').value = '';
    };
    reader.readAsText(file, 'utf-8');
  }

  function confirmImport() {
    if (!pendingImport) return;
    var hasExisting = manuscripts.length > 0;
    var mode = hasExisting
      ? (document.querySelector('input[name="import-mode"]:checked') || {}).value || 'append'
      : 'overwrite';
    var items = pendingImport.items;
    flushHistoryRecord();
    historyByManuscript = {};
    historyPending = false;
    historyRecordId = '';
    var activeIndex = typeof pendingImport.activeIndex === 'number'
      ? Math.min(Math.max(pendingImport.activeIndex, 0), Math.max(items.length - 1, 0))
      : 0;
    var previousLength = manuscripts.length;
    var futureCount = pendingImport.futureCount || 0;
    if (mode === 'append') {
      var appended = items.map(function(item) {
        var copy = clone(item);
        copy.id = uid();
        return copy;
      });
      manuscripts = manuscripts.concat(appended);
      activeId = appended[activeIndex].id;
    } else {
      manuscripts = items;
      activeId = items[activeIndex].id;
    }
    pendingImport = null;
    hideModal('import-modal');
    enterWorkspace();
    var manuscript = activeManuscript();
    if (manuscript) applyManuscript(manuscript);
    renderRail();
    schedulePreview();
    if (autoSave) writeSnapshotNow();
    focusElement($('fullname'));
    // 头像指向本地文件（非 data:/blob:）时，file:// 下无法把像素写进 PDF，
    // 提前提示用户重新上传，避免导出后头像位空白却不知道为什么
    var pathAvatars = items.filter(function(item) {
      var avatar = item.data && item.data.avatar ? String(item.data.avatar) : '';
      return avatar && !/^(data:|blob:)/i.test(avatar);
    }).length;
    if (futureCount) {
      showToast(t('toast.importedFutureSchema', { n: items.length, m: futureCount }), true);
      return;
    }
    if (pathAvatars) {
      showToast(t('toast.importedPathAvatar', { n: items.length, m: pathAvatars }));
      return;
    }
    showToast(t('toast.imported', {
      n: items.length,
      suffix: mode === 'append' && previousLength ? t('import.appendSuffix') : ''
    }));
  }

  // ---------- 保存草稿 ----------
  function exportWorkspace() {
    if (!manuscripts.length) {
      showToast(t('export.none'), true);
      return;
    }
    commitActive(true);
    var payload = buildPayload(true);
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = t('export.fileAll') + dateStamp() + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    showToast(t('toast.exported', { n: manuscripts.length }));
  }

  // ---------- 下载 PDF ----------
  function selectedManuscripts() {
    return manuscripts.filter(function(manuscript) { return downloadSelection.has(manuscript.id); });
  }

  function renderDownloadList() {
    var list = $('download-list');
    if (!manuscripts.length) {
      list.innerHTML = '<div class="text-[11px] text-slate-400 py-6 text-center">' + t('download.empty') + '</div>';
      updateDownloadUI();
      return;
    }
    list.innerHTML = manuscripts.map(function(manuscript) {
      var selected = downloadSelection.has(manuscript.id) ? ' is-selected' : '';
      return '<button type="button" class="download-row' + selected + '" data-download-id="' + manuscript.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<span class="selection-dot"><i class="fa fa-check"></i></span>' +
        '<span class="min-w-0 flex-1">' +
          '<div class="download-row-name">' + escapeHtml(manuscript.name) + '</div>' +
          '<div class="download-row-meta">' + escapeHtml(templateName(manuscript.templateId)) + (manuscript.pageCount ? t('meta.pages', { n: manuscript.pageCount }) : '') + '</div>' +
        '</span>' +
      '</button>';
    }).join('');
    updateDownloadUI();
  }

  function updateDownloadUI() {
    var rows = document.querySelectorAll('.download-row');
    rows.forEach(function(row) {
      var selected = downloadSelection.has(row.getAttribute('data-download-id'));
      row.classList.toggle('is-selected', selected);
      row.setAttribute('aria-pressed', selected ? 'true' : 'false');
      row.disabled = downloadBusy;
    });
    var count = $('download-selected-count');
    if (count) count.textContent = t('download.selected', { n: downloadSelection.size });
    var all = $('download-select-all');
    if (all) all.textContent = downloadSelection.size === manuscripts.length && manuscripts.length > 0 ? t('download.unselectAll') : t('download.selectAll');
    var zipButton = $('download-zip-btn');
    if (zipButton) zipButton.disabled = downloadBusy || !downloadSelection.size;
    $('download-list').style.opacity = downloadBusy ? '0.6' : '1';
  }

  function openDownloadModal() {
    if (!manuscripts.length) {
      showToast(t('download.noManuscripts'), true);
      return;
    }
    closeMobilePanels();
    commitActive(true);
    downloadSelection = new Set(activeId ? [activeId] : []);
    $('download-progress').textContent = '';
    $('download-progress').classList.remove('is-error');
    clearDownloadResult();
    downloadBusy = false;
    renderDownloadList();
    showModal('download-modal');
  }

  function toggleDownloadSelection(id) {
    if (downloadBusy) return;
    if (downloadSelection.has(id)) downloadSelection.delete(id);
    else downloadSelection.add(id);
    updateDownloadUI();
  }

  function setDownloadBusy(busy, message, isError) {
    downloadBusy = busy;
    var progress = $('download-progress');
    progress.textContent = message || '';
    progress.classList.toggle('is-error', Boolean(isError));
    $('download-cancel-btn').disabled = busy;
    var closeButtons = document.querySelectorAll('#download-modal [data-close]');
    closeButtons.forEach(function(button) { button.disabled = busy; });
    updateDownloadUI();
  }

  function safeFileName(name) {
    var fallback = t('download.fileSafeName');
    return String(text(name) || fallback).replace(/[\/\\:*?"<>|]/g, '').replace(/\.+$/g, '').trim().slice(0, 60) || fallback;
  }

  function waitForPaint() {
    return new Promise(function(resolve) {
      requestAnimationFrame(function() { requestAnimationFrame(resolve); });
    });
  }

  function waitForFonts() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return document.fonts.ready.catch(function() {});
  }

  function imageNeedsInlining(img) {
    var src = img.getAttribute('src') || '';
    return src !== '' && src.indexOf('data:') !== 0 && src.indexOf('blob:') !== 0;
  }

  function canvasIsTainted(canvas) {
    try {
      var context = canvas.getContext('2d');
      if (!context) return false;
      context.getImageData(0, 0, 1, 1);
      return false;
    } catch (error) {
      return Boolean(error) && error.name === 'SecurityError';
    }
  }

  // file:// 下引用本地文件路径的图片（如旧稿里的头像）会污染 canvas，
  // 让 toDataURL 抛 SecurityError。这里只隐藏这类图片（保留版面），
  // 让 PDF 仍能生成，并记录张数用于提示。
  function hideLocalImages(page) {
    var hidden = 0;
    Array.prototype.forEach.call(page.querySelectorAll('img'), function(img) {
      if (!imageNeedsInlining(img)) return;
      img.style.visibility = 'hidden';
      hidden += 1;
    });
    return hidden;
  }

  // 截图分辨率 3 倍：html2canvas 用 canvas 画字，抗锯齿与浏览器预览（DirectWrite）不同，
  // 2 倍下 12px 中文笔画会被压细压淡（模板 1 这类小字多的版式尤其明显）。3 倍时笔画饱满，
  // 观感接近预览；代价是 PDF 体积约 +75%（底图是 JPEG，文字层本身几乎不占体积）。
  var PDF_CAPTURE_SCALE = 3;

  function capturePage(page) {
    return window.html2canvas(page, {
      scale: PDF_CAPTURE_SCALE,
      useCORS: true,
      logging: false,
      backgroundColor: '#FFFFFF',
      width: 800,
      height: 1123
    });
  }

  // ---------- PDF 透明文字层 ----------
  // 从渲染好的简历页提取文本行（Range 量出的真实行矩形），写入 PDF 的透明文字层：
  // 视觉与预览完全一致，但下载后的 PDF 可以搜索、复制，ATS 也能读到文字。
  // 图标字体（Font Awesome）与隐藏元素不进文字层，避免乱码污染搜索。
  var PDF_TEXT_SKIP_TOKENS = ['fa', 'fas', 'far', 'fab', 'fal', 'fad', 'fat'];

  function pdfTextElementSkipped(element) {
    var node = element;
    while (node && node.nodeType === 1) {
      if (node.classList && node.classList.length) {
        for (var classIndex = 0; classIndex < node.classList.length; classIndex += 1) {
          if (PDF_TEXT_SKIP_TOKENS.indexOf(node.classList[classIndex]) !== -1) return true;
        }
      }
      var tagName = node.tagName;
      if (tagName === 'SCRIPT' || tagName === 'STYLE') return true;
      var nodeStyle = window.getComputedStyle(node);
      if (nodeStyle.display === 'none' || nodeStyle.visibility === 'hidden') return true;
      node = node.parentElement;
    }
    return false;
  }

  function normalizePdfLineText(text) {
    return String(text).replace(/\s+/g, ' ').trim();
  }

  function mergePdfLineRects(rectList) {
    var merged = null;
    for (var rectIndex = 0; rectIndex < rectList.length; rectIndex += 1) {
      var rect = rectList[rectIndex];
      if (!rect.width || !rect.height) continue;
      if (!merged) {
        merged = { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
        continue;
      }
      if (rect.top < merged.top) merged.top = rect.top;
      if (rect.bottom > merged.bottom) merged.bottom = rect.bottom;
      if (rect.left < merged.left) merged.left = rect.left;
      if (rect.right > merged.right) merged.right = rect.right;
    }
    return merged;
  }

  function extractPageTextLines(page) {
    var pageRect = page.getBoundingClientRect();
    if (!pageRect.width || !pageRect.height) return [];
    var scaleX = 595.28 / pageRect.width;
    var scaleY = 841.89 / pageRect.height;
    var range = document.createRange();
    var lines = [];
    var walker = document.createTreeWalker(page, NodeFilter.SHOW_TEXT, {
      acceptNode: function(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (pdfTextElementSkipped(node.parentElement)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    var node;
    var current;
    function isSingleLine(startIndex, endIndex) {
      if (endIndex <= startIndex) return true;
      range.setStart(current, startIndex);
      range.setEnd(current, endIndex);
      var rects = range.getClientRects();
      var minTop = Infinity;
      var maxTop = -Infinity;
      var found = false;
      for (var rectIndex = 0; rectIndex < rects.length; rectIndex += 1) {
        var rect = rects[rectIndex];
        if (!rect.width || !rect.height) continue;
        found = true;
        if (rect.top < minTop) minTop = rect.top;
        if (rect.top > maxTop) maxTop = rect.top;
      }
      return !found || maxTop - minTop < 0.75;
    }

    while ((node = walker.nextNode())) {
      current = node;
      var text = node.nodeValue;
      var parent = node.parentElement;
      var fontSize = 12;
      var uppercase = false;
      if (parent) {
        var parentStyle = window.getComputedStyle(parent);
        var parsed = parseFloat(parentStyle.fontSize);
        if (isFinite(parsed) && parsed > 0) fontSize = parsed;
        uppercase = parentStyle.textTransform === 'uppercase';
      }
      var start = 0;
      while (start < text.length) {
        var lineBegin = start;
        var low = start + 1;
        var high = text.length;
        var best = start + 1;
        while (low <= high) {
          var mid = (low + high) >> 1;
          if (isSingleLine(start, mid)) {
            best = mid;
            low = mid + 1;
          } else {
            high = mid - 1;
          }
        }
        var segment = normalizePdfLineText(text.slice(start, best));
        start = best;
        if (!segment) continue;
        if (uppercase) segment = segment.toUpperCase();
        range.setStart(node, lineBegin);
        range.setEnd(node, best);
        var merged = mergePdfLineRects(range.getClientRects());
        if (!merged) continue;
        if (merged.left >= pageRect.right || merged.right <= pageRect.left) continue;
        if (merged.top >= pageRect.bottom || merged.bottom <= pageRect.top) continue;
        lines.push({
          text: segment,
          x: (merged.left - pageRect.left) * scaleX,
          y: (pageRect.bottom - merged.bottom) * scaleY + merged.height * scaleY * 0.22,
          size: fontSize * scaleX
        });
      }
    }
    return lines;
  }

  async function forEachPdfPage(manuscript, callback) {
    var rendered = await window.ResumeLayout.renderResume({
      data: renderDataFor(manuscript.data),
      templateId: manuscript.templateId,
      lang: resumeLang()
    });
    if (!rendered.pages.length) throw new Error(t('download.noPages'));
    await waitForFonts();
    var host = $('pdf-host');
    for (var index = 0; index < rendered.pages.length; index += 1) {
      try {
        host.innerHTML = '';
        host.appendChild(rendered.pages[index]);
        await waitForPaint();
        var canvas = await capturePage(rendered.pages[index]);
        if (canvasIsTainted(canvas)) {
          var hidden = hideLocalImages(rendered.pages[index]);
          if (hidden) {
            pdfSkippedImages += hidden;
            canvas = await capturePage(rendered.pages[index]);
          }
          if (canvasIsTainted(canvas)) throw new Error(t('download.tainted'));
        }
        await callback(canvas, index, rendered.pages.length, rendered.pages[index]);
      } catch (pageError) {
        var wrapped = pageError instanceof Error ? pageError : new Error(String(pageError));
        wrapped.pdfPage = index + 1;
        throw wrapped;
      }
    }
    host.innerHTML = '';
  }

  function crc32Of(bytes) {
    var table = crc32Of.table;
    if (!table) {
      table = new Int32Array(256);
      for (var n = 0; n < 256; n += 1) {
        var remainder = n;
        for (var bit = 0; bit < 8; bit += 1) {
          remainder = (remainder & 1) ? (0xEDB88320 ^ (remainder >>> 1)) : (remainder >>> 1);
        }
        table[n] = remainder;
      }
      crc32Of.table = table;
    }
    var crc = -1;
    for (var index = 0; index < bytes.length; index += 1) {
      crc = (crc >>> 8) ^ table[(crc ^ bytes[index]) & 0xFF];
    }
    return (crc ^ -1) >>> 0;
  }

  // 只存储不压缩（PDF 内已是 JPEG，压缩收益很小），文件名用 UTF-8 标记，
  // Windows 资源管理器可正常显示中文目录名与稿件名。
  function buildZip(entries) {
    var encoder = new TextEncoder();
    var stamp = new Date();
    var dosTime = ((stamp.getHours() << 11) | (stamp.getMinutes() << 5) | (stamp.getSeconds() >> 1)) & 0xFFFF;
    var dosDate = (((stamp.getFullYear() - 1980) << 9) | ((stamp.getMonth() + 1) << 5) | stamp.getDate()) & 0xFFFF;
    var locals = [];
    var directories = [];
    var offset = 0;
    entries.forEach(function(entry) {
      var nameBytes = encoder.encode(entry.name);
      var data = entry.data;
      var crc = crc32Of(data);

      var header = new Uint8Array(30 + nameBytes.length);
      var headerView = new DataView(header.buffer);
      headerView.setUint32(0, 0x04034b50, true);
      headerView.setUint16(4, 20, true);
      headerView.setUint16(6, 0x0800, true);
      headerView.setUint16(8, 0, true);
      headerView.setUint16(10, dosTime, true);
      headerView.setUint16(12, dosDate, true);
      headerView.setUint32(14, crc, true);
      headerView.setUint32(18, data.length, true);
      headerView.setUint32(22, data.length, true);
      headerView.setUint16(26, nameBytes.length, true);
      headerView.setUint16(28, 0, true);
      header.set(nameBytes, 30);
      locals.push(header, data);

      var directory = new Uint8Array(46 + nameBytes.length);
      var directoryView = new DataView(directory.buffer);
      directoryView.setUint32(0, 0x02014b50, true);
      directoryView.setUint16(4, 20, true);
      directoryView.setUint16(6, 20, true);
      directoryView.setUint16(8, 0x0800, true);
      directoryView.setUint16(10, 0, true);
      directoryView.setUint16(12, dosTime, true);
      directoryView.setUint16(14, dosDate, true);
      directoryView.setUint32(16, crc, true);
      directoryView.setUint32(20, data.length, true);
      directoryView.setUint32(24, data.length, true);
      directoryView.setUint16(28, nameBytes.length, true);
      directoryView.setUint16(30, 0, true);
      directoryView.setUint16(32, 0, true);
      directoryView.setUint16(34, 0, true);
      directoryView.setUint16(36, 0, true);
      directoryView.setUint32(38, 0, true);
      directoryView.setUint32(42, offset, true);
      directory.set(nameBytes, 46);
      directories.push(directory);

      offset += header.length + data.length;
    });
    var directorySize = directories.reduce(function(total, part) { return total + part.length; }, 0);
    var end = new Uint8Array(22);
    var endView = new DataView(end.buffer);
    endView.setUint32(0, 0x06054b50, true);
    endView.setUint16(8, entries.length, true);
    endView.setUint16(10, entries.length, true);
    endView.setUint32(12, directorySize, true);
    endView.setUint32(16, offset, true);
    return new Blob(locals.concat(directories, [end]), { type: 'application/zip' });
  }

  function saveBlob(blob, fileName) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 0);
  }

  // 每份稿件只排版/截图一次；每页 JPEG 只编码一次，同时用于「单页 PDF」与「该稿件的合并 PDF」。
  // 每页 PDF 由 js/pdf-writer.js 生成：整页底图 + 透明文字层（可搜索/可复制，视觉不变）。
  // ZIP 结构：分开版本/<稿件>-第N页.pdf，合并版本/<稿件>.pdf（只合并本稿件的页面）。
  function clearDownloadResult() {
    pdfFailures = [];
    pdfRetryIds = [];
    pdfLastOk = 0;
    pdfPartial = false;
    var result = $('download-result');
    if (result) {
      result.classList.add('hidden');
      result.classList.remove('is-partial');
    }
    var title = $('download-result-title');
    if (title) title.textContent = '';
    var summary = $('download-result-summary');
    if (summary) summary.textContent = '';
    var list = $('download-result-list');
    if (list) list.innerHTML = '';
  }

  function downloadErrorMessage(error) {
    var raw = error && error.message ? String(error.message) : '';
    if (!raw || raw === '[object Object]') raw = t('download.errorUnknown');
    return raw.length > 240 ? raw.slice(0, 240) + '…' : raw;
  }

  function downloadFailureText(failure) {
    if (failure.page) {
      return t('download.failurePage', { name: failure.name, page: failure.page, message: failure.message });
    }
    return t('download.failureNoPage', { name: failure.name, message: failure.message });
  }

  function showDownloadResult(failures, okCount, partial) {
    pdfFailures = failures.slice();
    pdfLastOk = okCount;
    pdfPartial = Boolean(partial);
    pdfRetryIds = failures.map(function(failure) { return failure.id; }).filter(Boolean);
    var result = $('download-result');
    if (!result) return;
    result.classList.toggle('is-partial', Boolean(partial) && failures.length > 0);
    result.classList.remove('hidden');
    var title = $('download-result-title');
    if (title) title.textContent = t(partial ? 'download.resultPartial' : (okCount ? 'download.resultFailed' : 'download.allFailed'));
    var summary = $('download-result-summary');
    if (summary) summary.textContent = t('download.resultSummary', { ok: okCount, failed: failures.length });
    var list = $('download-result-list');
    if (list) {
      list.innerHTML = failures.map(function(failure) {
        return '<li>' + escapeHtml(downloadFailureText(failure)) + '</li>';
      }).join('');
    }
    var retry = $('download-retry-btn');
    if (retry) retry.classList.toggle('hidden', !pdfRetryIds.length);
  }

  function retryFailedPdfs() {
    if (downloadBusy || !pdfRetryIds.length) return;
    var ids = pdfRetryIds.slice();
    downloadSelection = new Set(ids);
    renderDownloadList();
    generatePdfBundle(ids);
  }

  async function generatePdfBundle(retryOnlyIds) {
    if (downloadBusy) return;
    var onlyIds = Array.isArray(retryOnlyIds) ? retryOnlyIds.slice() : null;
    var selected = onlyIds
      ? manuscripts.filter(function(manuscript) { return onlyIds.indexOf(manuscript.id) !== -1; })
      : selectedManuscripts();
    if (!selected.length) {
      showToast(t('download.selectAtLeastOne'), true);
      return;
    }
    if (typeof window.html2canvas === 'undefined' || typeof window.ResumePdfWriter === 'undefined') {
      showToast(t('download.pdfMissing'), true);
      return;
    }
    clearDownloadResult();
    setDownloadBusy(true, t('download.preparing'));
    pdfSkippedImages = 0;
    var failures = [];
    var zipFiles = [];
    var pageTotal = 0;
    var mergedTotal = 0;
    var zipSaved = false;
    try {
      var usedNames = {};
      var separateFolder = t('download.folderSeparate') + '/';
      var mergedFolder = t('download.folderMerged') + '/';
      for (var i = 0; i < selected.length; i += 1) {
        var item = selected[i];
        setDownloadBusy(true, t('download.generatingStep', { name: item.name, index: i + 1, total: selected.length }));
        var base = safeFileName(item.name);
        if (usedNames[base]) {
          usedNames[base] += 1;
          base = base + '-' + usedNames[base];
        } else {
          usedNames[base] = 1;
        }
        var mergedPages = [];
        var manuscriptFiles = [];
        var manuscriptPages = 0;
        var skippedBefore = pdfSkippedImages;
        try {
          await forEachPdfPage(item, async function(canvas, index, total, pageElement) {
            var image = window.ResumePdfWriter.jpegFromDataUrl(canvas.toDataURL('image/jpeg', 1.0));
            var pageDefinition = {
              image: image,
              width: canvas.width,
              height: canvas.height,
              lines: extractPageTextLines(pageElement)
            };
            manuscriptFiles.push({
              name: separateFolder + t('download.pageFile', { name: base, n: index + 1 }) + '.pdf',
              data: window.ResumePdfWriter.build([pageDefinition])
            });
            mergedPages.push(pageDefinition);
            manuscriptPages += 1;
          });
          if (!manuscriptPages) throw new Error(t('download.noPagesFor', { name: item.name }));
          zipFiles = zipFiles.concat(manuscriptFiles);
          pageTotal += manuscriptPages;
          zipFiles.push({ name: mergedFolder + base + '.pdf', data: window.ResumePdfWriter.build(mergedPages) });
          mergedTotal += 1;
        } catch (error) {
          pdfSkippedImages = skippedBefore;
          failures.push({
            id: item.id,
            name: item.name,
            page: error && error.pdfPage ? error.pdfPage : null,
            message: downloadErrorMessage(error)
          });
        }
      }
      if (!pageTotal) {
        setDownloadBusy(false, t('download.failed'), true);
        showDownloadResult(failures, 0, false);
        return;
      }
      setDownloadBusy(true, t('download.packing'));
      saveBlob(buildZip(zipFiles), t('download.zipFile') + timeStamp() + '.zip');
      zipSaved = true;
      if (failures.length) {
        setDownloadBusy(false, t('download.partialStatus', { ok: mergedTotal, failed: failures.length }), true);
        showDownloadResult(failures, mergedTotal, true);
        showToast(t('download.partialToast', { pages: pageTotal, failed: failures.length }));
      } else {
        setDownloadBusy(false, t('download.done'));
        if (pdfSkippedImages) showToast(t('download.skippedImages', { n: pdfSkippedImages }));
        else showToast(t('download.zipToast', { pages: pageTotal, manuscripts: mergedTotal }));
        setTimeout(function() {
          if (!downloadBusy) hideModal('download-modal');
        }, 650);
      }
    } catch (error) {
      console.error('PDF 生成失败:', error);
      var unexpected = {
        id: null,
        name: t('download.unknownItem'),
        page: null,
        message: downloadErrorMessage(error)
      };
      if (!failures.length) failures.push(unexpected);
      setDownloadBusy(false, t('download.failed'), true);
      showDownloadResult(failures, zipSaved ? mergedTotal : 0, zipSaved);
      showToast(t('download.failed'), true);
    }
  }

  // ---------- 弹窗 / 提示 ----------
  // 弹窗统一用栈管理：打开时记录触发焦点，键盘 Tab 限制在最上层，
  // 关闭后把焦点还给原按钮；背景用 inert 从 Tab 顺序与读屏树中移出。
  var modalStack = [];
  var MODAL_BACKGROUND_IDS = ['welcome-screen', 'app-shell'];
  var a11yErrorSeq = 0;

  function modalPanelOf(modal) {
    return modal ? modal.querySelector('.modal-panel') : null;
  }

  function topModalEntry() {
    return modalStack.length ? modalStack[modalStack.length - 1] : null;
  }

  function elementIsVisible(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('[inert]')) return false;
    if (el.getAttribute && el.getAttribute('aria-hidden') === 'true') return false;
    if (el.getClientRects && !el.getClientRects().length) return false;
    var style = window.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden';
  }

  function modalFocusables(panel) {
    if (!panel) return [];
    var selector = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
    return Array.prototype.filter.call(panel.querySelectorAll(selector), function(el) {
      if (el.closest('[inert]')) return false;
      if (el.type === 'radio' && el.name) {
        var group = panel.querySelectorAll('input[type="radio"][name="' + el.name.replace(/"/g, '\\"') + '"]');
        var checked = Array.prototype.some.call(group, function(radio) { return radio.checked; });
        if (checked && !el.checked) return false;
        if (!checked && group.length && group[0] !== el) return false;
      }
      return elementIsVisible(el);
    });
  }

  function focusElement(el) {
    if (!el || !el.focus) return false;
    try {
      el.focus({ preventScroll: false });
      return document.activeElement === el;
    } catch (error) {
      return false;
    }
  }

  function initialModalFocus(panel) {
    var preferred = panel ? panel.querySelector('[data-modal-autofocus]') : null;
    if (preferred && elementIsVisible(preferred)) return focusElement(preferred);
    return focusElement(panel);
  }

  function syncModalInert() {
    var hasModal = modalStack.length > 0;
    MODAL_BACKGROUND_IDS.forEach(function(id) {
      var el = $(id);
      if (el) el.inert = hasModal;
    });
    modalStack.forEach(function(entry, index) {
      if (entry.panel) entry.panel.inert = index < modalStack.length - 1;
    });
  }

  function modalFallbackFocus() {
    var candidates = ['new-manuscript-btn', 'fullname', 'welcome-create-btn'];
    for (var i = 0; i < candidates.length; i += 1) {
      var el = $(candidates[i]);
      if (elementIsVisible(el)) return focusElement(el);
    }
    return false;
  }

  function restoreModalFocus(entry) {
    var top = topModalEntry();
    if (top) {
      if (entry.opener && top.panel && top.panel.contains(entry.opener) && elementIsVisible(entry.opener)) {
        focusElement(entry.opener);
        return;
      }
      if (top.panel) {
        initialModalFocus(top.panel);
        return;
      }
    }
    if (entry.opener && elementIsVisible(entry.opener)) {
      focusElement(entry.opener);
      return;
    }
    modalFallbackFocus();
  }

  function showModal(id) {
    var modal = $(id);
    if (!modal) return;
    var panel = modalPanelOf(modal);
    var existing = null;
    modalStack.forEach(function(entry) { if (entry.id === id) existing = entry; });
    if (!existing) {
      var opener = document.activeElement;
      if (opener && panel && panel.contains(opener)) opener = null;
      existing = { id: id, panel: panel, opener: opener };
      modalStack.push(existing);
    }
    modal.classList.remove('hidden');
    syncModalInert();
    if (!modalStack.length || topModalEntry().id === id) {
      initialModalFocus(panel || modal);
    }
  }

  function hideModal(id) {
    if (id === 'download-modal' && downloadBusy) return;
    var modal = $(id);
    if (modal) modal.classList.add('hidden');
    var index = -1;
    var entry = null;
    modalStack.forEach(function(item, i) {
      if (item.id === id) { index = i; entry = item; }
    });
    if (index !== -1) modalStack.splice(index, 1);
    if (id === 'create-modal') createOrigin = 'workspace';
    if (id === 'settings-modal') shortcutRecording = null;
    if (id === 'import-modal') pendingImport = null;
    if (id === 'template-modal') {
      // 关弹窗即中止还在跑的模板预览，避免回到旧渲染结果
      templateSwitchSeq += 1;
      templateSwitchId = null;
      templateSwitchTemplate = null;
    }
    syncModalInert();
    if (entry) restoreModalFocus(entry);
  }

  function openConfirm(options) {
    $('confirm-title').textContent = options.title || t('confirm.defaultTitle');
    $('confirm-message').textContent = options.message || '';
    var ok = $('confirm-ok-btn');
    ok.textContent = options.confirmText || t('confirm.defaultOk');
    ok.classList.add('btn-danger');
    confirmAction = options.onConfirm || null;
    confirmCancelAction = options.onCancel || null;
    showModal('confirm-modal');
  }

  function closeConfirm(triggerCancel) {
    hideModal('confirm-modal');
    var action = confirmAction;
    var cancel = confirmCancelAction;
    confirmAction = null;
    confirmCancelAction = null;
    if (triggerCancel && cancel) cancel();
    else if (!triggerCancel && action) action();
  }

  function trapModalTab(event) {
    var top = topModalEntry();
    var panel = top ? top.panel : null;
    if (!panel) return false;
    var focusables = modalFocusables(panel);
    var active = document.activeElement;
    if (!focusables.length) {
      event.preventDefault();
      focusElement(panel);
      return true;
    }
    var index = focusables.indexOf(active);
    var nextIndex;
    if (event.shiftKey) {
      nextIndex = index === -1 ? focusables.length - 1 : (index <= 0 ? focusables.length - 1 : index - 1);
    } else {
      nextIndex = index === -1 || index >= focusables.length - 1 ? 0 : index + 1;
    }
    event.preventDefault();
    focusElement(focusables[nextIndex]);
    return true;
  }

  // 给表单控件补可读名称：静态基础字段优先用 for/id；动态卡片没有 label for，
  // 在每次渲染后从最近的字段标签/占位符生成 aria-label，切语言时重算。
  function cleanA11yText(value) {
    return String(value || '')
      .replace(/[\s\u00a0]+/g, ' ')
      .replace(/\s*[*＊]\s*/g, ' ')
      .replace(/[：:]\s*$/, '')
      .trim();
  }

  function a11yLabelForControl(control) {
    if (control.labels && control.labels.length) {
      for (var i = 0; i < control.labels.length; i += 1) {
        var explicit = cleanA11yText(control.labels[i].innerText || control.labels[i].textContent);
        if (explicit) return explicit;
      }
    }
    var node = control.parentElement;
    for (var depth = 0; node && depth < 4; depth += 1, node = node.parentElement) {
      var labels = node.querySelectorAll('label, .field-label');
      for (var j = 0; j < labels.length; j += 1) {
        var label = labels[j];
        if (label.contains(control)) continue;
        var text = cleanA11yText(label.innerText || label.textContent);
        if (text && text.length <= 80) return text;
      }
      if (node.classList && node.classList.contains('entry-card')) break;
    }
    return cleanA11yText(control.getAttribute('placeholder') || control.getAttribute('title') || '');
  }

  function a11yErrorIdForControl(control) {
    var node = control.parentElement;
    for (var depth = 0; node && depth < 3; depth += 1, node = node.parentElement) {
      var errors = node.querySelectorAll('.error-message, .field-error');
      for (var i = 0; i < errors.length; i += 1) {
        var error = errors[i];
        if (error.contains(control)) continue;
        if (error.closest('.entry-card')) {
          if (!error.hasAttribute('data-a11y-bound')) {
            a11yErrorSeq += 1;
            error.id = 'a11y-error-' + a11yErrorSeq;
            error.setAttribute('data-a11y-bound', '1');
          }
        } else if (!error.id) {
          a11yErrorSeq += 1;
          error.id = 'a11y-error-' + a11yErrorSeq;
        }
        return error.id;
      }
      if (node.classList && node.classList.contains('entry-card')) break;
    }
    return '';
  }

  function setAriaInvalid(control, invalid) {
    if (!control) return;
    control.setAttribute('aria-invalid', invalid ? 'true' : 'false');
  }

  function decorateFormAccessibility(root) {
    var scope = root || document;
    var controls = scope.querySelectorAll ? scope.querySelectorAll('input, textarea, select') : [];
    Array.prototype.forEach.call(controls, function(control) {
      if (!control || control.type === 'hidden' || control.type === 'file') return;
      var auto = control.getAttribute('data-a11y-auto') === '1';
      if (!auto && (control.hasAttribute('aria-label') || control.hasAttribute('aria-labelledby'))) return;
      var label = a11yLabelForControl(control);
      if (label) {
        control.setAttribute('aria-label', label);
        control.setAttribute('data-a11y-auto', '1');
      }
      if (!control.hasAttribute('aria-describedby')) {
        var errorId = a11yErrorIdForControl(control);
        if (errorId) control.setAttribute('aria-describedby', errorId);
      }
    });
  }

  function syncA11yLabels(root) {
    var scope = root || document;
    scope.querySelectorAll('[data-a11y-label-key]').forEach(function(el) {
      var key = el.getAttribute('data-a11y-label-key');
      if (key) el.setAttribute('aria-label', t(key));
    });
  }

  function showToast(message, isError) {
    var toast = $('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('error', Boolean(isError));
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() { toast.classList.remove('show'); }, 2600);
  }

  // ---------- 键盘快捷键（E11） ----------
  // 浏览器保留 Ctrl+N / Ctrl+T / Ctrl+W，网页拦不住，所以新建与切换模板默认用 Alt；
  // 组合键存本地覆盖表（resumecraft.shortcuts），只记录与默认不同的项，默认值升级后仍能生效。
  var SHORTCUT_KEY = 'resumecraft.shortcuts';
  var SHORTCUT_ACTIONS = [
    { id: 'save', combo: 'Ctrl+S', labelKey: 'shortcut.save' },
    { id: 'import', combo: 'Ctrl+O', labelKey: 'shortcut.import' },
    { id: 'download', combo: 'Ctrl+P', labelKey: 'shortcut.download' },
    { id: 'create', combo: 'Alt+N', labelKey: 'shortcut.create' },
    { id: 'template', combo: 'Alt+T', labelKey: 'shortcut.template' },
    { id: 'help', combo: 'Ctrl+/', labelKey: 'shortcut.help' }
  ];
  var SHORTCUT_RESERVED = [
    'Ctrl+N', 'Ctrl+Shift+N', 'Ctrl+T', 'Ctrl+Shift+T', 'Ctrl+W', 'Ctrl+Shift+W',
    'Ctrl+Tab', 'Ctrl+Shift+Tab', 'Ctrl+Z', 'Ctrl+Shift+Z', 'Ctrl+Y', 'Ctrl+Enter',
    'Alt+F4', 'F5', 'Ctrl+R', 'Ctrl+Shift+R'
  ];
  var shortcutCombos = {};
  var shortcutRecording = null;

  function defaultShortcutCombos() {
    var map = {};
    SHORTCUT_ACTIONS.forEach(function(action) { map[action.id] = action.combo; });
    return map;
  }

  function parseShortcutCombo(combo) {
    var parts = String(combo || '').split('+');
    if (parts.length < 2) return null;
    var parsed = { ctrl: false, alt: false, shift: false, key: parts.pop().toLowerCase() };
    parts.forEach(function(part) {
      if (part === 'Ctrl') parsed.ctrl = true;
      else if (part === 'Alt') parsed.alt = true;
      else if (part === 'Shift') parsed.shift = true;
    });
    return parsed;
  }

  function canonicalShortcut(combo) {
    var parsed = parseShortcutCombo(combo);
    if (!parsed) return '';
    return (parsed.ctrl ? 'Ctrl+' : '') + (parsed.alt ? 'Alt+' : '') +
      (parsed.shift ? 'Shift+' : '') + parsed.key.toUpperCase();
  }

  function isValidShortcutCombo(combo) {
    var parsed = parseShortcutCombo(combo);
    if (!parsed) return false;
    if (!parsed.ctrl && !parsed.alt) return false;
    return /^([A-Z0-9]|F([1-9]|1[0-2]))$/.test(parsed.key.toUpperCase()) || parsed.key === '/';
  }

  function isReservedShortcut(combo) {
    var canonical = canonicalShortcut(combo);
    return SHORTCUT_RESERVED.some(function(item) { return canonicalShortcut(item) === canonical; });
  }

  function shortcutConflict(combo, exceptId) {
    var canonical = canonicalShortcut(combo);
    var found = null;
    SHORTCUT_ACTIONS.forEach(function(action) {
      if (found || action.id === exceptId) return;
      if (canonicalShortcut(shortcutCombos[action.id]) === canonical) found = action;
    });
    return found;
  }

  function readShortcutOverrides() {
    shortcutCombos = defaultShortcutCombos();
    var stored = null;
    try {
      stored = JSON.parse(localStorage.getItem(SHORTCUT_KEY) || 'null');
    } catch (error) { stored = null; }
    if (!stored || typeof stored !== 'object') return;
    SHORTCUT_ACTIONS.forEach(function(action) {
      var combo = stored[action.id];
      if (typeof combo !== 'string' || combo === action.combo) return;
      if (!isValidShortcutCombo(combo) || isReservedShortcut(combo)) return;
      if (shortcutConflict(combo, action.id)) return;
      shortcutCombos[action.id] = canonicalShortcut(combo);
    });
  }

  function writeShortcutOverrides() {
    var overrides = {};
    SHORTCUT_ACTIONS.forEach(function(action) {
      var combo = shortcutCombos[action.id];
      if (combo && combo !== canonicalShortcut(action.combo)) overrides[action.id] = combo;
    });
    try {
      if (Object.keys(overrides).length) localStorage.setItem(SHORTCUT_KEY, JSON.stringify(overrides));
      else localStorage.removeItem(SHORTCUT_KEY);
    } catch (error) { /* ignore */ }
  }

  function normalizeShortcutEvent(event) {
    var key = String(event.key || '');
    if (!key) return '';
    if (key === 'Control' || key === 'Shift' || key === 'Alt' || key === 'Meta' || key === 'Escape' ||
        key === 'Tab' || key === 'CapsLock' || key === 'Dead') return '';
    if (key === ' ') return 'invalid';
    var isFunction = /^F([1-9]|1[0-2])$/.test(key);
    if (!isFunction && key.length !== 1) return 'invalid';
    if (!isFunction && !/[a-z0-9/]/i.test(key)) return 'invalid';
    var parts = [];
    if (event.ctrlKey || event.metaKey) parts.push('Ctrl');
    if (event.altKey) parts.push('Alt');
    if (event.shiftKey) parts.push('Shift');
    if (!parts.length || parts.indexOf('Ctrl') === -1 && parts.indexOf('Alt') === -1) return 'needmod';
    return parts.join('+') + '+' + (isFunction ? key.toUpperCase() : key.toUpperCase());
  }

  function shortcutMatches(event, combo) {
    var parsed = parseShortcutCombo(combo);
    if (!parsed) return false;
    if (Boolean(event.ctrlKey || event.metaKey) !== parsed.ctrl) return false;
    if (Boolean(event.altKey) !== parsed.alt) return false;
    if (Boolean(event.shiftKey) !== parsed.shift) return false;
    return String(event.key || '').toLowerCase() === parsed.key;
  }

  function shortcutAction(id) {
    return SHORTCUT_ACTIONS.filter(function(action) { return action.id === id; })[0] || null;
  }

  function startShortcutRecording(id) {
    shortcutRecording = id;
    renderShortcutSettings();
  }

  function cancelShortcutRecording() {
    if (!shortcutRecording) return;
    shortcutRecording = null;
    renderShortcutSettings();
  }

  function applyShortcutRecording(event) {
    var id = shortcutRecording;
    if (!id) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Escape') {
      cancelShortcutRecording();
      return;
    }
    if (event.repeat) return;
    var normalized = normalizeShortcutEvent(event);
    if (normalized === '') return;
    if (normalized === 'invalid' || normalized === 'needmod') {
      showToast(t('shortcut.invalid'), true);
      return;
    }
    if (isReservedShortcut(normalized)) {
      showToast(t('shortcut.reserved', { combo: normalized }), true);
      return;
    }
    var conflict = shortcutConflict(normalized, id);
    if (conflict) {
      showToast(t('shortcut.conflict', { combo: normalized, name: t(conflict.labelKey) }), true);
      return;
    }
    shortcutCombos[id] = canonicalShortcut(normalized);
    writeShortcutOverrides();
    shortcutRecording = null;
    renderShortcutSettings();
    renderShortcutHelp();
    showToast(t('shortcut.saved', { combo: shortcutCombos[id] }));
  }

  function runShortcutAction(id) {
    if (id === 'save') exportWorkspace();
    else if (id === 'import') openImportPicker();
    else if (id === 'download') openDownloadModal();
    else if (id === 'create') openCreateModal('workspace');
    else if (id === 'template') {
      if (activeId) openTemplateSwitchModal(activeId);
    } else if (id === 'help') openShortcutHelp();
  }

  function renderShortcutSettings() {
    var list = $('shortcut-settings-list');
    if (!list) return;
    list.innerHTML = '';
    SHORTCUT_ACTIONS.forEach(function(action) {
      var recording = shortcutRecording === action.id;
      var row = document.createElement('div');
      row.className = 'shortcut-row' + (recording ? ' is-recording' : '');
      row.setAttribute('data-shortcut-action', action.id);
      var name = document.createElement('span');
      name.className = 'shortcut-name';
      name.textContent = t(action.labelKey);
      row.appendChild(name);
      if (recording) {
        var status = document.createElement('span');
        status.className = 'shortcut-recording';
        status.textContent = t('shortcut.recording');
        row.appendChild(status);
        var cancel = document.createElement('button');
        cancel.type = 'button';
        cancel.className = 'shortcut-edit';
        cancel.textContent = t('shortcut.cancel');
        cancel.addEventListener('click', function() { cancelShortcutRecording(); });
        row.appendChild(cancel);
      } else {
        var combo = document.createElement('span');
        combo.className = 'shortcut-combo';
        combo.textContent = shortcutCombos[action.id];
        row.appendChild(combo);
        var edit = document.createElement('button');
        edit.type = 'button';
        edit.className = 'shortcut-edit';
        edit.textContent = t('shortcut.change');
        edit.addEventListener('click', function() { startShortcutRecording(action.id); });
        row.appendChild(edit);
      }
      list.appendChild(row);
    });
  }

  function renderShortcutHelp() {
    var list = $('shortcut-help-list');
    if (!list) return;
    list.innerHTML = '';
    SHORTCUT_ACTIONS.forEach(function(action) {
      var row = document.createElement('div');
      row.className = 'shortcut-help-row';
      var copy = document.createElement('div');
      copy.className = 'shortcut-help-name';
      copy.textContent = t(action.labelKey);
      if (shortcutCombos[action.id] !== canonicalShortcut(action.combo)) {
        var note = document.createElement('span');
        note.className = 'shortcut-help-note';
        note.textContent = t('shortcut.defaultHint', { combo: action.combo });
        copy.appendChild(note);
      }
      row.appendChild(copy);
      var combo = document.createElement('span');
      combo.className = 'shortcut-combo';
      combo.textContent = shortcutCombos[action.id];
      row.appendChild(combo);
      list.appendChild(row);
    });
    var escRow = document.createElement('div');
    escRow.className = 'shortcut-help-row';
    var escCopy = document.createElement('div');
    escCopy.className = 'shortcut-help-name';
    escCopy.textContent = t('shortcut.esc');
    var escNote = document.createElement('span');
    escNote.className = 'shortcut-help-note';
    escNote.textContent = t('shortcut.fixed');
    escCopy.appendChild(escNote);
    escRow.appendChild(escCopy);
    var escCombo = document.createElement('span');
    escCombo.className = 'shortcut-combo';
    escCombo.textContent = 'Esc';
    escRow.appendChild(escCombo);
    list.appendChild(escRow);
  }

  function openShortcutHelp() {
    renderShortcutHelp();
    showModal('shortcut-modal');
  }

  function bindShortcutEvents() {
    readShortcutOverrides();
    renderShortcutSettings();
    renderShortcutHelp();

    var helpBtn = $('shortcut-help-btn');
    if (helpBtn) helpBtn.addEventListener('click', openShortcutHelp);

    var resetBtn = $('shortcut-reset-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', function() {
        shortcutRecording = null;
        shortcutCombos = defaultShortcutCombos();
        writeShortcutOverrides();
        renderShortcutSettings();
        renderShortcutHelp();
        showToast(t('shortcut.reset'));
      });
    }

    // 录制时用捕获阶段拦住所有按键，避免被浏览器保存/打印或全局快捷键抢走
    document.addEventListener('keydown', function(event) {
      if (!shortcutRecording) return;
      applyShortcutRecording(event);
    }, true);

    document.addEventListener('mousedown', function(event) {
      if (!shortcutRecording) return;
      if (event.target.closest && event.target.closest('#shortcut-settings-list')) return;
      cancelShortcutRecording();
    }, true);

    document.addEventListener('keydown', function(event) {
      if (shortcutRecording) return;
      if (event.isComposing || event.keyCode === 229) return;
      if (event.defaultPrevented || event.repeat) return;
      if ($('app-shell').classList.contains('hidden')) return;
      if (document.querySelector('.modal-backdrop:not(.hidden)')) return;
      var matched = null;
      SHORTCUT_ACTIONS.forEach(function(action) {
        if (matched) return;
        if (shortcutMatches(event, shortcutCombos[action.id])) matched = action.id;
      });
      if (!matched) return;
      event.preventDefault();
      event.stopPropagation();
      runShortcutAction(matched);
    });
  }

  function bindHistoryEvents() {
    var undoBtn = $('undo-btn');
    var redoBtn = $('redo-btn');
    if (undoBtn) undoBtn.addEventListener('click', undo);
    if (redoBtn) redoBtn.addEventListener('click', redo);
    document.addEventListener('keydown', function(event) {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.isComposing) return;
      if ($('app-shell').classList.contains('hidden')) return;
      if (document.querySelector('.modal-backdrop:not(.hidden)')) return;
      var key = String(event.key || '').toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      event.stopPropagation();
      if (key === 'y' || event.shiftKey) redo();
      else undo();
    });
  }

  // ---------- 初始化 ----------
  function bindStaticEvents() {
    $('welcome-create-btn').addEventListener('click', function() { openCreateModal('welcome'); });
    $('welcome-import-btn').addEventListener('click', openImportPicker);
    $('new-manuscript-btn').addEventListener('click', function() { openCreateModal('workspace'); });
    $('import-draft-btn').addEventListener('click', openImportPicker);
    $('save-draft-btn').addEventListener('click', exportWorkspace);
    $('download-pdf-btn').addEventListener('click', openDownloadModal);
    $('preview-error-retry').addEventListener('click', retryPreviewRender);
    $('preview-error-copy').addEventListener('click', copyPreviewDiagnostics);
    $('download-retry-btn').addEventListener('click', retryFailedPdfs);
    $('settings-btn').addEventListener('click', function() {
      closeMobilePanels();
      updateAutoSaveUI();
      renderShortcutSettings();
      showModal('settings-modal');
    });
    $('mobile-rail-btn').addEventListener('click', function(event) {
      event.stopPropagation();
      if (document.querySelector('.rail').classList.contains('is-mobile-open')) closeMobilePanels();
      else openMobileRail();
    });
    $('mobile-preview-btn').addEventListener('click', function(event) {
      event.stopPropagation();
      if (document.querySelector('.preview-pane').classList.contains('is-mobile-open')) closeMobilePanels();
      else openMobilePreview();
    });
    $('mobile-backdrop').addEventListener('click', closeMobilePanels);
    $('autosave-toggle').addEventListener('change', toggleAutoSave);

    $('create-template-grid').addEventListener('click', function(event) {
      var card = event.target.closest('.create-card');
      if (!card) return;
      selectedCreateTemplate = card.getAttribute('data-template');
      updateCreateSelection();
    });
    // 两个弹窗的筛选 chip 走事件委托；重建 chip 不丢监听
    ['create-template-filter', 'template-switch-filter'].forEach(function(id) {
      var box = $(id);
      if (!box) return;
      box.addEventListener('click', function(event) {
        var chip = event.target.closest('.template-filter-chip');
        if (!chip || !box.contains(chip)) return;
        var scope = chip.getAttribute('data-filter-scope');
        var kind = chip.getAttribute('data-filter-kind');
        var value = chip.getAttribute('data-filter-value');
        var state = templateFilterState(scope);
        if (!state || !kind || !value || state[kind] === value) return;
        state[kind] = value;
        renderTemplateFilterBar(scope);
        applyTemplateFilter(scope);
      });
    });
    document.addEventListener('click', function(event) {
      var reset = event.target.closest('[data-template-filter-reset]');
      if (!reset) return;
      resetTemplateFilter(reset.getAttribute('data-template-filter-reset'));
    });
    $('manuscript-name-input').addEventListener('input', function() {
      var error = createNameError();
      setCreateNameError(error && this.value.trim() ? error : (this.value.trim() ? '' : ''));
      updateCreateButton();
    });
    $('create-manuscript-confirm').addEventListener('click', createManuscriptFromModal);

    $('draft-file-input').addEventListener('change', function() {
      if (this.files && this.files[0]) handleImportFile(this.files[0]);
    });
    $('import-confirm-btn').addEventListener('click', confirmImport);

    $('download-list').addEventListener('click', function(event) {
      var row = event.target.closest('.download-row');
      if (!row) return;
      toggleDownloadSelection(row.getAttribute('data-download-id'));
    });
    $('download-select-all').addEventListener('click', function() {
      if (downloadBusy) return;
      if (downloadSelection.size === manuscripts.length) downloadSelection.clear();
      else manuscripts.forEach(function(manuscript) { downloadSelection.add(manuscript.id); });
      updateDownloadUI();
    });
    $('download-zip-btn').addEventListener('click', function() { generatePdfBundle(); });

    $('prev-page-btn').addEventListener('click', function() { showPreviewPage(previewPageIndex - 1); });
    $('next-page-btn').addEventListener('click', function() { showPreviewPage(previewPageIndex + 1); });
    $('page-select').addEventListener('change', function() { showPreviewPage(Number(this.value) - 1); });
    $('zoom-out-btn').addEventListener('click', function() { stepPreviewZoom(-1); });
    $('zoom-in-btn').addEventListener('click', function() { stepPreviewZoom(1); });
    $('zoom-reset-btn').addEventListener('click', resetPreviewZoom);
    $('form-panel').addEventListener('focusin', handleFormFocusIn);
    $('preview-canvas').addEventListener('click', handlePreviewClick);

    $('confirm-ok-btn').addEventListener('click', function() { closeConfirm(false); });
    $('confirm-cancel-btn').addEventListener('click', function() { closeConfirm(true); });

    $('rename-ok-btn').addEventListener('click', confirmRename);
    $('rename-cancel-btn').addEventListener('click', function() {
      hideModal('rename-modal');
      renameManuscriptId = null;
    });
    $('rename-name-input').addEventListener('input', function() {
      var error = renameNameError();
      setRenameNameError(error && this.value.trim() ? error : '');
    });
    $('rename-name-input').addEventListener('keydown', function(event) {
      if (event.key === 'Enter') confirmRename();
    });

    $('template-switch-apply').addEventListener('click', applyTemplateSwitch);

    // 预览页眉上的显式「切换模板」按钮，避免入口藏在三点菜单里找不到
    var switchTemplateBtn = $('switch-template-btn');
    if (switchTemplateBtn) {
      switchTemplateBtn.addEventListener('click', function() {
        if (activeId) openTemplateSwitchModal(activeId);
      });
    }

    // 页眉的模板名也能点，直接开「切换模板」（给当前稿件）
    var headerTemplateChip = $('editor-template-chip');
    if (headerTemplateChip) {
      headerTemplateChip.addEventListener('click', function() {
        if (activeId) openTemplateSwitchModal(activeId);
      });
      headerTemplateChip.addEventListener('keydown', function(event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        if (activeId) openTemplateSwitchModal(activeId);
      });
    }

    document.querySelectorAll('[data-close]').forEach(function(button) {
      button.addEventListener('click', function() {
        var id = button.getAttribute('data-close');
        if (id === 'confirm-modal') closeConfirm(true);
        else if (id === 'download-modal' && downloadBusy) return;
        else hideModal(id);
      });
    });

    document.querySelectorAll('.modal-backdrop').forEach(function(modal) {
      modal.addEventListener('click', function(event) {
        if (event.target !== modal) return;
        if (modal.id === 'confirm-modal') closeConfirm(true);
        else if (modal.id === 'download-modal' && downloadBusy) return;
        else hideModal(modal.id);
      });
    });

    document.addEventListener('click', function(event) {
      if (!event.target.closest('#manuscript-menu') && !event.target.closest('.manuscript-menu-btn')) {
        closeManuscriptMenu();
      }
      if (!event.target.closest('#rail-sort-menu') && !event.target.closest('#rail-sort-btn')) {
        closeRailSortMenu();
      }
    });
    $('manuscript-menu').addEventListener('click', function(event) {
      var action = event.target.closest('[data-menu-action]');
      if (!action || !menuManuscriptId) return;
      var id = menuManuscriptId;
      closeManuscriptMenu();
      if (action.getAttribute('data-menu-action') === 'pin') toggleManuscriptPin(id);
      else if (action.getAttribute('data-menu-action') === 'duplicate') duplicateManuscript(id);
      else if (action.getAttribute('data-menu-action') === 'rename') openRenameModal(id);
      else if (action.getAttribute('data-menu-action') === 'template') openTemplateSwitchModal(id);
      else if (action.getAttribute('data-menu-action') === 'delete') deleteManuscript(id);
    });
    $('manuscript-list').addEventListener('scroll', function() {
      closeManuscriptMenu();
      closeRailSortMenu();
    });

    var manuscriptSearch = $('manuscript-search');
    if (manuscriptSearch) {
      manuscriptSearch.addEventListener('input', function() {
        setRailSearch(manuscriptSearch.value);
      });
      manuscriptSearch.addEventListener('keydown', function(event) {
        if (event.key !== 'Escape') return;
        manuscriptSearch.value = '';
        setRailSearch('');
      });
    }
    var searchClear = $('manuscript-search-clear');
    if (searchClear) {
      searchClear.addEventListener('click', function() {
        if (manuscriptSearch) manuscriptSearch.value = '';
        setRailSearch('');
        if (manuscriptSearch) manuscriptSearch.focus();
      });
    }
    var sortButton = $('rail-sort-btn');
    if (sortButton) {
      sortButton.addEventListener('click', function(event) {
        event.stopPropagation();
        if ($('rail-sort-menu').classList.contains('hidden')) openRailSortMenu();
        else closeRailSortMenu();
      });
    }
    var sortMenu = $('rail-sort-menu');
    if (sortMenu) {
      sortMenu.addEventListener('click', function(event) {
        var option = event.target.closest('[data-rail-sort]');
        if (option) setRailSort(option.getAttribute('data-rail-sort'));
      });
    }
    var sortDirButton = $('rail-sort-dir');
    if (sortDirButton) {
      sortDirButton.addEventListener('click', function(event) {
        event.stopPropagation();
        toggleRailSortDir();
      });
    }

    document.addEventListener('keydown', function(event) {
      if (event.key === 'Tab' && modalStack.length) {
        trapModalTab(event);
        return;
      }
      if (event.key !== 'Escape') return;
      if (shortcutRecording) return;
      var stats = $('text-stats-popover');
      if (stats && !stats.classList.contains('hidden')) {
        closeTextStats();
        return;
      }
      var order = $('order-popover');
      if (order && !order.classList.contains('hidden')) {
        toggleOrderPanel(false);
        return;
      }
      var display = $('display-popover');
      if (display && !display.classList.contains('hidden')) {
        display.classList.add('hidden');
        var displayBtn = $('display-settings-btn');
        if (displayBtn) displayBtn.setAttribute('aria-expanded', 'false');
        return;
      }
      var topEntry = topModalEntry();
      if (!topEntry) return;
      if (topEntry.id === 'confirm-modal') closeConfirm(true);
      else if (topEntry.id === 'download-modal' && downloadBusy) return;
      else hideModal(topEntry.id);
    });

    var stage = $('preview-stage');
    if (window.ResizeObserver) {
      new window.ResizeObserver(function() {
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        resizeFrame = requestAnimationFrame(function() { fitPreview({ preserveScroll: true }); });
      }).observe(stage);
    }
    window.addEventListener('resize', function() {
      if (window.innerWidth > 900) closeMobilePanels();
      requestAnimationFrame(function() { fitPreview({ preserveScroll: true }); });
    });
    window.addEventListener('beforeunload', function() {
      if (!autoSave) return;
      commitActive(true);
      writeSnapshotNow();
    });
    // beforeunload 在移动端与 bfcache 下不可靠，pagehide 兜底防丢最后几秒的输入
    window.addEventListener('pagehide', function() {
      if (!autoSave) return;
      commitActive(true);
      writeSnapshotNow();
    });
  }

  function init() {
    // 先把日期输入升级为只读选择器，再抓取表单原型；这样后续克隆条目也带选择器。
    enhanceDateInputs(document);
    // 先按中文抓取表单原型，切语言后再翻译；这样英文模式下新建的条目切回中文不会残留英文
    capturePrototypes();
    if (I18N) I18N.init();
    bindEntryButtons();
    bindManagementToggles();
    bindChipButtons();
    bindFormEvents();
    bindEntryOrdering();
    bindChipOrdering();
    bindDatePickerEvents();
    bindStaticEvents();
    bindHistoryEvents();
    bindShortcutEvents();
    bindLanguageSwitches();
    bindTextStats();
    bindWritingGuides();
    bindEntryMode();
    bindJdMatch();
    updateLanguageSwitches();
    // 语言已合并为一份偏好，清掉历史上单独的简历语言键，避免两套语言打架
    try { localStorage.removeItem('resumecraft.resumeLang'); } catch (error) { /* ignore */ }
    document.body.dataset.appReady = '1';

    autoSave = readAutoSaveSetting();
    readRailSort();
    readRailSortDirs();
    updateRailSortMenu();
    updateAutoSaveUI();
    syncA11yLabels();
    decorateFormAccessibility($('form-panel'));

    if (autoSave) {
      var restored = readSnapshot();
      if (restored) {
        manuscripts = restored.manuscripts;
        activeId = restored.activeId;
        enterWorkspace();
        decorateFormAccessibility($('form-panel'));
        setSaveState(t('save.restored'), true);
        return;
      }
    }

    showWelcome();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
