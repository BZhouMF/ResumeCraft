// ========== 第1页固定内容 HTML ==========
function sidebarHTML_4_(formData) {
  var html = '';
  
  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-6">' +
      '<img src="' + formData.avatar + '" alt="头像" class="w-32 h-32 rounded-full object-cover border-4 border-blue-100 shadow-md" />' +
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
  
  // 基本信息分隔线
  html += '<div class="border-t border-gray-200 my-4"></div>';
  
  // 联系方式
  html += '<div class="space-y-3 text-sm">';
  
  if (formData.phone) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">📱</span>' +
      '<span class="text-gray-700 break-words">' + formData.phone + '</span>' +
    '</div>';
  }
  
  if (formData.email) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">📧</span>' +
      '<span class="text-gray-700 break-words">' + formData.email + '</span>' +
    '</div>';
  }
  
  if (formData.website) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">🌐</span>' +
      '<span class="text-gray-700 break-words">' + formData.website + '</span>' +
    '</div>';
  }
  
  if (formData.address) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">📍</span>' +
      '<span class="text-gray-700 break-words">' + formData.address + '</span>' +
    '</div>';
  }
  
  if (formData.age) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">🎂</span>' +
      '<span class="text-gray-700">' + formData.age + '岁</span>' +
    '</div>';
  }
  
  if (formData.politicalStatus) {
    html += '<div class="flex items-center">' +
      '<span class="w-6 text-blue-500">🏛️</span>' +
      '<span class="text-gray-700">' + formData.politicalStatus + '</span>' +
    '</div>';
  }
  
  html += '</div>';
  
  // 技能标签
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      html += '<div class="border-t border-gray-200 my-4"></div>';
      html += '<h3 class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">专业技能</h3>';
      html += '<div class="flex flex-wrap gap-2">';
      skills.forEach(function(skill) {
        html += '<span class="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded-full">' + skill + '</span>';
      });
      html += '</div>';
    }
  }
  
  // 荣誉证书
  if (formData.honors) {
    var honors = formData.honors.split('\n').filter(Boolean);
    if (honors.length > 0) {
      html += '<div class="border-t border-gray-200 my-4"></div>';
      html += '<h3 class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">荣誉奖项</h3>';
      html += '<ul class="space-y-1 text-xs text-gray-700">';
      honors.forEach(function(honor) {
        html += '<li class="flex items-start">' +
          '<span class="text-blue-500 mr-2">•</span>' +
          '<span class="break-words">' + honor + '</span>' +
        '</li>';
      });
      html += '</ul>';
    }
  }
  
  // 技能证书
  if (formData.certificates) {
    var certificates = formData.certificates.split('\n').filter(Boolean);
    if (certificates.length > 0) {
      html += '<div class="border-t border-gray-200 my-4"></div>';
      html += '<h3 class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">技能证书</h3>';
      html += '<ul class="space-y-1 text-xs text-gray-700">';
      certificates.forEach(function(cert) {
        html += '<li class="flex items-start">' +
          '<span class="text-blue-500 mr-2">•</span>' +
          '<span class="break-words">' + cert + '</span>' +
        '</li>';
      });
      html += '</ul>';
    }
  }
  
  // 自我评价
  if (formData.selfIntro) {
    html += '<div class="border-t border-gray-200 my-4"></div>';
    html += '<h3 class="text-sm font-bold text-gray-700 mb-3 uppercase tracking-wider">自我评价</h3>';
    html += '<p class="text-xs text-gray-700 leading-relaxed break-words">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
  }
  
  return html;
}

// ========== 内容区域各板块渲染函数 ==========
function sectionEducation_4_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">教育背景</h2>';
  html += '<div class="space-y-4">';
  
  formData.education.forEach(function(edu) {
    if (!edu.school && !edu.major) return;
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + (edu.school || '') + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
    html += '</div>';
    
    if (edu.major) {
      html += '<p class="text-sm text-gray-600 mb-1">' + edu.major + '</p>';
    }
    
    if (edu.courses) {
      html += '<p class="text-xs text-gray-500 break-words">主修课程：' + edu.courses + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionSkills_4_(formData) {
  // 技能已放在侧边栏，此处返回空
  return '';
}

function sectionExperience_4_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  
  var hasValid = formData.experience.some(function(exp) {
    return exp.company || exp.position;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">工作经历</h2>';
  html += '<div class="space-y-4">';
  
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + (exp.company || '') + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
    html += '</div>';
    
    if (exp.position) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + exp.position + '</p>';
    }
    
    if (exp.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionProjects_4_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  
  var hasValid = formData.projects.some(function(proj) {
    return proj.name;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">项目经历</h2>';
  html += '<div class="space-y-4">';
  
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
    html += '</div>';
    
    if (proj.role) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + proj.role + '</p>';
    }
    
    if (proj.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionCampus_4_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  
  var hasValid = formData.campus.some(function(cam) {
    return cam.name;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">校园经历</h2>';
  html += '<div class="space-y-4>';
  
  formData.campus.forEach(function(cam) {
    if (!cam.name) return;
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + cam.name + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
    html += '</div>';
    
    if (cam.role) {
      html += '<p class="text-sm text-blue-600 font-medium mb-2">' + cam.role + '</p>';
    }
    
    if (cam.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionPapers_4_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  
  var hasValid = formData.papers.some(function(paper) {
    return paper.title;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">学术论文</h2>';
  html += '<div class="space-y-4">';
  
  formData.papers.forEach(function(paper) {
    if (!paper.title) return;
    
    html += '<div class="mb-4">';
    html += '<h3 class="font-semibold text-gray-800 mb-1">' + paper.title + '</h3>';
    
    var meta = [];
    if (paper.journal) meta.push(paper.journal);
    if (paper.date) meta.push(paper.date);
    if (paper.authorOrder) meta.push(paper.authorOrder);
    if (paper.indexType) meta.push(paper.indexType);
    
    if (meta.length > 0) {
      html += '<p class="text-sm text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
    }
    
    if (paper.doi) {
      var doiUrl = paper.doi;
      if (!doiUrl.startsWith('https://')) {
        doiUrl = 'https://doi.org/' + doiUrl;
      }
      html += '<a href="' + doiUrl + '" target="_blank" class="text-xs text-blue-600 hover:underline break-words">DOI: ' + paper.doi + '</a>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionPatents_4_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  
  var hasValid = formData.patents.some(function(patent) {
    return patent.name;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">专利成果</h2>';
  html += '<div class="space-y-4">';
  
  formData.patents.forEach(function(patent) {
    if (!patent.name) return;
    
    html += '<div class="mb-4">';
    html += '<h3 class="font-semibold text-gray-800 mb-1">' + patent.name + '</h3>';
    
    var meta = [];
    if (patent.number) meta.push('专利号：' + patent.number);
    if (patent.date) meta.push(patent.date);
    if (patent.type) meta.push(patent.type);
    if (patent.status) meta.push(patent.status);
    if (patent.inventorOrder) meta.push(patent.inventorOrder);
    
    if (meta.length > 0) {
      html += '<p class="text-sm text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

function sectionCopyrights_4_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  
  var hasValid = formData.copyrights.some(function(cr) {
    return cr.name;
  });
  if (!hasValid) return '';
  
  var html = '<div class="mb-6">';
  html += '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">软件著作权</h2>';
  html += '<div class="space-y-4">';
  
  formData.copyrights.forEach(function(cr) {
    if (!cr.name) return;
    
    html += '<div class="mb-4">';
    html += '<h3 class="font-semibold text-gray-800 mb-1">' + cr.name + '</h3>';
    
    var meta = [];
    if (cr.number) meta.push('登记号：' + cr.number);
    if (cr.date) meta.push(cr.date);
    
    if (meta.length > 0) {
      html += '<p class="text-sm text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  html += '</div></div>';
  return html;
}

// ========== 公开 API ==========
window.generateTemplate4Sidebar = function(formData) {
  return sidebarHTML_4_(formData);
};

window.generateTemplate4Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_4_ },
    { id: 'experience',   fn: sectionExperience_4_ },
    { id: 'projects',     fn: sectionProjects_4_ },
    { id: 'campus',       fn: sectionCampus_4_ },
    { id: 'papers',       fn: sectionPapers_4_ },
    { id: 'patents',      fn: sectionPatents_4_ },
    { id: 'copyrights',   fn: sectionCopyrights_4_ },
  ];
  
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  
  return sections;
};

// 左右结构第1页
window.generateTemplate4Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-1/3 bg-gray-50 p-5" style="overflow:hidden;">' +
      sidebarHTML_4_(formData) +
    '</div>' +
    '<div class="w-2/3 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate4 = function(formData) {
  var sections = window.generateTemplate4Sections(formData);
  return window.generateTemplate4Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate4ContinuationPage = function(formData, pageNum, sectionsHtml) {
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

window.generateTemplate4Items = function(formData) {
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
      html += '<h3 class="font-semibold text-gray-800">' + (edu.school || '') + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
      html += '</div>';
      if (edu.major) html += '<p class="text-sm text-gray-600 mb-1">' + edu.major + '</p>';
      if (edu.courses) html += '<p class="text-xs text-gray-500 break-words">主修课程：' + edu.courses + '</p>';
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
      html += '<h3 class="font-semibold text-gray-800">' + (exp.company || '') + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
      html += '</div>';
      if (exp.position) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + exp.position + '</p>';
      if (exp.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      expItems.push(html);
    });
  }
  add('experience', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">工作经历</h2>', expItems);
  
  // 项目经历
  var projItems = [];
  if (formData.projects && formData.projects.length > 0) {
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
      html += '</div>';
      if (proj.role) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + proj.role + '</p>';
      if (proj.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      projItems.push(html);
    });
  }
  add('projects', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">项目经历</h2>', projItems);
  
  // 校园经历
  var campusItems = [];
  if (formData.campus && formData.campus.length > 0) {
    formData.campus.forEach(function(cam) {
      if (!cam.name) return;
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + cam.name + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
      html += '</div>';
      if (cam.role) html += '<p class="text-sm text-blue-600 font-medium mb-2">' + cam.role + '</p>';
      if (cam.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      campusItems.push(html);
    });
  }
  add('campus', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">校园经历</h2>', campusItems);
  
  // 学术论文
  var paperItems = [];
  if (formData.papers && formData.papers.length > 0) {
    formData.papers.forEach(function(paper) {
      if (!paper.title) return;
      var html = '<div class="mb-4">';
      html += '<h3 class="font-semibold text-gray-800 mb-1">' + paper.title + '</h3>';
      var meta = [];
      if (paper.journal) meta.push(paper.journal);
      if (paper.date) meta.push(paper.date);
      if (paper.authorOrder) meta.push(paper.authorOrder);
      if (paper.indexType) meta.push(paper.indexType);
      if (meta.length > 0) html += '<p class="text-sm text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
      if (paper.doi) {
        var doiUrl = paper.doi;
        if (!doiUrl.startsWith('https://')) doiUrl = 'https://doi.org/' + doiUrl;
        html += '<a href="' + doiUrl + '" target="_blank" class="text-xs text-blue-600 hover:underline break-words">DOI: ' + paper.doi + '</a>';
      }
      html += '</div>';
      paperItems.push(html);
    });
  }
  add('papers', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">学术论文</h2>', paperItems);
  
  // 专利成果
  var patentItems = [];
  if (formData.patents && formData.patents.length > 0) {
    formData.patents.forEach(function(patent) {
      if (!patent.name) return;
      var html = '<div class="mb-4">';
      html += '<h3 class="font-semibold text-gray-800 mb-1">' + patent.name + '</h3>';
      var meta = [];
      if (patent.number) meta.push('专利号：' + patent.number);
      if (patent.date) meta.push(patent.date);
      if (patent.type) meta.push(patent.type);
      if (patent.status) meta.push(patent.status);
      if (patent.inventorOrder) meta.push(patent.inventorOrder);
      if (meta.length > 0) html += '<p class="text-sm text-gray-500">' + meta.join(' | ') + '</p>';
      html += '</div>';
      patentItems.push(html);
    });
  }
  add('patents', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">专利成果</h2>', patentItems);
  
  // 软件著作权
  var crItems = [];
  if (formData.copyrights && formData.copyrights.length > 0) {
    formData.copyrights.forEach(function(cr) {
      if (!cr.name) return;
      var html = '<div class="mb-4">';
      html += '<h3 class="font-semibold text-gray-800 mb-1">' + cr.name + '</h3>';
      var meta = [];
      if (cr.number) meta.push('登记号：' + cr.number);
      if (cr.date) meta.push(cr.date);
      if (meta.length > 0) html += '<p class="text-sm text-gray-500">' + meta.join(' | ') + '</p>';
      html += '</div>';
      crItems.push(html);
    });
  }
  add('copyrights', '<h2 class="text-lg font-bold text-gray-800 border-b-2 border-blue-500 pb-1 mb-4">软件著作权</h2>', crItems);
  
  return all;
};

window.template4MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 内容区宽度 = 800 × 2/3 ≈ 534px
  return '<div style="width:534px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template4MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#2563EB;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};