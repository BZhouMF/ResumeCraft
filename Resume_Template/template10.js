// ========== 第1页固定内容 HTML ==========
function sidebarHTML_10_(formData) {
  var html = '';
  
  // 头像区域
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-6">';
    html += '<img src="' + formData.avatar + '" alt="头像" class="w-32 h-32 rounded-full object-cover border-4 border-violet-200 shadow-md">';
    html += '</div>';
  }
  
  // 姓名
  if (formData.fullname) {
    html += '<h1 class="text-2xl font-bold text-center text-violet-800 mb-2">' + formData.fullname + '</h1>';
  }
  
  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-center text-violet-600 font-medium mb-4">' + formData.jobIntention + '</p>';
  }
  
  // 分隔线
  html += '<div class="border-b border-violet-200 mb-4"></div>';
  
  // 基本信息
  var hasBasicInfo = false;
  var basicInfoHtml = '';
  
  if (formData.age) {
    hasBasicInfo = true;
    basicInfoHtml += '<div class="flex items-center mb-2">';
    basicInfoHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    basicInfoHtml += '<span class="text-gray-700 text-sm">年龄：' + formData.age + '</span>';
    basicInfoHtml += '</div>';
  }
  
  if (formData.politicalStatus) {
    hasBasicInfo = true;
    basicInfoHtml += '<div class="flex items-center mb-2">';
    basicInfoHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    basicInfoHtml += '<span class="text-gray-700 text-sm">政治面貌：' + formData.politicalStatus + '</span>';
    basicInfoHtml += '</div>';
  }
  
  if (formData.address) {
    hasBasicInfo = true;
    basicInfoHtml += '<div class="flex items-center mb-2">';
    basicInfoHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    basicInfoHtml += '<span class="text-gray-700 text-sm break-words">地址：' + formData.address + '</span>';
    basicInfoHtml += '</div>';
  }
  
  if (hasBasicInfo) {
    html += '<div class="mb-4">';
    html += '<h3 class="text-sm font-semibold text-violet-700 mb-2 uppercase tracking-wider">基本信息</h3>';
    html += basicInfoHtml;
    html += '</div>';
  }
  
  // 联系方式
  var hasContact = false;
  var contactHtml = '';
  
  if (formData.phone) {
    hasContact = true;
    contactHtml += '<div class="flex items-center mb-2">';
    contactHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    contactHtml += '<span class="text-gray-700 text-sm break-words">电话：' + formData.phone + '</span>';
    contactHtml += '</div>';
  }
  
  if (formData.email) {
    hasContact = true;
    contactHtml += '<div class="flex items-center mb-2">';
    contactHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    contactHtml += '<span class="text-gray-700 text-sm break-words">邮箱：' + formData.email + '</span>';
    contactHtml += '</div>';
  }
  
  if (formData.website) {
    hasContact = true;
    contactHtml += '<div class="flex items-center mb-2">';
    contactHtml += '<span class="w-2 h-2 bg-violet-500 rounded-full mr-2"></span>';
    contactHtml += '<a href="' + formData.website + '" class="text-violet-600 text-sm break-words hover:underline" target="_blank">个人网站</a>';
    contactHtml += '</div>';
  }
  
  if (hasContact) {
    html += '<div class="mb-4">';
    html += '<h3 class="text-sm font-semibold text-violet-700 mb-2 uppercase tracking-wider">联系方式</h3>';
    html += contactHtml;
    html += '</div>';
  }
  
  // 技能标签（侧栏展示）
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      html += '<div class="mb-4">';
      html += '<h3 class="text-sm font-semibold text-violet-700 mb-2 uppercase tracking-wider">核心技能</h3>';
      html += '<div class="flex flex-wrap gap-1.5">';
      skills.forEach(function(skill) {
        html += '<span class="px-2 py-1 bg-violet-100 text-violet-700 text-xs rounded-full">' + skill + '</span>';
      });
      html += '</div>';
      html += '</div>';
    }
  }
  
  return html;
}

// ========== 内容区域各板块渲染函数 ==========
function sectionEducation_10_(formData) {
  if (!formData.education || formData.education.length === 0) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">教育背景</h3>';
  
  formData.education.forEach(function(edu) {
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-start mb-1">';
    html += '<span class="font-semibold text-gray-800">' + (edu.school || '') + '</span>';
    html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
    html += '</div>';
    
    if (edu.major) {
      html += '<p class="text-gray-700 text-sm mb-1">' + edu.major + '</p>';
    }
    
    if (edu.courses) {
      html += '<p class="text-gray-600 text-xs break-words">主修课程：' + edu.courses + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionSkills_10_(formData) {
  if (!formData.skills) {
    return '';
  }
  
  var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (skills.length === 0) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">专业技能</h3>';
  html += '<div class="flex flex-wrap gap-2 mb-4">';
  
  skills.forEach(function(skill) {
    html += '<span class="px-3 py-1.5 bg-violet-50 text-violet-700 text-sm rounded-md border border-violet-200">' + skill + '</span>';
  });
  
  html += '</div>';
  return html;
}

function sectionExperience_10_(formData) {
  if (!formData.experience || formData.experience.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.experience.some(function(exp) {
    return exp.company || exp.position;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">实习工作经历</h3>';
  
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-start mb-1">';
    html += '<span class="font-semibold text-gray-800">' + (exp.company || '') + '</span>';
    html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
    html += '</div>';
    
    if (exp.position) {
      html += '<p class="text-violet-600 text-sm font-medium mb-1">' + exp.position + '</p>';
    }
    
    if (exp.description) {
      html += '<p class="text-gray-600 text-sm break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionProjects_10_(formData) {
  if (!formData.projects || formData.projects.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.projects.some(function(proj) {
    return proj.name;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">项目经历</h3>';
  
  formData.projects.forEach(function(proj) {
    if (!proj.name) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-start mb-1">';
    html += '<span class="font-semibold text-gray-800">' + proj.name + '</span>';
    html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
    html += '</div>';
    
    if (proj.role) {
      html += '<p class="text-violet-600 text-sm font-medium mb-1">' + proj.role + '</p>';
    }
    
    if (proj.description) {
      html += '<p class="text-gray-600 text-sm break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionCampus_10_(formData) {
  if (!formData.campus || formData.campus.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.campus.some(function(cam) {
    return cam.name;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">校园经历</h3>';
  
  formData.campus.forEach(function(cam) {
    if (!cam.name) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-start mb-1">';
    html += '<span class="font-semibold text-gray-800">' + cam.name + '</span>';
    html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
    html += '</div>';
    
    if (cam.role) {
      html += '<p class="text-violet-600 text-sm font-medium mb-1">' + cam.role + '</p>';
    }
    
    if (cam.description) {
      html += '<p class="text-gray-600 text-sm break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionPapers_10_(formData) {
  if (!formData.papers || formData.papers.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.papers.some(function(paper) {
    return paper.title;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">学术论文</h3>';
  
  formData.papers.forEach(function(paper) {
    if (!paper.title) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 mb-1">' + paper.title + '</p>';
    
    var metaParts = [];
    if (paper.journal) metaParts.push(paper.journal);
    if (paper.date) metaParts.push(paper.date);
    if (paper.authorOrder) metaParts.push(paper.authorOrder);
    if (paper.indexType) metaParts.push(paper.indexType);
    
    if (metaParts.length > 0) {
      html += '<p class="text-gray-600 text-xs mb-1">' + metaParts.join(' | ') + '</p>';
    }
    
    if (paper.doi) {
      var doiUrl = paper.doi;
      if (!doiUrl.startsWith('https://')) {
        doiUrl = 'https://doi.org/' + doiUrl;
      }
      html += '<a href="' + doiUrl + '" class="text-violet-600 text-xs hover:underline break-words" target="_blank">DOI: ' + paper.doi + '</a>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionPatents_10_(formData) {
  if (!formData.patents || formData.patents.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.patents.some(function(patent) {
    return patent.name;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">专利成果</h3>';
  
  formData.patents.forEach(function(patent) {
    if (!patent.name) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 mb-1">' + patent.name + '</p>';
    
    var metaParts = [];
    if (patent.number) metaParts.push('专利号：' + patent.number);
    if (patent.date) metaParts.push(patent.date);
    if (patent.type) metaParts.push(patent.type);
    if (patent.status) metaParts.push(patent.status);
    if (patent.inventorOrder) metaParts.push(patent.inventorOrder);
    
    if (metaParts.length > 0) {
      html += '<p class="text-gray-600 text-xs">' + metaParts.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionCopyrights_10_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) {
    return '';
  }
  
  var hasValidItems = formData.copyrights.some(function(copy) {
    return copy.name;
  });
  
  if (!hasValidItems) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">软件著作权</h3>';
  
  formData.copyrights.forEach(function(copy) {
    if (!copy.name) {
      return;
    }
    
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 mb-1">' + copy.name + '</p>';
    
    var metaParts = [];
    if (copy.number) metaParts.push('登记号：' + copy.number);
    if (copy.date) metaParts.push(copy.date);
    
    if (metaParts.length > 0) {
      html += '<p class="text-gray-600 text-xs">' + metaParts.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionHonors_10_(formData) {
  if (!formData.honors) {
    return '';
  }
  
  var honors = formData.honors.split('\n').filter(Boolean);
  if (honors.length === 0) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">荣誉证书</h3>';
  html += '<ul class="list-disc list-inside text-gray-700 text-sm space-y-1 mb-4">';
  
  honors.forEach(function(honor) {
    html += '<li>' + honor + '</li>';
  });
  
  html += '</ul>';
  return html;
}

function sectionCertificates_10_(formData) {
  if (!formData.certificates) {
    return '';
  }
  
  var certificates = formData.certificates.split('\n').filter(Boolean);
  if (certificates.length === 0) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">技能证书</h3>';
  html += '<ul class="list-disc list-inside text-gray-700 text-sm space-y-1 mb-4">';
  
  certificates.forEach(function(cert) {
    html += '<li>' + cert + '</li>';
  });
  
  html += '</ul>';
  return html;
}

function sectionSelfIntro_10_(formData) {
  if (!formData.selfIntro) {
    return '';
  }
  
  var html = '';
  html += '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">自我评价</h3>';
  html += '<p class="text-gray-700 text-sm break-words mb-4">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
  
  return html;
}

// ========== 公开 API ==========
window.generateTemplate10Sidebar = function(formData) {
  return sidebarHTML_10_(formData);
};

window.generateTemplate10Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_10_ },
    { id: 'selfIntro',    fn: sectionSelfIntro_10_ },
    { id: 'experience',   fn: sectionExperience_10_ },
    { id: 'projects',     fn: sectionProjects_10_ },
    { id: 'campus',       fn: sectionCampus_10_ },
    { id: 'skills',       fn: sectionSkills_10_ },
    { id: 'papers',       fn: sectionPapers_10_ },
    { id: 'patents',      fn: sectionPatents_10_ },
    { id: 'copyrights',   fn: sectionCopyrights_10_ },
    { id: 'honors',       fn: sectionHonors_10_ },
    { id: 'certificates', fn: sectionCertificates_10_ },
  ];
  
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) {
      sections.push({ id: r.id, html: html });
    }
  });
  
  return sections;
};

// 左右结构第1页
window.generateTemplate10Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[35%] bg-violet-50 p-5" style="overflow:hidden;">' +
      sidebarHTML_10_(formData) +
    '</div>' +
    '<div class="w-[65%] p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate10 = function(formData) {
  var sections = window.generateTemplate10Sections(formData);
  return window.generateTemplate10Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate10ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-violet-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

window.generateTemplate10Items = function(formData) {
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
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-start mb-1">';
      html += '<span class="font-semibold text-gray-800">' + (edu.school || '') + '</span>';
      html += '<span class="text-sm text-gray-500">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
      html += '</div>';
      
      if (edu.major) {
        html += '<p class="text-gray-700 text-sm mb-1">' + edu.major + '</p>';
      }
      
      if (edu.courses) {
        html += '<p class="text-gray-600 text-xs break-words">主修课程：' + edu.courses + '</p>';
      }
      html += '</div>';
      eduItems.push(html);
    });
  }
  add('education', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">教育背景</h3>', eduItems);
  
  // 自我评价
  if (formData.selfIntro) {
    var selfIntroHtml = '<p class="text-gray-700 text-sm break-words mb-4">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
    add('selfIntro', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">自我评价</h3>', [selfIntroHtml]);
  }
  
  // 实习工作经历
  var expItems = [];
  if (formData.experience && formData.experience.length > 0) {
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-start mb-1">';
      html += '<span class="font-semibold text-gray-800">' + (exp.company || '') + '</span>';
      html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
      html += '</div>';
      
      if (exp.position) {
        html += '<p class="text-violet-600 text-sm font-medium mb-1">' + exp.position + '</p>';
      }
      
      if (exp.description) {
        html += '<p class="text-gray-600 text-sm break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
      }
      html += '</div>';
      expItems.push(html);
    });
  }
  add('experience', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">实习工作经历</h3>', expItems);
  
  // 项目经历
  var projItems = [];
  if (formData.projects && formData.projects.length > 0) {
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-start mb-1">';
      html += '<span class="font-semibold text-gray-800">' + proj.name + '</span>';
      html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
      html += '</div>';
      
      if (proj.role) {
        html += '<p class="text-violet-600 text-sm font-medium mb-1">' + proj.role + '</p>';
      }
      
      if (proj.description) {
        html += '<p class="text-gray-600 text-sm break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
      }
      html += '</div>';
      projItems.push(html);
    });
  }
  add('projects', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">项目经历</h3>', projItems);
  
  // 校园经历
  var campusItems = [];
  if (formData.campus && formData.campus.length > 0) {
    formData.campus.forEach(function(cam) {
      if (!cam.name) return;
      
      var html = '<div class="mb-4">';
      html += '<div class="flex justify-between items-start mb-1">';
      html += '<span class="font-semibold text-gray-800">' + cam.name + '</span>';
      html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
      html += '</div>';
      
      if (cam.role) {
        html += '<p class="text-violet-600 text-sm font-medium mb-1">' + cam.role + '</p>';
      }
      
      if (cam.description) {
        html += '<p class="text-gray-600 text-sm break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
      }
      html += '</div>';
      campusItems.push(html);
    });
  }
  add('campus', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">校园经历</h3>', campusItems);
  
  // 专业技能
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      var skillsHtml = '<div class="flex flex-wrap gap-2 mb-4">';
      skills.forEach(function(skill) {
        skillsHtml += '<span class="px-3 py-1.5 bg-violet-50 text-violet-700 text-sm rounded-md border border-violet-200">' + skill + '</span>';
      });
      skillsHtml += '</div>';
      add('skills', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">专业技能</h3>', [skillsHtml]);
    }
  }
  
  // 学术论文
  var paperItems = [];
  if (formData.papers && formData.papers.length > 0) {
    formData.papers.forEach(function(paper) {
      if (!paper.title) return;
      
      var html = '<div class="mb-4">';
      html += '<p class="font-semibold text-gray-800 mb-1">' + paper.title + '</p>';
      
      var metaParts = [];
      if (paper.journal) metaParts.push(paper.journal);
      if (paper.date) metaParts.push(paper.date);
      if (paper.authorOrder) metaParts.push(paper.authorOrder);
      if (paper.indexType) metaParts.push(paper.indexType);
      
      if (metaParts.length > 0) {
        html += '<p class="text-gray-600 text-xs mb-1">' + metaParts.join(' | ') + '</p>';
      }
      
      if (paper.doi) {
        var doiUrl = paper.doi;
        if (!doiUrl.startsWith('https://')) {
          doiUrl = 'https://doi.org/' + doiUrl;
        }
        html += '<a href="' + doiUrl + '" class="text-violet-600 text-xs hover:underline break-words" target="_blank">DOI: ' + paper.doi + '</a>';
      }
      html += '</div>';
      paperItems.push(html);
    });
  }
  add('papers', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">学术论文</h3>', paperItems);
  
  // 专利成果
  var patentItems = [];
  if (formData.patents && formData.patents.length > 0) {
    formData.patents.forEach(function(patent) {
      if (!patent.name) return;
      
      var html = '<div class="mb-4">';
      html += '<p class="font-semibold text-gray-800 mb-1">' + patent.name + '</p>';
      
      var metaParts = [];
      if (patent.number) metaParts.push('专利号：' + patent.number);
      if (patent.date) metaParts.push(patent.date);
      if (patent.type) metaParts.push(patent.type);
      if (patent.status) metaParts.push(patent.status);
      if (patent.inventorOrder) metaParts.push(patent.inventorOrder);
      
      if (metaParts.length > 0) {
        html += '<p class="text-gray-600 text-xs">' + metaParts.join(' | ') + '</p>';
      }
      html += '</div>';
      patentItems.push(html);
    });
  }
  add('patents', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">专利成果</h3>', patentItems);
  
  // 软件著作权
  var copyrightItems = [];
  if (formData.copyrights && formData.copyrights.length > 0) {
    formData.copyrights.forEach(function(copy) {
      if (!copy.name) return;
      
      var html = '<div class="mb-4">';
      html += '<p class="font-semibold text-gray-800 mb-1">' + copy.name + '</p>';
      
      var metaParts = [];
      if (copy.number) metaParts.push('登记号：' + copy.number);
      if (copy.date) metaParts.push(copy.date);
      
      if (metaParts.length > 0) {
        html += '<p class="text-gray-600 text-xs">' + metaParts.join(' | ') + '</p>';
      }
      html += '</div>';
      copyrightItems.push(html);
    });
  }
  add('copyrights', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">软件著作权</h3>', copyrightItems);
  
  // 荣誉证书
  if (formData.honors) {
    var honors = formData.honors.split('\n').filter(Boolean);
    if (honors.length > 0) {
      var honorsHtml = '<ul class="list-disc list-inside text-gray-700 text-sm space-y-1 mb-4">';
      honors.forEach(function(honor) {
        honorsHtml += '<li>' + honor + '</li>';
      });
      honorsHtml += '</ul>';
      add('honors', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">荣誉证书</h3>', [honorsHtml]);
    }
  }
  
  // 技能证书
  if (formData.certificates) {
    var certificates = formData.certificates.split('\n').filter(Boolean);
    if (certificates.length > 0) {
      var certsHtml = '<ul class="list-disc list-inside text-gray-700 text-sm space-y-1 mb-4">';
      certificates.forEach(function(cert) {
        certsHtml += '<li>' + cert + '</li>';
      });
      certsHtml += '</ul>';
      add('certificates', '<h3 class="text-lg font-bold text-violet-800 mb-3 pb-1 border-b-2 border-violet-500">技能证书</h3>', [certsHtml]);
    }
  }
  
  return all;
};

window.template10MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 内容区宽度 = 800 × 65% = 520px
  return '<div style="width:520px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template10MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#7C3AED;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};