// ========== 模板13：玫瑰信封 ==========
// 布局：顶部居中个人信息卡片 + 下方全宽内容区
// 主色：rose-600 (#E11D48)

// ========== 第1页固定内容（个人信息卡片）==========
function sidebarHTML_13_(formData) {
  var html = '';
  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-4">';
    html += '<img src="' + formData.avatar + '" alt="头像" class="w-24 h-24 rounded-full object-cover border-4 border-rose-100" />';
    html += '</div>';
  }
  // 姓名
  if (formData.fullname) {
    html += '<h1 class="text-2xl font-bold text-gray-800 text-center">' + formData.fullname + '</h1>';
  }
  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-center text-rose-600 font-medium mt-1">' + formData.jobIntention + '</p>';
  }
  // 分隔线
  html += '<hr class="my-4 border-gray-200">';

  // 联系方式等基本信息
  var contactItems = [];
  if (formData.phone) contactItems.push({ label: '手机', value: formData.phone });
  if (formData.email) contactItems.push({ label: '邮箱', value: formData.email });
  if (formData.address) contactItems.push({ label: '地址', value: formData.address });
  if (formData.website) contactItems.push({ label: '网站', value: formData.website });
  if (formData.age) contactItems.push({ label: '年龄', value: formData.age });
  if (formData.politicalStatus) contactItems.push({ label: '政治面貌', value: formData.politicalStatus });

  if (contactItems.length > 0) {
    html += '<ul class="space-y-2 text-sm text-gray-600">';
    for (var i = 0; i < contactItems.length; i++) {
      var item = contactItems[i];
      html += '<li class="flex items-start">';
      html += '<span class="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 mr-2 flex-none"></span>';
      html += '<span class="break-words">' + item.value + '</span>';
      html += '</li>';
    }
    html += '</ul>';
  }

  // 自我评价（限制高度防止溢出）
  if (formData.selfIntro) {
    html += '<hr class="my-4 border-gray-200">';
    html += '<div class="text-sm text-gray-600 leading-relaxed line-clamp-5 break-words">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</div>';
  }

  return html;
}

// ========== 内容区板块渲染函数 ==========

function sectionEducation_13_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  var hasValid = formData.education.some(function(edu) { return edu.school || edu.major; });
  if (!hasValid) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">教育背景</h3>';
  for (var i = 0; i < formData.education.length; i++) {
    var edu = formData.education[i];
    if (!edu.school && !edu.major) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800">' + (edu.school || '') + '</span>';
    if (edu.start || edu.end) {
      html += '<span class="text-xs text-gray-500 flex-none ml-2">' + (edu.start || '') + (edu.start && edu.end ? ' - ' : '') + (edu.end || '') + '</span>';
    }
    html += '</div>';
    if (edu.major) {
      html += '<div class="text-sm text-gray-600 mt-0.5">' + edu.major + '</div>';
    }
    if (edu.courses) {
      html += '<div class="text-xs text-gray-500 mt-1 break-words">' + edu.courses + '</div>';
    }
    html += '</div>';
  }
  return html;
}

function sectionSkills_13_(formData) {
  if (!formData.skills) return '';
  var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (skills.length === 0) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">专业技能</h3>';
  html += '<div class="flex flex-wrap gap-2 pl-4">';
  for (var i = 0; i < skills.length; i++) {
    html += '<span class="bg-rose-50 text-rose-700 text-xs font-medium px-2.5 py-1 rounded-full">' + skills[i] + '</span>';
  }
  html += '</div>';
  return html;
}

function sectionExperience_13_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  var hasValid = formData.experience.some(function(exp) { return exp.company || exp.position; });
  if (!hasValid) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">实习工作经历</h3>';
  for (var i = 0; i < formData.experience.length; i++) {
    var exp = formData.experience[i];
    if (!exp.company && !exp.position) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800">' + (exp.company || '') + (exp.position ? ' - ' + exp.position : '') + '</span>';
    if (exp.start || exp.end) {
      html += '<span class="text-xs text-gray-500 flex-none ml-2">' + (exp.start || '') + (exp.start && exp.end ? ' - ' : '') + (exp.end || '') + '</span>';
    }
    html += '</div>';
    if (exp.description) {
      html += '<div class="text-sm text-gray-600 mt-1 break-words">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  }
  return html;
}

function sectionProjects_13_(formData) {
  if (!formData.projects || formData.projects.length === 0 || !formData.projects.some(function(p) { return p.name; })) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">项目经历</h3>';
  for (var i = 0; i < formData.projects.length; i++) {
    var proj = formData.projects[i];
    if (!proj.name) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800">' + proj.name + '</span>';
    if (proj.start || proj.end) {
      html += '<span class="text-xs text-gray-500 flex-none ml-2">' + (proj.start || '') + (proj.start && proj.end ? ' - ' : '') + (proj.end || '') + '</span>';
    }
    html += '</div>';
    if (proj.role) {
      html += '<div class="text-sm text-rose-600 font-medium mt-0.5">' + proj.role + '</div>';
    }
    if (proj.description) {
      html += '<div class="text-sm text-gray-600 mt-1 break-words">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  }
  return html;
}

function sectionCampus_13_(formData) {
  if (!formData.campus || formData.campus.length === 0 || !formData.campus.some(function(c) { return c.name; })) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">校园经历</h3>';
  for (var i = 0; i < formData.campus.length; i++) {
    var cam = formData.campus[i];
    if (!cam.name) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800">' + cam.name + '</span>';
    if (cam.start || cam.end) {
      html += '<span class="text-xs text-gray-500 flex-none ml-2">' + (cam.start || '') + (cam.start && cam.end ? ' - ' : '') + (cam.end || '') + '</span>';
    }
    html += '</div>';
    if (cam.role) {
      html += '<div class="text-sm text-rose-600 font-medium mt-0.5">' + cam.role + '</div>';
    }
    if (cam.description) {
      html += '<div class="text-sm text-gray-600 mt-1 break-words">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  }
  return html;
}

function sectionPapers_13_(formData) {
  if (!formData.papers || formData.papers.length === 0 || !formData.papers.some(function(p) { return p.title; })) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">论文</h3>';
  for (var i = 0; i < formData.papers.length; i++) {
    var p = formData.papers[i];
    if (!p.title) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="font-semibold text-gray-800 mb-1">' + p.title + '</div>';
    var meta = [];
    if (p.journal) meta.push(p.journal);
    if (p.date) meta.push(p.date);
    if (p.authorOrder) meta.push(p.authorOrder);
    if (p.indexType) meta.push(p.indexType);
    if (meta.length > 0) {
      html += '<div class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</div>';
    }
    if (p.doi) {
      var doiLink = p.doi;
      if (doiLink.indexOf('https://') === -1) {
        doiLink = 'https://doi.org/' + doiLink;
      }
      html += '<a href="' + doiLink + '" target="_blank" class="text-xs text-rose-600 break-words">DOI: ' + p.doi + '</a>';
    }
    html += '</div>';
  }
  return html;
}

function sectionPatents_13_(formData) {
  if (!formData.patents || formData.patents.length === 0 || !formData.patents.some(function(p) { return p.name; })) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">专利</h3>';
  for (var i = 0; i < formData.patents.length; i++) {
    var pat = formData.patents[i];
    if (!pat.name) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="font-semibold text-gray-800 mb-1">' + pat.name + '</div>';
    var meta = [];
    if (pat.number) meta.push('专利号：' + pat.number);
    if (pat.date) meta.push(pat.date);
    if (pat.type) meta.push(pat.type);
    if (pat.status) meta.push(pat.status);
    if (pat.inventorOrder) meta.push(pat.inventorOrder);
    if (meta.length > 0) {
      html += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
    }
    html += '</div>';
  }
  return html;
}

function sectionCopyrights_13_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0 || !formData.copyrights.some(function(c) { return c.name; })) return '';
  var html = '';
  html += '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">著作权</h3>';
  for (var i = 0; i < formData.copyrights.length; i++) {
    var copy = formData.copyrights[i];
    if (!copy.name) continue;
    html += '<div class="mb-4 pl-4">';
    html += '<div class="font-semibold text-gray-800 mb-1">' + copy.name + '</div>';
    var meta = [];
    if (copy.number) meta.push('登记号：' + copy.number);
    if (copy.date) meta.push(copy.date);
    if (meta.length > 0) {
      html += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
    }
    html += '</div>';
  }
  return html;
}

// ========== 公开 API 函数 ==========

window.generateTemplate13Sidebar = function(formData) {
  return sidebarHTML_13_(formData);
};

window.generateTemplate13Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_13_ },
    { id: 'skills',       fn: sectionSkills_13_ },
    { id: 'experience',   fn: sectionExperience_13_ },
    { id: 'projects',     fn: sectionProjects_13_ },
    { id: 'campus',       fn: sectionCampus_13_ },
    { id: 'papers',       fn: sectionPapers_13_ },
    { id: 'patents',      fn: sectionPatents_13_ },
    { id: 'copyrights',   fn: sectionCopyrights_13_ },
  ];
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  return sections;
};

window.generateTemplate13Page = function(formData, sectionsHtml) {
  return '<div class="flex flex-col h-full bg-gray-50">' +
    '<div class="w-full flex justify-center pt-8 pb-4 flex-shrink-0">' +
      '<div class="w-[88%] max-w-[420px] bg-white rounded-2xl shadow-lg p-6" style="overflow:hidden;">' +
        sidebarHTML_13_(formData) +
      '</div>' +
    '</div>' +
    '<div class="flex-1 px-5 pb-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate13 = function(formData) {
  var sections = window.generateTemplate13Sections(formData);
  return window.generateTemplate13Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate13ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-rose-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

window.generateTemplate13Items = function(formData) {
  var all = [];
  function add(id, headerHtml, itemHtmls) {
    if (!itemHtmls || itemHtmls.length === 0) return;
    all.push({ id: id, type: 'header', html: headerHtml });
    for (var i = 0; i < itemHtmls.length; i++) {
      all.push({ id: id, type: 'item', html: itemHtmls[i] });
    }
  }

  // 教育背景
  if (formData.education && formData.education.length > 0 && formData.education.some(function(e){return e.school||e.major})) {
    var eduHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">教育背景</h3>';
    var eduItems = [];
    for (var i = 0; i < formData.education.length; i++) {
      var e = formData.education[i];
      if (!e.school && !e.major) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800">' + (e.school || '') + '</span>';
      if (e.start || e.end) {
        itemHtml += '<span class="text-xs text-gray-500 flex-none ml-2">' + (e.start || '') + (e.start && e.end ? ' - ' : '') + (e.end || '') + '</span>';
      }
      itemHtml += '</div>';
      if (e.major) {
        itemHtml += '<div class="text-sm text-gray-600 mt-0.5">' + e.major + '</div>';
      }
      if (e.courses) {
        itemHtml += '<div class="text-xs text-gray-500 mt-1 break-words">' + e.courses + '</div>';
      }
      itemHtml += '</div>';
      eduItems.push(itemHtml);
    }
    add('education', eduHeader, eduItems);
  }

  // 专业技能
  if (formData.skills) {
    var skillsArr = formData.skills.split(',').map(function(s){return s.trim();}).filter(Boolean);
    if (skillsArr.length > 0) {
      var skillsHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">专业技能</h3>';
      var tagsHtml = '<div class="flex flex-wrap gap-2 pl-4">';
      for (var j = 0; j < skillsArr.length; j++) {
        tagsHtml += '<span class="bg-rose-50 text-rose-700 text-xs font-medium px-2.5 py-1 rounded-full">' + skillsArr[j] + '</span>';
      }
      tagsHtml += '</div>';
      add('skills', skillsHeader, [tagsHtml]);
    }
  }

  // 实习工作经历
  if (formData.experience && formData.experience.length > 0 && formData.experience.some(function(e){return e.company||e.position})) {
    var expHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">实习工作经历</h3>';
    var expItems = [];
    for (var i = 0; i < formData.experience.length; i++) {
      var exp = formData.experience[i];
      if (!exp.company && !exp.position) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800">' + (exp.company || '') + (exp.position ? ' - ' + exp.position : '') + '</span>';
      if (exp.start || exp.end) {
        itemHtml += '<span class="text-xs text-gray-500 flex-none ml-2">' + (exp.start || '') + (exp.start && exp.end ? ' - ' : '') + (exp.end || '') + '</span>';
      }
      itemHtml += '</div>';
      if (exp.description) {
        itemHtml += '<div class="text-sm text-gray-600 mt-1 break-words">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
      }
      itemHtml += '</div>';
      expItems.push(itemHtml);
    }
    add('experience', expHeader, expItems);
  }

  // 项目经历
  if (formData.projects && formData.projects.length > 0 && formData.projects.some(function(p){return p.name})) {
    var projHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">项目经历</h3>';
    var projItems = [];
    for (var i = 0; i < formData.projects.length; i++) {
      var proj = formData.projects[i];
      if (!proj.name) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800">' + proj.name + '</span>';
      if (proj.start || proj.end) {
        itemHtml += '<span class="text-xs text-gray-500 flex-none ml-2">' + (proj.start || '') + (proj.start && proj.end ? ' - ' : '') + (proj.end || '') + '</span>';
      }
      itemHtml += '</div>';
      if (proj.role) {
        itemHtml += '<div class="text-sm text-rose-600 font-medium mt-0.5">' + proj.role + '</div>';
      }
      if (proj.description) {
        itemHtml += '<div class="text-sm text-gray-600 mt-1 break-words">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
      }
      itemHtml += '</div>';
      projItems.push(itemHtml);
    }
    add('projects', projHeader, projItems);
  }

  // 校园经历
  if (formData.campus && formData.campus.length > 0 && formData.campus.some(function(c){return c.name})) {
    var camHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">校园经历</h3>';
    var camItems = [];
    for (var i = 0; i < formData.campus.length; i++) {
      var cam = formData.campus[i];
      if (!cam.name) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800">' + cam.name + '</span>';
      if (cam.start || cam.end) {
        itemHtml += '<span class="text-xs text-gray-500 flex-none ml-2">' + (cam.start || '') + (cam.start && cam.end ? ' - ' : '') + (cam.end || '') + '</span>';
      }
      itemHtml += '</div>';
      if (cam.role) {
        itemHtml += '<div class="text-sm text-rose-600 font-medium mt-0.5">' + cam.role + '</div>';
      }
      if (cam.description) {
        itemHtml += '<div class="text-sm text-gray-600 mt-1 break-words">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
      }
      itemHtml += '</div>';
      camItems.push(itemHtml);
    }
    add('campus', camHeader, camItems);
  }

  // 论文
  if (formData.papers && formData.papers.length > 0 && formData.papers.some(function(p){return p.title})) {
    var papHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">论文</h3>';
    var papItems = [];
    for (var i = 0; i < formData.papers.length; i++) {
      var p = formData.papers[i];
      if (!p.title) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="font-semibold text-gray-800 mb-1">' + p.title + '</div>';
      var meta = [];
      if (p.journal) meta.push(p.journal);
      if (p.date) meta.push(p.date);
      if (p.authorOrder) meta.push(p.authorOrder);
      if (p.indexType) meta.push(p.indexType);
      if (meta.length > 0) {
        itemHtml += '<div class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</div>';
      }
      if (p.doi) {
        var doiLink = p.doi;
        if (doiLink.indexOf('https://') === -1) {
          doiLink = 'https://doi.org/' + doiLink;
        }
        itemHtml += '<a href="' + doiLink + '" target="_blank" class="text-xs text-rose-600 break-words">DOI: ' + p.doi + '</a>';
      }
      itemHtml += '</div>';
      papItems.push(itemHtml);
    }
    add('papers', papHeader, papItems);
  }

  // 专利
  if (formData.patents && formData.patents.length > 0 && formData.patents.some(function(p){return p.name})) {
    var patHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">专利</h3>';
    var patItems = [];
    for (var i = 0; i < formData.patents.length; i++) {
      var pat = formData.patents[i];
      if (!pat.name) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="font-semibold text-gray-800 mb-1">' + pat.name + '</div>';
      var meta = [];
      if (pat.number) meta.push('专利号：' + pat.number);
      if (pat.date) meta.push(pat.date);
      if (pat.type) meta.push(pat.type);
      if (pat.status) meta.push(pat.status);
      if (pat.inventorOrder) meta.push(pat.inventorOrder);
      if (meta.length > 0) {
        itemHtml += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
      }
      itemHtml += '</div>';
      patItems.push(itemHtml);
    }
    add('patents', patHeader, patItems);
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.length > 0 && formData.copyrights.some(function(c){return c.name})) {
    var copyHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">著作权</h3>';
    var copyItems = [];
    for (var i = 0; i < formData.copyrights.length; i++) {
      var c = formData.copyrights[i];
      if (!c.name) continue;
      var itemHtml = '<div class="mb-4 pl-4">';
      itemHtml += '<div class="font-semibold text-gray-800 mb-1">' + c.name + '</div>';
      var meta = [];
      if (c.number) meta.push('登记号：' + c.number);
      if (c.date) meta.push(c.date);
      if (meta.length > 0) {
        itemHtml += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
      }
      itemHtml += '</div>';
      copyItems.push(itemHtml);
    }
    add('copyrights', copyHeader, copyItems);
  }

  // 荣誉证书（可选板块，分页显示）
  if (formData.honors) {
    var honorsList = formData.honors.split('\n').map(function(s){return s.trim();}).filter(Boolean);
    if (honorsList.length > 0) {
      var honorsHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">荣誉证书</h3>';
      var honorItems = [];
      for (var i = 0; i < honorsList.length; i++) {
        var hi = '<div class="mb-2 pl-4 flex items-start text-sm text-gray-600">';
        hi += '<span class="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 mr-2 flex-none"></span>';
        hi += '<span class="break-words">' + honorsList[i] + '</span>';
        hi += '</div>';
        honorItems.push(hi);
      }
      add('honors', honorsHeader, honorItems);
    }
  }

  // 技能证书（可选板块，分页显示）
  if (formData.certificates) {
    var certList = formData.certificates.split('\n').map(function(s){return s.trim();}).filter(Boolean);
    if (certList.length > 0) {
      var certHeader = '<h3 class="text-base font-bold text-gray-800 border-l-4 border-rose-500 pl-3 mb-3">技能证书</h3>';
      var certItems = [];
      for (var i = 0; i < certList.length; i++) {
        var ci = '<div class="mb-2 pl-4 flex items-start text-sm text-gray-600">';
        ci += '<span class="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 mt-1.5 mr-2 flex-none"></span>';
        ci += '<span class="break-words">' + certList[i] + '</span>';
        ci += '</div>';
        certItems.push(ci);
      }
      add('certificates', certHeader, certItems);
    }
  }

  return all;
};

// ========== 测量函数 ==========

window.template13MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 内容区全宽（800px），padding 为 1.25rem（与 p-5 一致）
  return '<div style="width:800px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template13MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#E11D48;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};