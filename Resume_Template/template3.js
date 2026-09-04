// ==============================================
// 模板1：经典专业简历模板
// 布局：左侧固定内容区(35%) + 右侧可分页内容区(65%)
// 主色调：蓝色系，适合通用求职场景
// ==============================================

// ========== 第1页固定内容 HTML（左侧栏） ==========
function sidebarHTML_1_(formData) {
  var html = '';
  
  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-6">' +
      '<img src="' + formData.avatar + '" alt="头像" class="w-32 h-32 rounded-full object-cover border-4 border-blue-100 shadow-md">' +
    '</div>';
  }
  
  // 姓名
  if (formData.fullname) {
    html += '<h1 class="text-2xl font-bold text-center text-gray-800 mb-2">' + formData.fullname + '</h1>';
  }
  
  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-center text-blue-600 font-medium mb-4">' + formData.jobIntention + '</p>';
  }
  
  // 分隔线
  html += '<hr class="border-blue-200 my-4">';
  
  // 联系方式
  html += '<div class="space-y-2 text-sm text-gray-600">';
  if (formData.phone) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">📱</span>' +
      '<span>' + formData.phone + '</span>' +
    '</div>';
  }
  if (formData.email) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">📧</span>' +
      '<span class="truncate">' + formData.email + '</span>' +
    '</div>';
  }
  if (formData.address) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">📍</span>' +
      '<span>' + formData.address + '</span>' +
    '</div>';
  }
  if (formData.website) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">🌐</span>' +
      '<a href="' + formData.website + '" target="_blank" class="text-blue-600 hover:underline truncate">' + formData.website + '</a>' +
    '</div>';
  }
  if (formData.age) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">🎂</span>' +
      '<span>' + formData.age + '岁</span>' +
    '</div>';
  }
  if (formData.politicalStatus) {
    html += '<div class="flex items-center">' +
      '<span class="w-5 text-blue-500 mr-2">🏛️</span>' +
      '<span>' + formData.politicalStatus + '</span>' +
    '</div>';
  }
  html += '</div>';
  
  // 分隔线
  html += '<hr class="border-blue-200 my-4">';
  
  // 自我评价
  if (formData.selfIntro) {
    html += '<div class="mb-4">' +
      '<h3 class="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider">自我评价</h3>' +
      '<p class="text-sm text-gray-600 leading-relaxed whitespace-pre-line">' + formData.selfIntro + '</p>' +
    '</div>';
  }
  
  // 技能标签
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      html += '<div class="mb-4">' +
        '<h3 class="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider">专业技能</h3>' +
        '<div class="flex flex-wrap gap-1.5">';
      skills.forEach(function(skill) {
        html += '<span class="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">' + skill + '</span>';
      });
      html += '</div></div>';
    }
  }
  
  // 荣誉证书
  if (formData.honors) {
    var honors = formData.honors.split('\n').filter(Boolean);
    if (honors.length > 0) {
      html += '<div class="mb-4">' +
        '<h3 class="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider">荣誉证书</h3>' +
        '<ul class="text-sm text-gray-600 space-y-1">';
      honors.forEach(function(honor) {
        html += '<li class="flex items-start">' +
          '<span class="text-blue-500 mr-1.5">•</span>' +
          '<span>' + honor + '</span>' +
        '</li>';
      });
      html += '</ul></div>';
    }
  }
  
  // 技能证书
  if (formData.certificates) {
    var certs = formData.certificates.split('\n').filter(Boolean);
    if (certs.length > 0) {
      html += '<div>' +
        '<h3 class="text-sm font-bold text-gray-700 mb-2 uppercase tracking-wider">技能证书</h3>' +
        '<ul class="text-sm text-gray-600 space-y-1">';
      certs.forEach(function(cert) {
        html += '<li class="flex items-start">' +
          '<span class="text-blue-500 mr-1.5">•</span>' +
          '<span>' + cert + '</span>' +
        '</li>';
      });
      html += '</ul></div>';
    }
  }
  
  return html;
}

// ========== 内容区域各板块渲染函数 ==========
function sectionEducation_1_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">教育背景</h2>' +
    '<div class="space-y-4">';
  
  formData.education.forEach(function(edu) {
    if (!edu.school && !edu.major) return;
    
    html += '<div class="mb-3">';
    // 学校名 + 时间
    html += '<div class="flex justify-between items-baseline mb-1">';
    if (edu.school) {
      html += '<h3 class="font-semibold text-gray-800">' + edu.school + '</h3>';
    }
    if (edu.start || edu.end) {
      html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
    }
    html += '</div>';
    
    // 专业
    if (edu.major) {
      html += '<p class="text-sm text-gray-600 mb-1">' + edu.major + '</p>';
    }
    
    // 主修课程
    if (edu.courses) {
      html += '<p class="text-xs text-gray-500">主修课程：' + edu.courses + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionSkills_1_(formData) {
  // 技能已放在左侧栏，此处返回空
  return '';
}

function sectionExperience_1_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">实习工作经历</h2>' +
    '<div class="space-y-4">';
  
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    
    html += '<div class="mb-4">';
    // 公司名 + 时间
    html += '<div class="flex justify-between items-baseline mb-1">';
    if (exp.company) {
      html += '<h3 class="font-semibold text-gray-800">' + exp.company + '</h3>';
    }
    if (exp.start || exp.end) {
      html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
    }
    html += '</div>';
    
    // 职位
    if (exp.position) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + exp.position + '</p>';
    }
    
    // 工作描述
    if (exp.description) {
      html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + exp.description + '</div>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionProjects_1_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  if (!formData.projects.some(function(p) { return p.name; })) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">项目经历</h2>' +
    '<div class="space-y-4">';
  
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    
    html += '<div class="mb-4">';
    // 项目名 + 时间
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
    if (proj.start || proj.end) {
      html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
    }
    html += '</div>';
    
    // 角色
    if (proj.role) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + proj.role + '</p>';
    }
    
    // 项目描述
    if (proj.description) {
      html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + proj.description + '</div>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionCampus_1_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  if (!formData.campus.some(function(c) { return c.name; })) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">校园经历</h2>' +
    '<div class="space-y-4">';
  
  formData.campus.forEach(function(camp) {
    if (!camp.name) return;
    
    html += '<div class="mb-4">';
    // 活动名 + 时间
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + camp.name + '</h3>';
    if (camp.start || camp.end) {
      html += '<span class="text-sm text-gray-500">' + (camp.start || '') + ' - ' + (camp.end || '') + '</span>';
    }
    html += '</div>';
    
    // 角色
    if (camp.role) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + camp.role + '</p>';
    }
    
    // 描述
    if (camp.description) {
      html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + camp.description + '</div>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionPapers_1_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  if (!formData.papers.some(function(p) { return p.title; })) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">学术论文</h2>' +
    '<div class="space-y-3">';
  
  formData.papers.forEach(function(paper) {
    if (!paper.title) return;
    
    html += '<div class="mb-3">';
    html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + paper.title + '</h3>';
    
    // 期刊信息
    var meta = [];
    if (paper.journal) meta.push(paper.journal);
    if (paper.date) meta.push(paper.date);
    if (paper.authorOrder) meta.push(paper.authorOrder);
    if (paper.indexType) meta.push(paper.indexType);
    
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
    }
    
    // DOI链接
    if (paper.doi) {
      html += '<a href="https://doi.org/' + paper.doi + '" target="_blank" class="text-xs text-blue-600 hover:underline">DOI: ' + paper.doi + '</a>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionPatents_1_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  if (!formData.patents.some(function(p) { return p.name; })) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">专利成果</h2>' +
    '<div class="space-y-3">';
  
  formData.patents.forEach(function(patent) {
    if (!patent.name) return;
    
    html += '<div class="mb-3">';
    html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + patent.name + '</h3>';
    
    // 专利信息
    var meta = [];
    if (patent.number) meta.push('专利号：' + patent.number);
    if (patent.date) meta.push(patent.date);
    if (patent.type) meta.push(patent.type);
    if (patent.status) meta.push(patent.status);
    if (patent.inventorOrder) meta.push(patent.inventorOrder);
    
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionCopyrights_1_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  if (!formData.copyrights.some(function(c) { return c.name; })) return '';
  
  var html = '<div class="mb-6">' +
    '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">软件著作权</h2>' +
    '<div class="space-y-3">';
  
  formData.copyrights.forEach(function(copy) {
    if (!copy.name) return;
    
    html += '<div class="mb-3">';
    html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + copy.name + '</h3>';
    
    // 著作权信息
    var meta = [];
    if (copy.number) meta.push('登记号：' + copy.number);
    if (copy.date) meta.push(copy.date);
    
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

// ========== 公开 API ==========
window.generateTemplate1Sidebar = function(formData) {
  return sidebarHTML_1_(formData);
};

window.generateTemplate1Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_1_ },
    { id: 'skills',       fn: sectionSkills_1_ },
    { id: 'experience',   fn: sectionExperience_1_ },
    { id: 'projects',     fn: sectionProjects_1_ },
    { id: 'campus',       fn: sectionCampus_1_ },
    { id: 'papers',       fn: sectionPapers_1_ },
    { id: 'patents',      fn: sectionPatents_1_ },
    { id: 'copyrights',   fn: sectionCopyrights_1_ },
  ];
  
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  
  return sections;
};

// 左右结构第1页
window.generateTemplate1Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[35%] bg-gray-50 p-5" style="overflow:hidden;">' +
      sidebarHTML_1_(formData) +
    '</div>' +
    '<div class="w-[65%] p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate1 = function(formData) {
  var sections = window.generateTemplate1Sections(formData);
  return window.generateTemplate1Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate1ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-blue-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

window.generateTemplate1Items = function(formData) {
  var all = [];
  
  function add(id, headerHtml, itemHtmls) {
    if (!itemHtmls || itemHtmls.length === 0) return;
    all.push({ id: id, type: 'header', html: headerHtml });
    for (var i = 0; i < itemHtmls.length; i++) {
      all.push({ id: id, type: 'item', html: itemHtmls[i] });
    }
  }
  
  // 教育背景
  var eduItems = [];
  if (formData.education && formData.education.length > 0) {
    formData.education.forEach(function(edu) {
      if (!edu.school && !edu.major) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      if (edu.school) html += '<h3 class="font-semibold text-gray-800">' + edu.school + '</h3>';
      if (edu.start || edu.end) html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
      html += '</div>';
      if (edu.major) html += '<p class="text-sm text-gray-600 mb-1">' + edu.major + '</p>';
      if (edu.courses) html += '<p class="text-xs text-gray-500">主修课程：' + edu.courses + '</p>';
      html += '</div>';
      eduItems.push(html);
    });
  }
  add('education', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">教育背景</h2>', eduItems);
  
  // 工作经历
  var expItems = [];
  if (formData.experience && formData.experience.length > 0) {
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      if (exp.company) html += '<h3 class="font-semibold text-gray-800">' + exp.company + '</h3>';
      if (exp.start || exp.end) html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
      html += '</div>';
      if (exp.position) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + exp.position + '</p>';
      if (exp.description) html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + exp.description + '</div>';
      html += '</div>';
      expItems.push(html);
    });
  }
  add('experience', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">实习工作经历</h2>', expItems);
  
  // 项目经历
  var projItems = [];
  if (formData.projects && formData.projects.length > 0) {
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
      if (proj.start || proj.end) html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
      html += '</div>';
      if (proj.role) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + proj.role + '</p>';
      if (proj.description) html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + proj.description + '</div>';
      html += '</div>';
      projItems.push(html);
    });
  }
  add('projects', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">项目经历</h2>', projItems);
  
  // 校园经历
  var campItems = [];
  if (formData.campus && formData.campus.length > 0) {
    formData.campus.forEach(function(camp) {
      if (!camp.name) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + camp.name + '</h3>';
      if (camp.start || camp.end) html += '<span class="text-sm text-gray-500">' + (camp.start || '') + ' - ' + (camp.end || '') + '</span>';
      html += '</div>';
      if (camp.role) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + camp.role + '</p>';
      if (camp.description) html += '<div class="text-sm text-gray-600 whitespace-pre-line leading-relaxed">' + camp.description + '</div>';
      html += '</div>';
      campItems.push(html);
    });
  }
  add('campus', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">校园经历</h2>', campItems);
  
  // 论文
  var paperItems = [];
  if (formData.papers && formData.papers.length > 0) {
    formData.papers.forEach(function(paper) {
      if (!paper.title) return;
      var html = '<div class="mb-3">';
      html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + paper.title + '</h3>';
      var meta = [];
      if (paper.journal) meta.push(paper.journal);
      if (paper.date) meta.push(paper.date);
      if (paper.authorOrder) meta.push(paper.authorOrder);
      if (paper.indexType) meta.push(paper.indexType);
      if (meta.length > 0) html += '<p class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
      if (paper.doi) html += '<a href="https://doi.org/' + paper.doi + '" target="_blank" class="text-xs text-blue-600 hover:underline">DOI: ' + paper.doi + '</a>';
      html += '</div>';
      paperItems.push(html);
    });
  }
  add('papers', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">学术论文</h2>', paperItems);
  
  // 专利
  var patentItems = [];
  if (formData.patents && formData.patents.length > 0) {
    formData.patents.forEach(function(patent) {
      if (!patent.name) return;
      var html = '<div class="mb-3">';
      html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + patent.name + '</h3>';
      var meta = [];
      if (patent.number) meta.push('专利号：' + patent.number);
      if (patent.date) meta.push(patent.date);
      if (patent.type) meta.push(patent.type);
      if (patent.status) meta.push(patent.status);
      if (patent.inventorOrder) meta.push(patent.inventorOrder);
      if (meta.length > 0) html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
      html += '</div>';
      patentItems.push(html);
    });
  }
  add('patents', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">专利成果</h2>', patentItems);
  
  // 著作权
  var copyItems = [];
  if (formData.copyrights && formData.copyrights.length > 0) {
    formData.copyrights.forEach(function(copy) {
      if (!copy.name) return;
      var html = '<div class="mb-3">';
      html += '<h3 class="font-semibold text-gray-800 text-sm mb-1">' + copy.name + '</h3>';
      var meta = [];
      if (copy.number) meta.push('登记号：' + copy.number);
      if (copy.date) meta.push(copy.date);
      if (meta.length > 0) html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
      html += '</div>';
      copyItems.push(html);
    });
  }
  add('copyrights', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">软件著作权</h2>', copyItems);
  
  return all;
};

window.template1MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 内容区宽度 = 800px × 65% = 520px
  return '<div style="width:520px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template1MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#2563EB;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};