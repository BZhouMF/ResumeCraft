// ========== 第1页固定内容 HTML ==========
function sidebarHTML_8_(formData) {
  var html = '';
  
  // 头像（方形设计，区别于圆形和圆角矩形）
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-6">' +
      '<img src="' + formData.avatar + '" alt="头像" class="w-32 h-32 rounded-md object-cover border-4 border-indigo-100 shadow-sm" />' +
    '</div>';
  }
  
  // 姓名
  if (formData.fullname) {
    html += '<h1 class="text-3xl font-bold text-center text-gray-800 mb-2">' + formData.fullname + '</h1>';
  }
  
  // 求职意向
  
  if (formData.jobIntention) {
    html += '<p class="text-center text-indigo-600 font-medium mb-6">' + formData.jobIntention + '</p>';
  }
  
  // 基本信息分隔线
  html += '<div class="border-t border-gray-200 my-4"></div>';
  
  // 联系方式（使用CSS小圆点代替emoji，保证跨平台一致性）
  html += '<div class="space-y-3 text-sm">';
  
  if (formData.phone) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700 break-words">电话：' + formData.phone + '</span>' +
    '</div>';
  }
  
  if (formData.email) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700 break-words">邮箱：' + formData.email + '</span>' +
    '</div>';
  }
  
  if (formData.website) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700 break-words">网站：' + formData.website + '</span>' +
    '</div>';
  }
  
  if (formData.address) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700 break-words">地址：' + formData.address + '</span>' +
    '</div>';
  }
  
  if (formData.age) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700">年龄：' + formData.age + '岁</span>' +
    '</div>';
  }
  
  if (formData.politicalStatus) {
    html += '<div class="flex items-center">' +
      '<span class="w-2 h-2 bg-indigo-500 rounded-full mr-3 flex-shrink-0"></span>' +
      '<span class="text-gray-700">政治面貌：' + formData.politicalStatus + '</span>' +
    '</div>';
  }
  
  html += '</div>';
  
  return html;
}

// ========== 内容区域各板块渲染函数 ==========
function sectionSelfIntro_8_(formData) {
  if (!formData.selfIntro) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">自我评价</h2>' +
  '</div>';
  
  html += '<p class="text-sm text-gray-600 leading-relaxed break-words mb-4">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
  
  return html;
}

function sectionEducation_8_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">教育背景</h2>' +
  '</div>';
  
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
  
  return html;
}

function sectionSkills_8_(formData) {
  if (!formData.skills) return '';
  var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (skills.length === 0) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">专业技能</h2>' +
  '</div>';
  
  html += '<div class="flex flex-wrap gap-2 mb-4">';
  skills.forEach(function(skill) {
    html += '<span class="px-3 py-1.5 bg-indigo-50 text-indigo-700 text-sm rounded-md shadow-sm">' + skill + '</span>';
  });
  html += '</div>';
  
  return html;
}

function sectionExperience_8_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  
  var hasValid = formData.experience.some(function(exp) {
    return exp.company || exp.position;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">工作经历</h2>' +
  '</div>';
  
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    
    html += '<div class="bg-gray-50 p-3 rounded-md mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + (exp.company || '') + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
    html += '</div>';
    
    if (exp.position) {
      html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + exp.position + '</p>';
    }
    
    if (exp.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionProjects_8_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  
  var hasValid = formData.projects.some(function(proj) {
    return proj.name;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">项目经历</h2>' +
  '</div>';
  
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    
    html += '<div class="bg-gray-50 p-3 rounded-md mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
    html += '</div>';
    
    if (proj.role) {
      html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + proj.role + '</p>';
    }
    
    if (proj.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionCampus_8_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  
  var hasValid = formData.campus.some(function(cam) {
    return cam.name;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">校园经历</h2>' +
  '</div>';
  
  formData.campus.forEach(function(cam) {
    if (!cam.name) return;
    
    html += '<div class="bg-gray-50 p-3 rounded-md mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<h3 class="font-semibold text-gray-800">' + cam.name + '</h3>';
    html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
    html += '</div>';
    
    if (cam.role) {
      html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + cam.role + '</p>';
    }
    
    if (cam.description) {
      html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionHonors_8_(formData) {
  if (!formData.honors) return '';
  var honors = formData.honors.split('\n').filter(Boolean);
  if (honors.length === 0) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">荣誉奖项</h2>' +
  '</div>';
  
  html += '<ul class="space-y-1 text-sm text-gray-600 mb-4">';
  honors.forEach(function(honor) {
    html += '<li class="flex items-start">' +
      '<span class="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>' +
      '<span class="break-words">' + honor + '</span>' +
    '</li>';
  });
  html += '</ul>';
  
  return html;
}

function sectionCertificates_8_(formData) {
  if (!formData.certificates) return '';
  var certificates = formData.certificates.split('\n').filter(Boolean);
  if (certificates.length === 0) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">技能证书</h2>' +
  '</div>';
  
  html += '<ul class="space-y-1 text-sm text-gray-600 mb-4">';
  certificates.forEach(function(cert) {
    html += '<li class="flex items-start">' +
      '<span class="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>' +
      '<span class="break-words">' + cert + '</span>' +
    '</li>';
  });
  html += '</ul>';
  
  return html;
}

function sectionPapers_8_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  
  var hasValid = formData.papers.some(function(paper) {
    return paper.title;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">学术论文</h2>' +
  '</div>';
  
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
      html += '<a href="' + doiUrl + '" target="_blank" class="text-xs text-indigo-600 hover:underline break-words">DOI: ' + paper.doi + '</a>';
    }
    html += '</div>';
  });
  
  return html;
}

function sectionPatents_8_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  
  var hasValid = formData.patents.some(function(patent) {
    return patent.name;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">专利成果</h2>' +
  '</div>';
  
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
  
  return html;
}

function sectionCopyrights_8_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  
  var hasValid = formData.copyrights.some(function(cr) {
    return cr.name;
  });
  if (!hasValid) return '';
  
  var html = '';
  html += '<div class="flex items-center mb-4">' +
    '<div class="w-0.5 h-6 bg-indigo-500 mr-1"></div>' +
    '<div class="w-0.5 h-6 bg-indigo-400 mr-3"></div>' +
    '<h2 class="text-lg font-bold text-gray-800">软件著作权</h2>' +
  '</div>';
  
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
  
  return html;
}

// ========== 公开 API ==========
window.generateTemplate8Sidebar = function(formData) {
  return sidebarHTML_8_(formData);
};

window.generateTemplate8Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'selfIntro',    fn: sectionSelfIntro_8_ },
    { id: 'education',    fn: sectionEducation_8_ },
    { id: 'skills',       fn: sectionSkills_8_ },
    { id: 'experience',   fn: sectionExperience_8_ },
    { id: 'projects',     fn: sectionProjects_8_ },
    { id: 'campus',       fn: sectionCampus_8_ },
    { id: 'honors',       fn: sectionHonors_8_ },
    { id: 'certificates', fn: sectionCertificates_8_ },
    { id: 'papers',       fn: sectionPapers_8_ },
    { id: 'patents',      fn: sectionPatents_8_ },
    { id: 'copyrights',   fn: sectionCopyrights_8_ },
  ];
  
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  
  return sections;
};

// 40/60黄金比例分栏布局
window.generateTemplate8Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[40%] bg-gray-50 p-5" style="overflow:hidden;">' +
      sidebarHTML_8_(formData) +
    '</div>' +
    '<div class="w-[60%] p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate8 = function(formData) {
  var sections = window.generateTemplate8Sections(formData);
  return window.generateTemplate8Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

// 续页深紫色主题条
window.generateTemplate8ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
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

window.generateTemplate8Items = function(formData) {
  var all = [];
  
  function add(id, headerHtml, itemHtmls) {
    if (!itemHtmls || itemHtmls.length === 0) return;
    all.push({ id: id, type: 'header', html: headerHtml });
    for (var i = 0; i < itemHtmls.length; i++) {
      all.push({ id: id, type: 'item', html: itemHtmls[i] });
    }
  }
  
  // 自我评价（整体作为一个item）
  var selfIntroItems = [];
  if (formData.selfIntro) {
    var html = '<p class="text-sm text-gray-600 leading-relaxed break-words mb-4">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
    selfIntroItems.push(html);
  }
  add('selfIntro', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">自我评价</h2></div>', selfIntroItems);
  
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
  add('education', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">教育背景</h2></div>', eduItems);
  
  // 专业技能（整体作为一个item）
  var skillItems = [];
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      var html = '<div class="flex flex-wrap gap-2 mb-4">';
      skills.forEach(function(skill) {
        html += '<span class="px-3 py-1.5 bg-indigo-50 text-indigo-700 text-sm rounded-md shadow-sm">' + skill + '</span>';
      });
      html += '</div>';
      skillItems.push(html);
    }
  }
  add('skills', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">专业技能</h2></div>', skillItems);
  
  // 工作经历（卡片式）
  var expItems = [];
  if (formData.experience && formData.experience.length > 0) {
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      var html = '<div class="bg-gray-50 p-3 rounded-md mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + (exp.company || '') + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
      html += '</div>';
      if (exp.position) html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + exp.position + '</p>';
      if (exp.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      expItems.push(html);
    });
  }
  add('experience', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">工作经历</h2></div>', expItems);
  
  // 项目经历（卡片式）
  var projItems = [];
  if (formData.projects && formData.projects.length > 0) {
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var html = '<div class="bg-gray-50 p-3 rounded-md mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + proj.name + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
      html += '</div>';
      if (proj.role) html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + proj.role + '</p>';
      if (proj.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      projItems.push(html);
    });
  }
  add('projects', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">项目经历</h2></div>', projItems);
  
  // 校园经历（卡片式）
  var campusItems = [];
  if (formData.campus && formData.campus.length > 0) {
    formData.campus.forEach(function(cam) {
      if (!cam.name) return;
      var html = '<div class="bg-gray-50 p-3 rounded-md mb-4">';
      html += '<div class="flex justify-between items-baseline mb-1">';
      html += '<h3 class="font-semibold text-gray-800">' + cam.name + '</h3>';
      html += '<span class="text-sm text-gray-500">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>';
      html += '</div>';
      if (cam.role) html += '<p class="text-sm text-indigo-600 font-medium mb-2">' + cam.role + '</p>';
      if (cam.description) html += '<p class="text-sm text-gray-600 leading-relaxed break-words">' + cam.description.replace(/\n/g, '<br/>') + '</p>';
      html += '</div>';
      campusItems.push(html);
    });
  }
  add('campus', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">校园经历</h2></div>', campusItems);
  
  // 荣誉奖项
  var honorItems = [];
  if (formData.honors) {
    var honors = formData.honors.split('\n').filter(Boolean);
    if (honors.length > 0) {
      var html = '<ul class="space-y-1 text-sm text-gray-600 mb-4">';
      honors.forEach(function(honor) {
        html += '<li class="flex items-start">' +
          '<span class="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>' +
          '<span class="break-words">' + honor + '</span>' +
        '</li>';
      });
      html += '</ul>';
      honorItems.push(html);
    }
  }
  add('honors', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">荣誉奖项</h2></div>', honorItems);
  
  // 技能证书
  var certItems = [];
  if (formData.certificates) {
    var certificates = formData.certificates.split('\n').filter(Boolean);
    if (certificates.length > 0) {
      var html = '<ul class="space-y-1 text-sm text-gray-600 mb-4">';
      certificates.forEach(function(cert) {
        html += '<li class="flex items-start">' +
          '<span class="w-1.5 h-1.5 bg-indigo-500 rounded-full mt-1.5 mr-2 flex-shrink-0"></span>' +
          '<span class="break-words">' + cert + '</span>' +
        '</li>';
      });
      html += '</ul>';
      certItems.push(html);
    }
  }
  add('certificates', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">技能证书</h2></div>', certItems);
  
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
        html += '<a href="' + doiUrl + '" target="_blank" class="text-xs text-indigo-600 hover:underline break-words">DOI: ' + paper.doi + '</a>';
      }
      html += '</div>';
      paperItems.push(html);
    });
  }
  add('papers', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">学术论文</h2></div>', paperItems);
  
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
  add('patents', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">专利成果</h2></div>', patentItems);
  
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
  add('copyrights', '<div class="flex items-center mb-4"><div class="w-0.5 h-6 bg-indigo-500 mr-1"></div><div class="w-0.5 h-6 bg-indigo-400 mr-3"></div><h2 class="text-lg font-bold text-gray-800">软件著作权</h2></div>', crItems);
  
  return all;
};

window.template8MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 内容区宽度 = 800 × 60% = 480px
  return '<div style="width:480px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template8MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#4F46E5;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};