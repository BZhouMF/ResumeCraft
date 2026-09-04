// template5.js - 靛蓝简约风格简历模板（左右分栏布局）
// 所有函数均挂载到 window，不使用 const/let/箭头函数

// ========== 第1页固定内容（左侧栏） ==========
function sidebarHTML_5_(formData) {
  var html = '';

  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-3">' +
      '<img src="' + formData.avatar + '" alt="头像" class="w-24 h-24 rounded-full object-cover border-2 border-white shadow" />' +
    '</div>';
  } else {
    // 无头像时显示姓名首字母占位
    var initial = (formData.fullname && formData.fullname.length > 0) ? formData.fullname.charAt(0).toUpperCase() : '?';
    html += '<div class="flex justify-center mb-3">' +
      '<div class="w-24 h-24 rounded-full bg-indigo-400 text-white flex items-center justify-center text-3xl font-bold shadow">' + initial + '</div>' +
    '</div>';
  }

  // 姓名
  if (formData.fullname) {
    html += '<h2 class="text-xl font-bold text-gray-800 text-center break-words">' + formData.fullname + '</h2>';
  }

  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-sm text-indigo-600 text-center mt-1 font-medium break-words">' + formData.jobIntention + '</p>';
  }

  // 联系方式（分组带小图标）
  html += '<div class="mt-4 space-y-2 text-sm text-gray-700">';
  if (formData.phone) {
    html += '<div class="flex items-center break-words">' +
      '<svg class="w-4 h-4 mr-2 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"/></svg>' +
      '<span class="break-words">' + formData.phone + '</span>' +
    '</div>';
  }
  if (formData.email) {
    html += '<div class="flex items-center break-words">' +
      '<svg class="w-4 h-4 mr-2 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>' +
      '<span class="break-words">' + formData.email + '</span>' +
    '</div>';
  }
  if (formData.address) {
    html += '<div class="flex items-center break-words">' +
      '<svg class="w-4 h-4 mr-2 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"/></svg>' +
      '<span class="break-words">' + formData.address + '</span>' +
    '</div>';
  }
  if (formData.website) {
    html += '<div class="flex items-center break-words">' +
      '<svg class="w-4 h-4 mr-2 text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9"/></svg>' +
      '<span class="break-words">' + formData.website + '</span>' +
    '</div>';
  }
  html += '</div>';

  // 专业技能标签云（放在侧边栏）
  if (formData.skills) {
    var skillItems = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skillItems.length > 0) {
      html += '<div class="mt-5">' +
        '<h3 class="text-sm font-semibold text-gray-800 mb-2 border-b border-indigo-200 pb-1">专业技能</h3>' +
        '<div class="flex flex-wrap gap-1.5">';
      for (var i = 0; i < skillItems.length; i++) {
        html += '<span class="bg-indigo-50 text-indigo-700 text-xs px-2 py-1 rounded-md font-medium break-words">' + skillItems[i] + '</span>';
      }
      html += '</div></div>';
    }
  }

  // 荣誉证书
  if (formData.honors) {
    var honorLines = formData.honors.split('\\n').filter(Boolean);
    if (honorLines.length > 0) {
      html += '<div class="mt-5">' +
        '<h3 class="text-sm font-semibold text-gray-800 mb-2 border-b border-indigo-200 pb-1">荣誉证书</h3>' +
        '<ul class="list-disc list-inside text-sm text-gray-700 space-y-1">';
      for (var j = 0; j < honorLines.length; j++) {
        html += '<li class="break-words">' + honorLines[j] + '</li>';
      }
      html += '</ul></div>';
    }
  }

  // 技能证书
  if (formData.certificates) {
    var certLines = formData.certificates.split('\\n').filter(Boolean);
    if (certLines.length > 0) {
      html += '<div class="mt-5">' +
        '<h3 class="text-sm font-semibold text-gray-800 mb-2 border-b border-indigo-200 pb-1">技能证书</h3>' +
        '<ul class="list-disc list-inside text-sm text-gray-700 space-y-1">';
      for (var k = 0; k < certLines.length; k++) {
        html += '<li class="break-words">' + certLines[k] + '</li>';
      }
      html += '</ul></div>';
    }
  }

  // 自我评价
  if (formData.selfIntro) {
    html += '<div class="mt-5">' +
      '<h3 class="text-sm font-semibold text-gray-800 mb-2 border-b border-indigo-200 pb-1">自我评价</h3>' +
      '<p class="text-sm text-gray-700 leading-relaxed break-words">' + formData.selfIntro.replace(/\n/g, '<br>') + '</p>' +
    '</div>';
  }

  return html;
}

// ========== 内容区板块渲染函数 ==========

// 教育背景
function sectionEducation_5_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  var items = [];
  for (var i = 0; i < formData.education.length; i++) {
    var edu = formData.education[i];
    items.push(educationItemHTML_5_(edu));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">教育背景</h3>' +
    '</div>' + items.join('');
}

function educationItemHTML_5_(edu) {
  var html = '<div class="mb-4">';
  html += '<div class="flex justify-between items-baseline">';
  html += '<span class="font-semibold text-gray-900 break-words">' + (edu.school || '') + '</span>';
  html += '<span class="text-sm text-gray-500 whitespace-nowrap ml-2">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
  html += '</div>';
  if (edu.major) {
    html += '<p class="text-sm text-gray-600 break-words mt-0.5">' + edu.major + '</p>';
  }
  if (edu.courses) {
    html += '<p class="text-xs text-gray-500 break-words mt-0.5">主修课程：' + edu.courses + '</p>';
  }
  html += '</div>';
  return html;
}

// 专业技能（已放侧边栏，此处返回空避免重复）
function sectionSkills_5_(formData) {
  return '';
}

// 实习工作经历
function sectionExperience_5_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  var items = [];
  for (var i = 0; i < formData.experience.length; i++) {
    var exp = formData.experience[i];
    if (!exp.company && !exp.position) continue;
    items.push(experienceItemHTML_5_(exp));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">实习工作经历</h3>' +
    '</div>' + items.join('');
}

function experienceItemHTML_5_(exp) {
  var html = '<div class="mb-4">';
  html += '<div class="flex justify-between items-baseline">';
  html += '<span class="font-semibold text-gray-900 break-words">' + (exp.company || '') + '</span>';
  html += '<span class="text-sm text-gray-500 whitespace-nowrap ml-2">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
  html += '</div>';
  if (exp.position) {
    html += '<p class="text-sm text-gray-700 font-medium break-words mt-0.5">' + exp.position + '</p>';
  }
  if (exp.description) {
    html += '<p class="text-sm text-gray-600 break-words mt-1">' + exp.description.replace(/\n/g, '<br>') + '</p>';
  }
  html += '</div>';
  return html;
}

// 项目经历
function sectionProjects_5_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  var hasAny = formData.projects.some(function(p) { return p.name; });
  if (!hasAny) return '';
  var items = [];
  for (var i = 0; i < formData.projects.length; i++) {
    var proj = formData.projects[i];
    if (!proj.name) continue;
    items.push(projectItemHTML_5_(proj));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">项目经历</h3>' +
    '</div>' + items.join('');
}

function projectItemHTML_5_(proj) {
  var html = '<div class="mb-4">';
  html += '<div class="flex justify-between items-baseline">';
  html += '<span class="font-semibold text-gray-900 break-words">' + (proj.name || '') + '</span>';
  html += '<span class="text-sm text-gray-500 whitespace-nowrap ml-2">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
  html += '</div>';
  if (proj.role) {
    html += '<p class="text-sm text-gray-700 font-medium break-words mt-0.5">' + proj.role + '</p>';
  }
  if (proj.description) {
    html += '<p class="text-sm text-gray-600 break-words mt-1">' + proj.description.replace(/\n/g, '<br>') + '</p>';
  }
  html += '</div>';
  return html;
}

// 校园经历
function sectionCampus_5_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  var hasAny = formData.campus.some(function(c) { return c.name; });
  if (!hasAny) return '';
  var items = [];
  for (var i = 0; i < formData.campus.length; i++) {
    var cam = formData.campus[i];
    if (!cam.name) continue;
    items.push(campusItemHTML_5_(cam));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">校园经历</h3>' +
    '</div>' + items.join('');
}

function campusItemHTML_5_(cam) {
  var html = '<div class="mb-4">';
  html += '<div class="flex justify-between items-baseline">';
  html += '<span class="font-semibold text-gray-900 break-words">' + (cam.name || '') + '</span>';
  html += '<span class="text-sm text-gray-500 whitespace-nowrap ml-2">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
  html += '</div>';
  if (cam.role) {
    html += '<p class="text-sm text-gray-700 font-medium break-words mt-0.5">' + cam.role + '</p>';
  }
  if (cam.description) {
    html += '<p class="text-sm text-gray-600 break-words mt-1">' + cam.description.replace(/\n/g, '<br>') + '</p>';
  }
  html += '</div>';
  return html;
}

// 论文
function sectionPapers_5_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  var hasAny = formData.papers.some(function(p) { return p.title; });
  if (!hasAny) return '';
  var items = [];
  for (var i = 0; i < formData.papers.length; i++) {
    var pap = formData.papers[i];
    if (!pap.title) continue;
    items.push(paperItemHTML_5_(pap));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">学术论文</h3>' +
    '</div>' + items.join('');
}

function paperItemHTML_5_(pap) {
  var html = '<div class="mb-4">';
  html += '<p class="font-semibold text-gray-900 break-words">' + pap.title + '</p>';
  var meta = [];
  if (pap.journal) meta.push(pap.journal);
  if (pap.date) meta.push(pap.date);
  if (pap.authorOrder) meta.push(pap.authorOrder);
  if (pap.indexType) meta.push(pap.indexType);
  if (meta.length > 0) {
    html += '<p class="text-xs text-gray-500 break-words mt-0.5">' + meta.join(' | ') + '</p>';
  }
  if (pap.doi) {
    var doiLink = pap.doi.indexOf('https://') === 0 ? pap.doi : 'https://doi.org/' + pap.doi;
    html += '<a href="' + doiLink + '" target="_blank" class="text-xs text-indigo-600 break-words underline mt-0.5 inline-block">DOI: ' + pap.doi + '</a>';
  }
  html += '</div>';
  return html;
}

// 专利
function sectionPatents_5_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  var hasAny = formData.patents.some(function(p) { return p.name; });
  if (!hasAny) return '';
  var items = [];
  for (var i = 0; i < formData.patents.length; i++) {
    var pat = formData.patents[i];
    if (!pat.name) continue;
    items.push(patentItemHTML_5_(pat));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">专利</h3>' +
    '</div>' + items.join('');
}

function patentItemHTML_5_(pat) {
  var html = '<div class="mb-4">';
  html += '<p class="font-semibold text-gray-900 break-words">' + pat.name + '</p>';
  var meta = [];
  if (pat.number) meta.push('专利号：' + pat.number);
  if (pat.date) meta.push(pat.date);
  if (pat.type) meta.push(pat.type);
  if (pat.status) meta.push(pat.status);
  if (pat.inventorOrder) meta.push('发明人排序：' + pat.inventorOrder);
  if (meta.length > 0) {
    html += '<p class="text-xs text-gray-500 break-words mt-0.5">' + meta.join(' | ') + '</p>';
  }
  html += '</div>';
  return html;
}

// 著作权
function sectionCopyrights_5_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  var hasAny = formData.copyrights.some(function(c) { return c.name; });
  if (!hasAny) return '';
  var items = [];
  for (var i = 0; i < formData.copyrights.length; i++) {
    var cr = formData.copyrights[i];
    if (!cr.name) continue;
    items.push(copyrightItemHTML_5_(cr));
  }
  if (items.length === 0) return '';
  return '<div class="border-l-4 border-indigo-500 pl-3 mb-3">' +
    '<h3 class="text-lg font-bold text-gray-800">著作权</h3>' +
    '</div>' + items.join('');
}

function copyrightItemHTML_5_(cr) {
  var html = '<div class="mb-4">';
  html += '<p class="font-semibold text-gray-900 break-words">' + cr.name + '</p>';
  var meta = [];
  if (cr.number) meta.push('登记号：' + cr.number);
  if (cr.date) meta.push(cr.date);
  if (meta.length > 0) {
    html += '<p class="text-xs text-gray-500 break-words mt-0.5">' + meta.join(' | ') + '</p>';
  }
  html += '</div>';
  return html;
}

// ========== 公开 API ==========

window.generateTemplate5Sidebar = function(formData) {
  return sidebarHTML_5_(formData);
};

window.generateTemplate5Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_5_ },
    { id: 'skills',       fn: sectionSkills_5_ },
    { id: 'experience',   fn: sectionExperience_5_ },
    { id: 'projects',     fn: sectionProjects_5_ },
    { id: 'campus',       fn: sectionCampus_5_ },
    { id: 'papers',       fn: sectionPapers_5_ },
    { id: 'patents',      fn: sectionPatents_5_ },
    { id: 'copyrights',   fn: sectionCopyrights_5_ }
  ];
  for (var i = 0; i < renderers.length; i++) {
    var r = renderers[i];
    var html = r.fn(formData);
    if (html) {
      sections.push({ id: r.id, html: html });
    }
  }
  return sections;
};

window.generateTemplate5Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full bg-white">' +
    '<div class="w-2/5 bg-gradient-to-b from-indigo-50 to-blue-50 p-5 flex-shrink-0" style="overflow:hidden;">' +
      sidebarHTML_5_(formData) +
    '</div>' +
    '<div class="w-3/5 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate5 = function(formData) {
  var sections = window.generateTemplate5Sections(formData);
  return window.generateTemplate5Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate5ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full bg-white">' +
    '<div class="bg-indigo-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

window.generateTemplate5Items = function(formData) {
  var all = [];

  function add(id, headerHtml, itemHtmls) {
    if (!itemHtmls || itemHtmls.length === 0) return;
    all.push({ id: id, type: 'header', html: headerHtml });
    for (var i = 0; i < itemHtmls.length; i++) {
      all.push({ id: id, type: 'item', html: itemHtmls[i] });
    }
  }

  // 教育背景
  if (formData.education && formData.education.length > 0) {
    var eduItems = [];
    for (var i = 0; i < formData.education.length; i++) {
      eduItems.push(educationItemHTML_5_(formData.education[i]));
    }
    add('education',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">教育背景</h3></div>',
      eduItems);
  }

  // 实习工作经历
  if (formData.experience && formData.experience.length > 0) {
    var expItems = [];
    for (var i = 0; i < formData.experience.length; i++) {
      var exp = formData.experience[i];
      if (!exp.company && !exp.position) continue;
      expItems.push(experienceItemHTML_5_(exp));
    }
    add('experience',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">实习工作经历</h3></div>',
      expItems);
  }

  // 项目经历
  if (formData.projects && formData.projects.length > 0 && formData.projects.some(function(p) { return p.name; })) {
    var projItems = [];
    for (var i = 0; i < formData.projects.length; i++) {
      var proj = formData.projects[i];
      if (!proj.name) continue;
      projItems.push(projectItemHTML_5_(proj));
    }
    add('projects',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">项目经历</h3></div>',
      projItems);
  }

  // 校园经历
  if (formData.campus && formData.campus.length > 0 && formData.campus.some(function(c) { return c.name; })) {
    var camItems = [];
    for (var i = 0; i < formData.campus.length; i++) {
      var cam = formData.campus[i];
      if (!cam.name) continue;
      camItems.push(campusItemHTML_5_(cam));
    }
    add('campus',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">校园经历</h3></div>',
      camItems);
  }

  // 论文
  if (formData.papers && formData.papers.length > 0 && formData.papers.some(function(p) { return p.title; })) {
    var papItems = [];
    for (var i = 0; i < formData.papers.length; i++) {
      var pap = formData.papers[i];
      if (!pap.title) continue;
      papItems.push(paperItemHTML_5_(pap));
    }
    add('papers',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">学术论文</h3></div>',
      papItems);
  }

  // 专利
  if (formData.patents && formData.patents.length > 0 && formData.patents.some(function(p) { return p.name; })) {
    var patItems = [];
    for (var i = 0; i < formData.patents.length; i++) {
      var pat = formData.patents[i];
      if (!pat.name) continue;
      patItems.push(patentItemHTML_5_(pat));
    }
    add('patents',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">专利</h3></div>',
      patItems);
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.length > 0 && formData.copyrights.some(function(c) { return c.name; })) {
    var crItems = [];
    for (var i = 0; i < formData.copyrights.length; i++) {
      var cr = formData.copyrights[i];
      if (!cr.name) continue;
      crItems.push(copyrightItemHTML_5_(cr));
    }
    add('copyrights',
      '<div class="border-l-4 border-indigo-500 pl-3 mb-3"><h3 class="text-lg font-bold text-gray-800">著作权</h3></div>',
      crItems);
  }

  return all;
};

window.template5MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 右侧内容区宽度 = 800 * 3/5 = 480px，padding:1.25rem，测量内容宽度与容器一致
  return '<div style="width:480px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template5MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#4F46E5;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};