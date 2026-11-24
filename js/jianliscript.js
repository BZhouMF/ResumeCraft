// ResumeCraft 多稿件工作台
// 入口：新建 / 导入 → 三栏工作区（稿件管理、表单、实时预览）
(function() {
  'use strict';

  var DRAFT_FORMAT = 'resumecraft-workspace';
  var DRAFT_VERSION = 2;
  var LEGACY_DRAFT_FORMAT = 'resumecraft-draft';
  var SNAPSHOT_KEY = 'resumecraft.workspace.v2';
  var AUTOSAVE_KEY = 'resumecraft.autosave';
  var AVATAR_KEY_PREFIX = 'resumecraft.avatar.';
  var DRAFT_KEYS = [
    'fullname', 'age', 'politicalStatus', 'phone', 'email', 'jobIntention',
    'address', 'website', 'avatar', 'education', 'experience', 'projects',
    'campus', 'papers', 'patents', 'copyrights', 'skills', 'honors',
    'certificates', 'selfIntro'
  ];
  var SIDEBAR_TEMPLATE_IDS = { '1': true, '3': true, '4': true, '7': true, '8': true };
  var BASIC_FIELD_SECTIONS = {
    fullname: 'profile',
    age: 'profile',
    'political-status': 'profile',
    'job-intention': 'profile',
    phone: 'contact',
    email: 'contact',
    website: 'contact',
    address: 'contact'
  };
  var BASIC_SECTION_FIELD_IDS = {
    profile: ['fullname', 'age', 'political-status', 'job-intention'],
    contact: ['phone', 'email', 'website', 'address']
  };
  var FORM_ITEM_SECTIONS = [
    { section: 'education', selector: '.education-item', container: 'education-container' },
    { section: 'experience', selector: '.experience-item', container: 'experience-container' },
    { section: 'projects', selector: '.project-item', container: 'project-container' },
    { section: 'campus', selector: '.campus-item', container: 'campus-container' },
    { section: 'papers', selector: '.paper-item', container: 'paper-container' },
    { section: 'patents', selector: '.patent-item', container: 'patent-container' },
    { section: 'copyrights', selector: '.copyright-item', container: 'copyright-container' }
  ];

  var ENTRY_CONFIGS = {
    education: {
      container: 'education-container', itemClass: 'education-item', addButton: 'add-education',
      fields: [
        ['.education-start', 'start'], ['.education-end', 'end'], ['.education-school', 'school'],
        ['.education-major', 'major'], ['.education-courses', 'courses']
      ]
    },
    experience: {
      container: 'experience-container', itemClass: 'experience-item', addButton: 'add-experience',
      fields: [
        ['.experience-start', 'start'], ['.experience-end', 'end'], ['.experience-company', 'company'],
        ['.experience-position', 'position'], ['.experience-description', 'description']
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
    papers: {
      container: 'paper-container', itemClass: 'paper-item', addButton: 'add-paper',
      fields: [
        ['.paper-title', 'title'], ['.paper-journal', 'journal'], ['.paper-date', 'date'],
        ['.paper-author-order', 'authorOrder'], ['.paper-index-type', 'indexType'], ['.paper-doi', 'doi']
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
    }
  };

  var CHIP_CONFIGS = {
    skills: { container: 'skills-container', itemClass: 'skill-item', inputClass: 'skill-input', removeClass: 'remove-skill' },
    honors: { container: 'honors-container', itemClass: 'honor-item', inputClass: 'honor-input', removeClass: 'remove-honor' },
    certificates: { container: 'certificates-container', itemClass: 'cert-item', inputClass: 'cert-input', removeClass: 'remove-cert' }
  };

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
  var previewRenderInFlight = false;
  var previewRenderPending = false;
  var previewZoomScale = null;
  var previewFitScale = 1;
  var previewResetScrollPending = false;
  var previewSectionPages = {};
  var previewGroupPages = {};
  var previewItemPages = {};
  var locatingFromPreview = false;
  var formLocateTimer = null;
  var previewLocateTimer = null;
  var PREVIEW_ZOOM_STEPS = [
    0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.1,
    1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2
  ];
  var PREVIEW_MAX_ZOOM = PREVIEW_ZOOM_STEPS[PREVIEW_ZOOM_STEPS.length - 1];
  var formDebounce = null;
  var snapshotTimer = null;
  var toastTimer = null;
  var downloadSelection = new Set();
  var downloadBusy = false;
  var pendingImport = null;
  var confirmAction = null;
  var confirmCancelAction = null;
  var menuManuscriptId = null;
  var renameManuscriptId = null;
  var prototypes = {};
  var resizeFrame = null;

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
  function uid() { return 'ms_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateStamp() {
    var d = new Date();
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
  }
  function formatClock(value) {
    var d = value ? new Date(value) : new Date();
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function formatTimeAgo(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return '刚刚';
    var diff = Date.now() - d.getTime();
    if (diff < 60 * 1000) return '刚刚';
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
    var t = templateById(id);
    return t ? t.name : '未选择版式';
  }
  function templateColor(id) {
    var template = window.ResumeTemplates && window.ResumeTemplates[String(id)];
    return template && template.colors ? template.colors.main : '#165DFF';
  }
  function blankResume() {
    return {
      fullname: '', age: '', politicalStatus: '', phone: '', email: '', jobIntention: '',
      address: '', website: '', avatar: null, education: [], experience: [], projects: [],
      campus: [], papers: [], patents: [], copyrights: [], skills: '', honors: '',
      certificates: '', selfIntro: ''
    };
  }
  function createManuscript(name, templateId, data) {
    return {
      id: uid(),
      name: name,
      templateId: String(templateId),
      data: clone(data || blankResume()),
      createdAt: nowIso(),
      updatedAt: nowIso(),
      pageCount: null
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
    prototypes.papers = document.querySelector('.paper-item').cloneNode(true);
    prototypes.patents = document.querySelector('.patent-item').cloneNode(true);
    prototypes.copyrights = document.querySelector('.copyright-item').cloneNode(true);
    prototypes.skills = document.querySelector('.skill-item').cloneNode(true);
    prototypes.honors = document.querySelector('.honor-item').cloneNode(true);
    prototypes.certificates = document.querySelector('.cert-item').cloneNode(true);
  }

  function newEntry(kind) {
    var config = ENTRY_CONFIGS[kind];
    var item = prototypes[kind].cloneNode(true);
    item.querySelectorAll('input, textarea').forEach(function(el) { el.value = ''; });
    item.querySelectorAll('select').forEach(function(el) { el.selectedIndex = 0; });
    bindEntryRemove(item, kind);
    return item;
  }

  function bindEntryRemove(item, kind) {
    var button = item.querySelector('.remove-item');
    if (!button) return;
    button.addEventListener('click', function() {
      if (!confirm('确定要删除这条记录吗？')) return;
      item.remove();
      ensureEntryPlaceholder(kind);
      onFormMutation();
    });
  }

  function ensureEntryPlaceholder(kind) {
    var config = ENTRY_CONFIGS[kind];
    var container = $(config.container);
    if (container && !container.querySelector('.' + config.itemClass)) {
      container.appendChild(newEntry(kind));
    }
  }

  function fillEntries(kind, records) {
    var config = ENTRY_CONFIGS[kind];
    var container = $(config.container);
    if (!container) return;
    container.innerHTML = '';
    var list = Array.isArray(records) ? records : [];
    if (!list.length) {
      container.appendChild(newEntry(kind));
      return;
    }
    list.forEach(function(record) {
      var item = newEntry(kind);
      config.fields.forEach(function(pair) {
        var input = item.querySelector(pair[0]);
        if (!input) return;
        var value = record && record[pair[1]];
        input.value = value === undefined || value === null ? '' : String(value);
      });
      container.appendChild(item);
    });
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
        if (value) hasValue = true;
      });
      if (hasValue) list.push(record);
    });
    return list;
  }

  function bindEntryButtons() {
    Object.keys(ENTRY_CONFIGS).forEach(function(kind) {
      var button = $(ENTRY_CONFIGS[kind].addButton);
      if (!button) return;
      button.addEventListener('click', function() {
        $(ENTRY_CONFIGS[kind].container).appendChild(newEntry(kind));
        onFormMutation();
      });
    });
  }

  // ---------- 技能 / 荣誉 / 证书 ----------
  function updateChipRemoveButtons(kind) {
    var config = CHIP_CONFIGS[kind];
    var items = document.querySelectorAll('.' + config.itemClass);
    items.forEach(function(item) {
      var button = item.querySelector('.' + config.removeClass);
      if (!button) return;
      if (items.length <= 1) button.classList.add('hidden');
      else button.classList.remove('hidden');
    });
  }

  function addChip(kind, value) {
    var config = CHIP_CONFIGS[kind];
    var container = $(config.container);
    var item = prototypes[kind].cloneNode(true);
    var input = item.querySelector('.' + config.inputClass);
    input.value = value || '';
    var remove = item.querySelector('.' + config.removeClass);
    remove.addEventListener('click', function() {
      item.remove();
      if (!container.querySelector('.' + config.itemClass)) addChip(kind, '');
      updateChipRemoveButtons(kind);
      onFormMutation();
    });
    container.appendChild(item);
    updateChipRemoveButtons(kind);
  }

  function fillChips(kind, values, pattern) {
    var config = CHIP_CONFIGS[kind];
    var container = $(config.container);
    container.innerHTML = '';
    var list = [];
    if (Array.isArray(values)) {
      list = values.map(function(v) { return String(v || '').trim(); }).filter(Boolean);
    } else if (typeof values === 'string' && values) {
      list = values.split(pattern).map(function(v) { return v.trim(); }).filter(Boolean);
    }
    if (!list.length) list.push('');
    list.forEach(function(value) { addChip(kind, value); });
    updateChipRemoveButtons(kind);
  }

  function bindChipButtons() {
    $('add-skill').addEventListener('click', function() { addChip('skills', ''); onFormMutation(); });
    $('add-honor').addEventListener('click', function() { addChip('honors', ''); onFormMutation(); });
    $('add-cert').addEventListener('click', function() { addChip('certificates', ''); onFormMutation(); });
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
      showToast('请选择图片文件', true);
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
          showToast('头像处理失败，请换一张图', true);
        }
      };
      image.onerror = function() { showToast('头像图片无法读取', true); };
      image.src = String(reader.result);
    };
    reader.onloaderror = function() { showToast('头像读取失败', true); };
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

  function collectFormData() {
    var data = {
      fullname: fieldValue('fullname'),
      age: fieldValue('age'),
      politicalStatus: fieldValue('political-status'),
      phone: fieldValue('phone'),
      email: fieldValue('email'),
      jobIntention: fieldValue('job-intention'),
      address: fieldValue('address'),
      website: fieldValue('website'),
      avatar: $('avatar-preview').classList.contains('hidden') ? null : $('avatar-preview').getAttribute('src'),
      education: readEntries('education'),
      experience: readEntries('experience'),
      projects: readEntries('projects'),
      campus: readEntries('campus'),
      papers: readEntries('papers'),
      patents: readEntries('patents'),
      copyrights: readEntries('copyrights'),
      skills: readChipValues('skills').join(', '),
      honors: readChipValues('honors').join('\n'),
      certificates: readChipValues('certificates').join('\n'),
      selfIntro: fieldValue('self-intro')
    };
    return data;
  }

  function commitActive(silent) {
    var manuscript = activeManuscript();
    if (!manuscript) return null;
    manuscript.data = collectFormData();
    manuscript.updatedAt = nowIso();
    updateActiveMeta(manuscript);
    if (autoSave) scheduleSnapshot();
    if (!silent) setSaveState(autoSave ? '正在保存…' : '仅本次会话');
    return manuscript;
  }

  function resetValidation() {
    document.querySelectorAll('.error-message').forEach(function(el) { el.classList.add('hidden'); });
    document.querySelectorAll('.form-input-error').forEach(function(el) { el.classList.remove('form-input-error'); });
  }

  function onFormMutation() {
    if (!activeManuscript()) return;
    commitActive(true);
    schedulePreview();
    if (autoSave) scheduleSnapshot();
  }

  function bindFormEvents() {
    var formPanel = $('form-panel');
    formPanel.addEventListener('input', function(event) {
      if (event.target && event.target.id === 'fullname') {
        var nameError = $('fullname-error');
        if (nameError) nameError.classList.toggle('hidden', Boolean(event.target.value.trim()));
      }
      if (!activeManuscript()) return;
      setSaveState(autoSave ? '正在保存…' : '仅本次会话');
      clearTimeout(formDebounce);
      formDebounce = setTimeout(function() {
        commitActive(true);
        schedulePreview();
      }, 260);
    });
    formPanel.addEventListener('change', function(event) {
      if (!activeManuscript()) return;
      clearTimeout(formDebounce);
      formDebounce = setTimeout(function() {
        commitActive(true);
        schedulePreview();
      }, 260);
    });

    $('phone').addEventListener('input', function() {
      this.value = this.value.replace(/\D/g, '');
      var error = $('phone-error');
      if (this.value.trim() && !isValidChinesePhone(this.value.trim())) {
        error.classList.remove('hidden');
        this.classList.add('form-input-error');
      } else {
        error.classList.add('hidden');
        this.classList.remove('form-input-error');
      }
    });

    $('email').addEventListener('input', function() {
      this.value = this.value.replace(/[^a-zA-Z0-9@.]/g, '');
      var error = $('email-error');
      var valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value.trim());
      if (this.value.trim() && !valid) {
        error.classList.remove('hidden');
        this.classList.add('form-input-error');
      } else {
        error.classList.add('hidden');
        this.classList.remove('form-input-error');
      }
    });

    $('avatar-preview-container').addEventListener('click', function() {
      $('avatar-upload').click();
    });
    $('avatar-upload').addEventListener('change', function() {
      if (this.files && this.files[0]) processAvatar(this.files[0]);
      this.value = '';
    });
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

  function applyManuscript(manuscript) {
    if (!manuscript) return;
    var data = manuscript.data || {};
    setFieldValue('fullname', data.fullname);
    setFieldValue('age', data.age);
    setFieldValue('political-status', data.politicalStatus);
    setFieldValue('phone', data.phone);
    setFieldValue('email', data.email);
    setFieldValue('job-intention', data.jobIntention);
    setFieldValue('address', data.address);
    setFieldValue('website', data.website);
    setFieldValue('self-intro', data.selfIntro);
    setAvatar(data.avatar);

    fillEntries('education', data.education);
    fillEntries('experience', data.experience);
    fillEntries('projects', data.projects);
    fillEntries('campus', data.campus);
    fillEntries('papers', data.papers);
    fillEntries('patents', data.patents);
    fillEntries('copyrights', data.copyrights);
    fillChips('skills', data.skills, /[,，、;；\n]/);
    fillChips('honors', data.honors, /\r?\n/);
    fillChips('certificates', data.certificates, /\r?\n/);

    resetValidation();
    previewPageIndex = 0;
    previewResetScrollPending = true;
    $('form-scroll').scrollTop = 0;
    updateHeader(manuscript);
    setSaveState(autoSave ? '本机自动保存' : '仅本次会话');
    // 切换稿件期间把旧预览压暗，等重排完成后由 renderPreviewNow 恢复
    setPreviewRendering(true);
  }

  function updateHeader(manuscript) {
    if (!manuscript) {
      $('editor-manuscript-name').textContent = '未命名稿件';
      return;
    }
    $('editor-manuscript-name').textContent = manuscript.name;
    $('editor-template-name').textContent = templateName(manuscript.templateId);
    var chip = $('editor-template-chip');
    var dot = chip.querySelector('.dot');
    if (dot) dot.style.background = templateColor(manuscript.templateId);
  }

  function updateActiveMeta(manuscript) {
    var item = document.querySelector('[data-ms-id="' + manuscript.id + '"]');
    if (!item) return;
    var meta = item.querySelector('.manuscript-meta');
    if (meta) meta.textContent = manuscriptMeta(manuscript);
  }

  function manuscriptMeta(manuscript) {
    var pages = manuscript.pageCount ? ' · ' + manuscript.pageCount + ' 页' : '';
    return templateName(manuscript.templateId) + pages + ' · ' + formatTimeAgo(manuscript.updatedAt);
  }

  // ---------- 稿件列表 ----------
  function renderRail() {
    closeManuscriptMenu();
    var count = $('manuscript-count');
    count.textContent = String(manuscripts.length);
    var list = $('manuscript-list');
    if (!manuscripts.length) {
      list.innerHTML = '<div class="rail-empty">还没有稿件<br>点击右上角 + 新建</div>';
      return;
    }
    list.innerHTML = manuscripts.map(function(manuscript) {
      var active = manuscript.id === activeId ? ' is-active' : '';
      return '<div class="manuscript-item' + active + '" data-ms-id="' + manuscript.id + '">' +
        '<span class="manuscript-mark" style="background:' + templateColor(manuscript.templateId) + '"></span>' +
        '<div class="min-w-0 flex-1">' +
          '<div class="manuscript-name" title="' + escapeHtml(manuscript.name) + '">' + escapeHtml(manuscript.name) + '</div>' +
          '<div class="manuscript-meta">' + escapeHtml(manuscriptMeta(manuscript)) + '</div>' +
        '</div>' +
        '<button class="manuscript-menu-btn flex items-center justify-center" data-menu-id="' + manuscript.id + '" aria-label="稿件操作">' +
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
  }

  function switchManuscript(id) {
    if (!id || id === activeId) return;
    commitActive(true);
    activeId = id;
    closeManuscriptMenu();
    var manuscript = activeManuscript();
    if (!manuscript) return;
    applyManuscript(manuscript);
    renderRail();
    schedulePreview();
    if (autoSave) scheduleSnapshot();
    setSaveState(autoSave ? '本机自动保存' : '仅本次会话');
    closeMobilePanels();
  }

  function openManuscriptMenu(id, button) {
    var menu = $('manuscript-menu');
    menuManuscriptId = id;
    menu.classList.remove('hidden');
    menu.setAttribute('data-menu-ms', id);
    var rect = button.getBoundingClientRect();
    var width = 148;
    menu.style.left = Math.max(10, Math.min(rect.right - width, window.innerWidth - width - 10)) + 'px';
    menu.style.top = Math.min(rect.bottom + 6, window.innerHeight - 92) + 'px';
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
    var trimmed = text(base).slice(0, 36) || '未命名稿件';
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
    var copy = createManuscript(uniqueCopyName(manuscript.name), manuscript.templateId, manuscript.data);
    var index = manuscripts.indexOf(manuscript);
    manuscripts.splice(index + 1, 0, copy);
    activeId = copy.id;
    applyManuscript(copy);
    renderRail();
    schedulePreview();
    if (autoSave) scheduleSnapshot();
    showToast('已复制为「' + copy.name + '」');
  }

  function deleteManuscript(id) {
    var manuscript = findManuscript(id);
    if (!manuscript) return;
    pendingImport = null;
    openConfirm({
      title: '删除这份稿件？',
      message: '「' + manuscript.name + '」及其全部填写内容会被删除，此操作无法撤销。',
      confirmText: '删除稿件',
      onConfirm: function() {
        var index = manuscripts.indexOf(manuscript);
        var wasActive = activeId === manuscript.id;
        manuscripts.splice(index, 1);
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
        showToast('稿件已删除');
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
    setTimeout(function() {
      input.focus();
      input.select();
    }, 120);
  }

  function renameNameError() {
    var name = text($('rename-name-input').value);
    if (!name) return '请填写稿件名称';
    if (name.length > 40) return '稿件名称不能超过 40 个字符';
    if (manuscripts.some(function(manuscript) {
      return manuscript.id !== renameManuscriptId && manuscript.name === name;
    })) {
      return '已有同名稿件，请换一个名称';
    }
    return '';
  }

  function setRenameNameError(message) {
    var input = $('rename-name-input');
    var error = $('rename-name-error');
    input.classList.toggle('is-error', Boolean(message));
    error.classList.toggle('show', Boolean(message));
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
    showToast('已重命名为「' + manuscript.name + '」');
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
      span.textContent = '本机自动保存已开启。启动时会先检查这台电脑上的稿件；也可以随时导出 JSON 或导入备份。';
    } else {
      span.textContent = '内容只保存在当前页面。开启本机自动保存后可跨刷新恢复，也可以随时导出 JSON 到电脑。';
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

  // ---------- 新建稿件 ----------
  function ensureCreateCards() {
    var grid = $('create-template-grid');
    if (!grid || grid.children.length) return;
    var list = registry();
    $('create-template-count').textContent = String(list.length);
    if (!list.length) {
      grid.innerHTML = '<div class="text-[12px] text-slate-400 py-8 col-span-full text-center">暂无可用模板</div>';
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
            '<div class="create-card-name">' + escapeHtml(tmpl.name) + '</div>' +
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
          var sample = sampleForTemplate(tmpl);
          var rendered = await window.ResumeLayout.renderResume({
            data: sample,
            templateId: tmpl.id
          });
          target.innerHTML = coverHtml(rendered.pages[0], target.clientHeight);
        } catch (error) {
          console.error('模板封面生成失败:', error);
          if (target) target.innerHTML = '<div class="text-[10px] text-slate-400 flex items-center justify-center h-full">封面生成失败</div>';
        }
      }
    })();
  }

  function updateCreateSelection() {
    document.querySelectorAll('.create-card').forEach(function(card) {
      card.classList.toggle('is-selected', card.getAttribute('data-template') === selectedCreateTemplate);
    });
    updateCreateButton();
  }

  function createNameError() {
    var input = $('manuscript-name-input');
    var name = text(input.value);
    if (!name) return '请填写稿件名称';
    if (name.length > 40) return '稿件名称不能超过 40 个字符';
    if (manuscripts.some(function(manuscript) { return manuscript.name === name; })) {
      return '已有同名稿件，请换一个名称';
    }
    return '';
  }

  function setCreateNameError(message) {
    var input = $('manuscript-name-input');
    var error = $('manuscript-name-error');
    input.classList.toggle('is-error', Boolean(message));
    error.classList.toggle('show', Boolean(message));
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
    $('manuscript-name-input').value = '';
    setCreateNameError('');
    updateCreateSelection();
    setTimeout(function() { $('manuscript-name-input').focus(); }, 120);
  }

  function createManuscriptFromModal() {
    var name = text($('manuscript-name-input').value);
    var error = createNameError();
    if (error) {
      setCreateNameError(error);
      return;
    }
    if (!selectedCreateTemplate || !isValidTemplateId(selectedCreateTemplate)) {
      showToast('请选择一个版式', true);
      return;
    }
    var manuscript = createManuscript(name, selectedCreateTemplate, blankResume());
    manuscripts.push(manuscript);
    activeId = manuscript.id;
    hideModal('create-modal');
    enterWorkspace();
    applyManuscript(manuscript);
    renderRail();
    schedulePreview();
    if (autoSave) writeSnapshotNow();
    showToast('已创建「' + manuscript.name + '」');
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
      var items = parsed.manuscripts.map(function(item) { return sanitizeManuscript(item, '恢复的简历', true); }).filter(Boolean);
      if (!items.length) return null;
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
          try { localStorage.setItem(AVATAR_KEY_PREFIX + manuscript.id, avatar); } catch (error) { /* 空间不足时保留在快照内 */ }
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
      setSaveState('已保存 · ' + formatClock(), true);
      return true;
    } catch (error) {
      console.error('本机自动保存失败:', error);
      setSaveState('自动保存失败', false);
      showToast('本机保存空间不足，请下载草稿 JSON 备份', true);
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
    if (label) label.textContent = autoSave ? '本机自动保存 · 已开启' : '本地自动保存已关闭';
    if (state) state.textContent = autoSave ? '已开启' : '已关闭';
    if (count) count.textContent = manuscripts.length + ' 份';
    updateWelcomeNote();
    if (!autoSave) setSaveState('仅本次会话');
  }

  function toggleAutoSave() {
    var toggle = $('autosave-toggle');
    if (toggle.checked) {
      autoSave = true;
      if (!writeAutoSaveSetting(true)) {
        autoSave = false;
        toggle.checked = false;
        showToast('当前浏览器无法使用本机保存', true);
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
      showToast('已开启本机自动保存');
      return;
    }

    openConfirm({
      title: '关闭本机自动保存？',
      message: '关闭后刷新页面就不再保留当前稿件，已写入这台电脑的草稿也会清除。建议先下载草稿 JSON。',
      confirmText: '关闭并清除',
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
        setSaveState('仅本次会话');
        showToast('已关闭本机自动保存');
      },
      onCancel: function() {
        toggle.checked = true;
        updateAutoSaveUI();
      }
    });
  }

  // ---------- 预览 ----------
  function schedulePreview() {
    clearTimeout(previewTimer);
    previewSeq += 1;
    previewTimer = setTimeout(function() { renderPreviewNow(); }, 280);
  }

  function updatePreviewMeta() {
    var total = Math.max(previewPages.length, 1);
    $('preview-page-badge').textContent = total + ' 页';
    $('page-total').textContent = String(total);
    var select = $('page-select');
    var options = '';
    for (var i = 1; i <= total; i += 1) options += '<option value="' + i + '">' + i + '</option>';
    select.innerHTML = options;
    select.value = String(previewPageIndex + 1);
    $('prev-page-btn').disabled = previewPageIndex <= 0;
    $('next-page-btn').disabled = previewPageIndex >= total - 1;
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
    return null;
  }

  function fieldsForPreviewBlock(section, group) {
    if (section === 'profile' || section === 'contact') return basicFieldsForSection(section);
    if (section === 'skills') {
      return Array.prototype.slice.call(document.querySelectorAll('#form-panel .skill-input'));
    }
    if (section === 'honors') {
      return Array.prototype.slice.call(document.querySelectorAll('#form-panel .honor-input'));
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

  function chooseFieldForBlock(fields, clickedText) {
    if (!fields.length) return null;
    var target = normalizeLocatorText(clickedText);
    if (!target) return fields[0];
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
    return best || fields[0];
  }

  function buildPreviewLocatorIndex() {
    previewSectionPages = {};
    previewGroupPages = {};
    previewItemPages = {};
    previewPages.forEach(function(page, pageIndex) {
      page.querySelectorAll('[data-resume-block]').forEach(function(block) {
        var section = block.getAttribute('data-resume-section');
        var group = block.getAttribute('data-resume-group');
        var blockId = block.getAttribute('data-resume-block') || '';
        if (section && !Object.prototype.hasOwnProperty.call(previewSectionPages, section)) {
          previewSectionPages[section] = pageIndex;
        }
        if (group && !Object.prototype.hasOwnProperty.call(previewGroupPages, group)) {
          previewGroupPages[group] = pageIndex;
        }
        var itemMatch = blockId.match(/(?:^|:)(honors|certificates):(\d+)(?::|$)/);
        if (itemMatch) {
          var itemKey = itemMatch[1] + ':' + itemMatch[2];
          if (!Object.prototype.hasOwnProperty.call(previewItemPages, itemKey)) {
            previewItemPages[itemKey] = pageIndex;
          }
        }
      });
    });
  }

  function pageForContext(context) {
    if (!context) return null;
    if (context.itemKey && Object.prototype.hasOwnProperty.call(previewItemPages, context.itemKey)) {
      return previewItemPages[context.itemKey];
    }
    var wanted = normalizeLocatorText(context.value);
    if (wanted.length >= 2) {
      for (var pageIndex = 0; pageIndex < previewPages.length; pageIndex += 1) {
        var blocks = previewPages[pageIndex].querySelectorAll('[data-resume-block]');
        for (var blockIndex = 0; blockIndex < blocks.length; blockIndex += 1) {
          var block = blocks[blockIndex];
          if (context.section && block.getAttribute('data-resume-section') !== context.section) continue;
          if (context.group && block.getAttribute('data-resume-group') !== context.group) continue;
          if (normalizeLocatorText(block.textContent).indexOf(wanted) !== -1) return pageIndex;
        }
      }
    }
    if (context.group && Object.prototype.hasOwnProperty.call(previewGroupPages, context.group)) {
      return previewGroupPages[context.group];
    }
    if (context.section && Object.prototype.hasOwnProperty.call(previewSectionPages, context.section)) {
      return previewSectionPages[context.section];
    }
    return null;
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
    var page = pageForContext(context);
    if (page === null) return;
    if (page !== previewPageIndex) showPreviewPage(page);
    flashPreviewContext(context);
  }

  function handleFormFocusIn(event) {
    if (locatingFromPreview) return;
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
    var field = chooseFieldForBlock(fields, clickedText);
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
      label.title = previewZoomScale === null ? '当前为适应窗口，页面已完整显示' : '点击恢复适应窗口';
      label.setAttribute('aria-label', percent + '%，' + (previewZoomScale === null ? '当前为适应窗口' : '点击恢复适应窗口'));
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

  function updatePreviewWarning(warnings) {
    var el = $('preview-warning');
    var textEl = $('preview-warning-text');
    if (!warnings || !warnings.length) {
      el.classList.add('hidden');
      return;
    }
    textEl.textContent = warnings[0];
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
    $('preview-page-badge').textContent = '排版中…';
    try {
      var rendered = await window.ResumeLayout.renderResume({
        data: manuscript.data,
        templateId: manuscript.templateId
      });
      if (seq !== previewSeq || id !== activeId || previewRenderPending) return;
      previewPages = rendered.pages;
      if (previewPageIndex >= previewPages.length) previewPageIndex = 0;
      buildPreviewLocatorIndex();
      var activeContext = previewResetScrollPending ? null : formFieldContext(document.activeElement);
      var activePage = pageForContext(activeContext);
      if (activePage !== null && activePage < previewPages.length) previewPageIndex = activePage;
      manuscript.pageCount = previewPages.length;
      updatePreviewMeta();
      var keepScroll = !previewResetScrollPending && previewPageIndex === previousPageIndex;
      showPreviewPage(previewPageIndex, keepScroll ? previousScroll : null);
      previewResetScrollPending = false;
      updatePreviewWarning(rendered.warnings);
      updateActiveMeta(manuscript);
      setPreviewRendering(false);
    } catch (error) {
      if (seq !== previewSeq) return;
      console.error('简历排版失败:', error);
      $('preview-page-badge').textContent = '排版失败';
      $('preview-canvas').innerHTML = '<div class="text-[12px] text-red-500 bg-white rounded-lg px-5 py-4 shadow-sm">排版失败，请检查内容后重试。</div>';
      showToast('简历排版失败，请检查内容', true);
      setPreviewRendering(false);
    }
  }

  // ---------- 导入 ----------
  function parseDraftFile(raw, fileName) {
    var parsed;
    try { parsed = JSON.parse(raw); } catch (error) { throw new Error('文件不是有效的 JSON'); }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('草稿不是对象');

    var items = [];
    if (Array.isArray(parsed.manuscripts)) {
      items = parsed.manuscripts;
    } else if (parsed.format === LEGACY_DRAFT_FORMAT && parsed.data && typeof parsed.data === 'object') {
      items = [{ name: parsed.data.fullname || '导入的简历', templateId: parsed.templateId, data: parsed.data }];
    } else if (parsed.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)) {
      items = [{ name: parsed.data.fullname || '导入的简历', templateId: parsed.templateId, data: parsed.data }];
    } else if (DRAFT_KEYS.some(function(key) { return Object.prototype.hasOwnProperty.call(parsed, key); })) {
      items = [{ name: parsed.fullname || '导入的简历', templateId: null, data: parsed }];
    }
    if (!items.length) throw new Error('草稿中没有可识别的稿件');

    var result = items.map(function(item) {
      return sanitizeManuscript(item, fileName ? fileName.replace(/\.json$/i, '') : '导入的简历');
    }).filter(Boolean);
    if (!result.length) throw new Error('草稿中没有有效的简历数据');
    return result;
  }

  function sanitizeManuscript(raw, fallbackName, preserveId) {
    if (!raw || typeof raw !== 'object') return null;
    var source = raw.data && typeof raw.data === 'object' ? raw.data : raw;
    var hasKnown = DRAFT_KEYS.some(function(key) { return Object.prototype.hasOwnProperty.call(source, key); });
    if (!hasKnown) return null;
    var data = window.ResumeLayout.normalizeResumeData(source);
    var name = text(raw.name) || data.fullname || fallbackName || '导入的简历';
    var templateId = isValidTemplateId(raw.templateId)
      ? String(raw.templateId)
      : String((registry()[0] || {}).id || '1');
    return {
      id: preserveId && text(raw.id) ? text(raw.id) : uid(),
      name: name.slice(0, 40) || '导入的简历',
      templateId: templateId,
      data: data,
      createdAt: nowIso(),
      updatedAt: nowIso(),
      pageCount: null
    };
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
        var items = parseDraftFile(String(reader.result), file.name);
        pendingImport = { items: items, fileName: file.name };
        $('import-summary-title').textContent = '已读取 ' + items.length + ' 份稿件';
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
        showToast('导入失败：' + error.message, true);
      } finally {
        $('draft-file-input').value = '';
      }
    };
    reader.onerror = function() {
      showToast('草稿读取失败，请重试', true);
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
    var previousLength = manuscripts.length;
    if (mode === 'append') {
      var appended = items.map(function(item) {
        var copy = clone(item);
        copy.id = uid();
        return copy;
      });
      manuscripts = manuscripts.concat(appended);
      activeId = appended[0].id;
    } else {
      manuscripts = items;
      activeId = items[0].id;
    }
    pendingImport = null;
    hideModal('import-modal');
    enterWorkspace();
    var manuscript = activeManuscript();
    if (manuscript) applyManuscript(manuscript);
    renderRail();
    schedulePreview();
    if (autoSave) writeSnapshotNow();
    showToast('已导入 ' + items.length + ' 份稿件' + (mode === 'append' && previousLength ? '，追加到现有列表' : ''));
  }

  // ---------- 保存草稿 ----------
  function exportWorkspace() {
    if (!manuscripts.length) {
      showToast('还没有可保存的稿件', true);
      return;
    }
    commitActive(true);
    var payload = buildPayload(true);
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'ResumeCraft-全部稿件-' + dateStamp() + '.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function() { URL.revokeObjectURL(url); }, 0);
    showToast('已导出 ' + manuscripts.length + ' 份稿件');
  }

  // ---------- 下载 PDF ----------
  function selectedManuscripts() {
    return manuscripts.filter(function(manuscript) { return downloadSelection.has(manuscript.id); });
  }

  function renderDownloadList() {
    var list = $('download-list');
    if (!manuscripts.length) {
      list.innerHTML = '<div class="text-[11px] text-slate-400 py-6 text-center">还没有稿件</div>';
      updateDownloadUI();
      return;
    }
    list.innerHTML = manuscripts.map(function(manuscript) {
      var selected = downloadSelection.has(manuscript.id) ? ' is-selected' : '';
      return '<button type="button" class="download-row' + selected + '" data-download-id="' + manuscript.id + '" aria-pressed="' + (selected ? 'true' : 'false') + '">' +
        '<span class="selection-dot"><i class="fa fa-check"></i></span>' +
        '<span class="min-w-0 flex-1">' +
          '<div class="download-row-name">' + escapeHtml(manuscript.name) + '</div>' +
          '<div class="download-row-meta">' + escapeHtml(templateName(manuscript.templateId)) + (manuscript.pageCount ? ' · ' + manuscript.pageCount + ' 页' : '') + '</div>' +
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
    if (count) count.textContent = '已选 ' + downloadSelection.size + ' 份';
    var all = $('download-select-all');
    if (all) all.textContent = downloadSelection.size === manuscripts.length && manuscripts.length > 0 ? '取消全选' : '全选';
    var separate = $('download-separate-btn');
    var merge = $('download-merge-btn');
    if (separate) separate.disabled = downloadBusy || !downloadSelection.size;
    if (merge) merge.disabled = downloadBusy || !downloadSelection.size;
    $('download-list').style.opacity = downloadBusy ? '0.6' : '1';
  }

  function openDownloadModal() {
    if (!manuscripts.length) {
      showToast('还没有可下载的稿件', true);
      return;
    }
    closeMobilePanels();
    commitActive(true);
    downloadSelection = new Set(activeId ? [activeId] : []);
    $('download-progress').textContent = '';
    $('download-progress').classList.remove('is-error');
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
    return String(name || '简历').replace(/[\/\\:*?"<>|]/g, '').replace(/\.+$/g, '').trim().slice(0, 60) || '简历';
  }

  function waitForPaint() {
    return new Promise(function(resolve) {
      requestAnimationFrame(function() { requestAnimationFrame(resolve); });
    });
  }

  async function forEachPdfPage(manuscript, callback) {
    var rendered = await window.ResumeLayout.renderResume({
      data: manuscript.data,
      templateId: manuscript.templateId
    });
    if (!rendered.pages.length) throw new Error('没有可导出的页面');
    var host = $('pdf-host');
    for (var index = 0; index < rendered.pages.length; index += 1) {
      host.innerHTML = '';
      host.appendChild(rendered.pages[index]);
      await waitForPaint();
      var canvas = await window.html2canvas(rendered.pages[index], {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#FFFFFF',
        width: 800,
        height: 1123
      });
      await callback(canvas, index, rendered.pages.length);
    }
    host.innerHTML = '';
  }

  function addCanvasToPdf(pdf, canvas, newPage) {
    if (newPage) pdf.addPage();
    var image = canvas.toDataURL('image/jpeg', 1.0);
    var height = canvas.height * 210 / canvas.width;
    pdf.addImage(image, 'JPEG', 0, 0, 210, height);
  }

  async function generatePdf(merge) {
    if (downloadBusy) return;
    var selected = selectedManuscripts();
    if (!selected.length) {
      showToast('请至少选择一份稿件', true);
      return;
    }
    if (typeof window.jspdf === 'undefined' || typeof window.html2canvas === 'undefined') {
      showToast('PDF 组件未加载，请刷新页面重试', true);
      return;
    }
    setDownloadBusy(true, '正在准备排版…');
    try {
      var jsPDF = window.jspdf.jsPDF;
      if (merge) {
        var merged = new jsPDF('p', 'mm', 'a4');
        var added = 0;
        for (var i = 0; i < selected.length; i += 1) {
          var manuscript = selected[i];
          setDownloadBusy(true, '正在生成《' + manuscript.name + '》…');
          await forEachPdfPage(manuscript, async function(canvas) {
            addCanvasToPdf(merged, canvas, added > 0);
            added += 1;
          });
        }
        if (!added) throw new Error('没有可导出的页面');
        merged.save('ResumeCraft-合并稿件-' + dateStamp() + '.pdf');
      } else {
        var usedNames = {};
        for (var j = 0; j < selected.length; j += 1) {
          var item = selected[j];
          setDownloadBusy(true, '正在生成《' + item.name + '》（' + (j + 1) + '/' + selected.length + '）…');
          var pdf = new jsPDF('p', 'mm', 'a4');
          var pageCount = 0;
          await forEachPdfPage(item, async function(canvas) {
            addCanvasToPdf(pdf, canvas, pageCount > 0);
            pageCount += 1;
          });
          if (!pageCount) throw new Error('《' + item.name + '》没有可导出的页面');
          var base = safeFileName(item.name);
          if (usedNames[base]) {
            usedNames[base] += 1;
            base = base + '-' + usedNames[base];
          } else {
            usedNames[base] = 1;
          }
          pdf.save(base + '.pdf');
          await new Promise(function(resolve) { setTimeout(resolve, 180); });
        }
      }
      setDownloadBusy(false, '已生成 PDF');
      showToast(merge ? '合并 PDF 已生成（' + selected.length + ' 份稿件）' : '已生成 ' + selected.length + ' 个 PDF');
      setTimeout(function() {
        if (!downloadBusy) hideModal('download-modal');
      }, 650);
    } catch (error) {
      console.error('PDF 生成失败:', error);
      setDownloadBusy(false, 'PDF 生成失败，请重试', true);
      showToast('PDF 生成失败，请重试', true);
    }
  }

  // ---------- 弹窗 / 提示 ----------
  function showModal(id) {
    var modal = $(id);
    if (modal) modal.classList.remove('hidden');
  }

  function hideModal(id) {
    if (id === 'download-modal' && downloadBusy) return;
    var modal = $(id);
    if (modal) modal.classList.add('hidden');
    if (id === 'create-modal') createOrigin = 'workspace';
    if (id === 'import-modal') pendingImport = null;
  }

  function openConfirm(options) {
    $('confirm-title').textContent = options.title || '确认操作';
    $('confirm-message').textContent = options.message || '';
    var ok = $('confirm-ok-btn');
    ok.textContent = options.confirmText || '确认';
    ok.classList.add('btn-danger');
    confirmAction = options.onConfirm || null;
    confirmCancelAction = options.onCancel || null;
    showModal('confirm-modal');
  }

  function closeConfirm(triggerCancel) {
    var modal = $('confirm-modal');
    if (modal) modal.classList.add('hidden');
    var action = confirmAction;
    var cancel = confirmCancelAction;
    confirmAction = null;
    confirmCancelAction = null;
    if (triggerCancel && cancel) cancel();
    else if (!triggerCancel && action) action();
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

  // ---------- 初始化 ----------
  function bindStaticEvents() {
    $('welcome-create-btn').addEventListener('click', function() { openCreateModal('welcome'); });
    $('welcome-import-btn').addEventListener('click', openImportPicker);
    $('new-manuscript-btn').addEventListener('click', function() { openCreateModal('workspace'); });
    $('import-draft-btn').addEventListener('click', openImportPicker);
    $('save-draft-btn').addEventListener('click', exportWorkspace);
    $('download-pdf-btn').addEventListener('click', openDownloadModal);
    $('settings-btn').addEventListener('click', function() {
      closeMobilePanels();
      updateAutoSaveUI();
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
    $('download-separate-btn').addEventListener('click', function() { generatePdf(false); });
    $('download-merge-btn').addEventListener('click', function() { generatePdf(true); });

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
    });
    $('manuscript-menu').addEventListener('click', function(event) {
      var action = event.target.closest('[data-menu-action]');
      if (!action || !menuManuscriptId) return;
      var id = menuManuscriptId;
      closeManuscriptMenu();
      if (action.getAttribute('data-menu-action') === 'duplicate') duplicateManuscript(id);
      else if (action.getAttribute('data-menu-action') === 'rename') openRenameModal(id);
      else if (action.getAttribute('data-menu-action') === 'delete') deleteManuscript(id);
    });
    $('manuscript-list').addEventListener('scroll', closeManuscriptMenu);

    document.addEventListener('keydown', function(event) {
      if (event.key !== 'Escape') return;
      var visible = Array.prototype.slice.call(document.querySelectorAll('.modal-backdrop:not(.hidden)'));
      if (!visible.length) return;
      var top = visible[visible.length - 1];
      if (top.id === 'confirm-modal') closeConfirm(true);
      else if (top.id === 'download-modal' && downloadBusy) return;
      else hideModal(top.id);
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
    capturePrototypes();
    bindEntryButtons();
    bindChipButtons();
    bindFormEvents();
    bindStaticEvents();
    document.body.dataset.appReady = '1';

    autoSave = readAutoSaveSetting();
    updateAutoSaveUI();

    if (autoSave) {
      var restored = readSnapshot();
      if (restored) {
        manuscripts = restored.manuscripts;
        activeId = restored.activeId;
        enterWorkspace();
        setSaveState('已恢复本机草稿', true);
        return;
      }
    }

    showWelcome();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
