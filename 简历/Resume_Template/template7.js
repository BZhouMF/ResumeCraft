// template7.js — 深蓝侧栏简历模板
// 布局：左侧深蓝背景固定栏（35%）+ 右侧白色内容区（65%）
// 配色：主色 slate-800，强调色 amber-500，金色点缀

// ========== 内部私有函数 ==========

// 第1页固定侧栏内容（不参与分页）
function sidebarHTML_7_(formData) {
  var html = '';
  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-4">' +
              '<div class="w-24 h-24 rounded-full border-4 border-amber-400 overflow-hidden" style="overflow:hidden;">' +
                '<img src="' + formData.avatar + '" alt="头像" class="w-full h-full object-cover" />' +
              '</div>' +
            '</div>';
  }
  // 姓名
  html += '<h1 class="text-2xl font-bold text-white text-center mb-1">' + (formData.fullname || '') + '</h1>';
  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-amber-300 text-sm text-center mb-4">' + formData.jobIntention + '</p>';
  }
  // 联系方式
  html += '<div class="space-y-2 text-sm">';
  if (formData.phone) {
    html += '<div class="flex items-center"><span class="inline-block w-2 h-2 rounded-full bg-amber-400 mr-2 flex-shrink-0"></span><span class="text-gray-200 break-words">' + formData.phone + '</span></div>';
  }
  if (formData.email) {
    html += '<div class="flex items-center"><span class="inline-block w-2 h-2 rounded-full bg-amber-400 mr-2 flex-shrink-0"></span><span class="text-gray-200 break-words">' + formData.email + '</span></div>';
  }
  if (formData.address) {
    html += '<div class="flex items-center"><span class="inline-block w-2 h-2 rounded-full bg-amber-400 mr-2 flex-shrink-0"></span><span class="text-gray-200 break-words">' + formData.address + '</span></div>';
  }
  if (formData.website) {
    html += '<div class="flex items-center"><span class="inline-block w-2 h-2 rounded-full bg-amber-400 mr-2 flex-shrink-0"></span><span class="text-gray-200 break-words">' + formData.website + '</span></div>';
  }
  html += '</div>';

  // 政治面貌 / 年龄（如有）
  var extraInfo = [];
  if (formData.age) extraInfo.push(formData.age + '岁');
  if (formData.politicalStatus) extraInfo.push(formData.politicalStatus);
  if (extraInfo.length) {
    html += '<div class="mt-3 text-sm text-gray-300">' + extraInfo.join(' | ') + '</div>';
  }

  // 技能证书
  if (formData.certificates) {
    var certs = formData.certificates.split('\n').filter(function(s){return s.trim();});
    if (certs.length) {
      html += '<div class="mt-5">' +
                '<h3 class="text-sm font-semibold text-amber-300 uppercase tracking-wide mb-2">技能证书</h3>';
      certs.forEach(function(c) {
        html += '<div class="text-xs text-gray-300 leading-relaxed flex items-start mb-1"><span class="text-amber-400 mr-1 mt-0.5">▸</span><span>' + c.trim() + '</span></div>';
      });
      html += '</div>';
    }
  }

  // 荣誉证书
  if (formData.honors) {
    var honors = formData.honors.split('\n').filter(function(s){return s.trim();});
    if (honors.length) {
      html += '<div class="mt-4">' +
                '<h3 class="text-sm font-semibold text-amber-300 uppercase tracking-wide mb-2">荣誉奖项</h3>';
      honors.forEach(function(h) {
        html += '<div class="text-xs text-gray-300 leading-relaxed flex items-start mb-1"><span class="text-amber-400 mr-1 mt-0.5">★</span><span>' + h.trim() + '</span></div>';
      });
      html += '</div>';
    }
  }

  // 自我评价（限制行数防止溢出）
  if (formData.selfIntro) {
    html += '<div class="mt-5">' +
              '<h3 class="text-sm font-semibold text-amber-300 uppercase tracking-wide mb-1">自我评价</h3>' +
              '<p class="text-xs text-gray-300 leading-relaxed" style="display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;">' +
                formData.selfIntro.replace(/\n/g, '<br/>') +
              '</p>' +
            '</div>';
  }

  return html;
}

// ========== 内容区板块渲染函数 ==========

// 教育背景
function sectionEducation_7_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">教育背景</h3>';
  formData.education.forEach(function(edu) {
    html += '<div class="mb-4 ml-1">' +
              '<div class="flex justify-between items-baseline mb-1">' +
                '<span class="font-semibold text-gray-800">' + (edu.school || '') + '</span>' +
                '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>' +
              '</div>';
    if (edu.major) {
      html += '<div class="text-sm text-gray-600 mb-1">' + edu.major + '</div>';
    }
    if (edu.courses) {
      html += '<div class="text-xs text-gray-500 break-words">主修课程：' + edu.courses + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 专业技能
function sectionSkills_7_(formData) {
  if (!formData.skills) return '';
  var skillsArr = formData.skills.split(',').map(function(s){return s.trim();}).filter(Boolean);
  if (skillsArr.length === 0) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">专业技能</h3>' +
               '<div class="flex flex-wrap gap-2 ml-1">';
  skillsArr.forEach(function(skill) {
    html += '<span class="inline-block bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full">' + skill + '</span>';
  });
  html += '</div></div>';
  return html;
}

// 实习工作经历
function sectionExperience_7_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  var hasAny = formData.experience.some(function(exp){return exp.company || exp.position;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">工作经历</h3>';
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="flex justify-between items-baseline mb-1">' +
                '<span class="font-semibold text-gray-800">' + (exp.company || '') + '</span>' +
                '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>' +
              '</div>';
    if (exp.position) {
      html += '<div class="text-sm text-gray-700 mb-1">' + exp.position + '</div>';
    }
    if (exp.description) {
      html += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 项目经历
function sectionProjects_7_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  var hasAny = formData.projects.some(function(p){return p.name;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">项目经历</h3>';
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="flex justify-between items-baseline mb-1">' +
                '<span class="font-semibold text-gray-800">' + proj.name + '</span>' +
                '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>' +
              '</div>';
    if (proj.role) {
      html += '<div class="text-sm text-gray-700 mb-1">' + proj.role + '</div>';
    }
    if (proj.description) {
      html += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 校园经历
function sectionCampus_7_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  var hasAny = formData.campus.some(function(c){return c.name;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">校园经历</h3>';
  formData.campus.forEach(function(cam) {
    if (!cam.name) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="flex justify-between items-baseline mb-1">' +
                '<span class="font-semibold text-gray-800">' + cam.name + '</span>' +
                '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>' +
              '</div>';
    if (cam.role) {
      html += '<div class="text-sm text-gray-700 mb-1">' + cam.role + '</div>';
    }
    if (cam.description) {
      html += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 论文
function sectionPapers_7_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  var hasAny = formData.papers.some(function(p){return p.title;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">学术论文</h3>';
  formData.papers.forEach(function(paper) {
    if (!paper.title) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="font-semibold text-gray-800 mb-1">' + paper.title + '</div>';
    var meta = [];
    if (paper.journal) meta.push(paper.journal);
    if (paper.date) meta.push(paper.date);
    if (paper.authorOrder) meta.push(paper.authorOrder);
    if (paper.indexType) meta.push(paper.indexType);
    if (meta.length) {
      html += '<div class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</div>';
    }
    if (paper.doi) {
      var doiLink = paper.doi;
      if (doiLink.indexOf('https://') !== 0) {
        doiLink = 'https://doi.org/' + doiLink;
      }
      html += '<a href="' + doiLink + '" target="_blank" class="text-xs text-blue-600 break-words underline">' + doiLink + '</a>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 专利
function sectionPatents_7_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  var hasAny = formData.patents.some(function(p){return p.name;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">专利成果</h3>';
  formData.patents.forEach(function(pat) {
    if (!pat.name) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="font-semibold text-gray-800 mb-1">' + pat.name + '</div>';
    var meta = [];
    if (pat.number) meta.push(pat.number);
    if (pat.date) meta.push(pat.date);
    if (pat.type) meta.push(pat.type);
    if (pat.status) meta.push(pat.status);
    if (pat.inventorOrder) meta.push(pat.inventorOrder);
    if (meta.length) {
      html += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// 著作权
function sectionCopyrights_7_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  var hasAny = formData.copyrights.some(function(c){return c.name;});
  if (!hasAny) return '';
  var html = '<div class="mb-5">' +
               '<h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3 mb-3">软件著作权</h3>';
  formData.copyrights.forEach(function(cr) {
    if (!cr.name) return;
    html += '<div class="mb-4 ml-1">' +
              '<div class="font-semibold text-gray-800 mb-1">' + cr.name + '</div>';
    var meta = [];
    if (cr.number) meta.push(cr.number);
    if (cr.date) meta.push(cr.date);
    if (meta.length) {
      html += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
    }
    html += '</div>';
  });
  html += '</div>';
  return html;
}

// ========== 对外公开API ==========

window.generateTemplate7Sidebar = function(formData) {
  return sidebarHTML_7_(formData);
};

window.generateTemplate7Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation_7_ },
    { id: 'skills',       fn: sectionSkills_7_ },
    { id: 'experience',   fn: sectionExperience_7_ },
    { id: 'projects',     fn: sectionProjects_7_ },
    { id: 'campus',       fn: sectionCampus_7_ },
    { id: 'papers',       fn: sectionPapers_7_ },
    { id: 'patents',      fn: sectionPatents_7_ },
    { id: 'copyrights',   fn: sectionCopyrights_7_ },
  ];
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  return sections;
};

window.generateTemplate7Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[35%] bg-slate-800 p-6 flex flex-col" style="overflow:hidden;">' +
      sidebarHTML_7_(formData) +
    '</div>' +
    '<div class="w-[65%] bg-white p-6" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

window.generateTemplate7 = function(formData) {
  var sections = window.generateTemplate7Sections(formData);
  return window.generateTemplate7Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate7ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-slate-800 text-white px-6 py-2 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-semibold">' + (formData.fullname || '') + '</span>' +
      '<span class="text-slate-300 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 bg-white p-6" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-2 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

window.generateTemplate7Items = function(formData) {
  var all = [];
  function add(id, headerHtml, itemHtmls) {
    if (!itemHtmls || itemHtmls.length === 0) return;
    all.push({ id: id, type: 'header', html: headerHtml });
    for (var i = 0; i < itemHtmls.length; i++) {
      all.push({ id: id, type: 'item', html: itemHtmls[i] });
    }
  }

  // 教育背景
  if (formData.education && formData.education.length) {
    var eduItems = [];
    formData.education.forEach(function(edu) {
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="flex justify-between items-baseline mb-1">' +
                         '<span class="font-semibold text-gray-800">' + (edu.school || '') + '</span>' +
                         '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>' +
                       '</div>';
      if (edu.major) itemHtml += '<div class="text-sm text-gray-600 mb-1">' + edu.major + '</div>';
      if (edu.courses) itemHtml += '<div class="text-xs text-gray-500 break-words">主修课程：' + edu.courses + '</div>';
      itemHtml += '</div>';
      eduItems.push(itemHtml);
    });
    add('education', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">教育背景</h3></div>', eduItems);
  }

  // 专业技能
  if (formData.skills) {
    var skillsArr = formData.skills.split(',').map(function(s){return s.trim();}).filter(Boolean);
    if (skillsArr.length) {
      var skillTags = '';
      skillsArr.forEach(function(skill) {
        skillTags += '<span class="inline-block bg-gray-100 text-gray-700 text-xs px-2.5 py-1 rounded-full">' + skill + '</span>';
      });
      var skillItemHtml = '<div class="mb-4 ml-1"><div class="flex flex-wrap gap-2">' + skillTags + '</div></div>';
      add('skills', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">专业技能</h3></div>', [skillItemHtml]);
    }
  }

  // 工作经历
  if (formData.experience && formData.experience.length) {
    var expItems = [];
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="flex justify-between items-baseline mb-1">' +
                         '<span class="font-semibold text-gray-800">' + (exp.company || '') + '</span>' +
                         '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>' +
                       '</div>';
      if (exp.position) itemHtml += '<div class="text-sm text-gray-700 mb-1">' + exp.position + '</div>';
      if (exp.description) itemHtml += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
      itemHtml += '</div>';
      expItems.push(itemHtml);
    });
    add('experience', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">工作经历</h3></div>', expItems);
  }

  // 项目经历
  if (formData.projects && formData.projects.length) {
    var projItems = [];
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="flex justify-between items-baseline mb-1">' +
                         '<span class="font-semibold text-gray-800">' + proj.name + '</span>' +
                         '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>' +
                       '</div>';
      if (proj.role) itemHtml += '<div class="text-sm text-gray-700 mb-1">' + proj.role + '</div>';
      if (proj.description) itemHtml += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
      itemHtml += '</div>';
      projItems.push(itemHtml);
    });
    add('projects', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">项目经历</h3></div>', projItems);
  }

  // 校园经历
  if (formData.campus && formData.campus.length) {
    var campusItems = [];
    formData.campus.forEach(function(cam) {
      if (!cam.name) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="flex justify-between items-baseline mb-1">' +
                         '<span class="font-semibold text-gray-800">' + cam.name + '</span>' +
                         '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (cam.start || '') + ' - ' + (cam.end || '') + '</span>' +
                       '</div>';
      if (cam.role) itemHtml += '<div class="text-sm text-gray-700 mb-1">' + cam.role + '</div>';
      if (cam.description) itemHtml += '<div class="text-xs text-gray-600 break-words leading-relaxed">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
      itemHtml += '</div>';
      campusItems.push(itemHtml);
    });
    add('campus', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">校园经历</h3></div>', campusItems);
  }

  // 论文
  if (formData.papers && formData.papers.length) {
    var paperItems = [];
    formData.papers.forEach(function(paper) {
      if (!paper.title) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="font-semibold text-gray-800 mb-1">' + paper.title + '</div>';
      var meta = [];
      if (paper.journal) meta.push(paper.journal);
      if (paper.date) meta.push(paper.date);
      if (paper.authorOrder) meta.push(paper.authorOrder);
      if (paper.indexType) meta.push(paper.indexType);
      if (meta.length) itemHtml += '<div class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</div>';
      if (paper.doi) {
        var doiLink = paper.doi;
        if (doiLink.indexOf('https://') !== 0) doiLink = 'https://doi.org/' + doiLink;
        itemHtml += '<a href="' + doiLink + '" target="_blank" class="text-xs text-blue-600 break-words underline">' + doiLink + '</a>';
      }
      itemHtml += '</div>';
      paperItems.push(itemHtml);
    });
    add('papers', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">学术论文</h3></div>', paperItems);
  }

  // 专利
  if (formData.patents && formData.patents.length) {
    var patentItems = [];
    formData.patents.forEach(function(pat) {
      if (!pat.name) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="font-semibold text-gray-800 mb-1">' + pat.name + '</div>';
      var meta = [];
      if (pat.number) meta.push(pat.number);
      if (pat.date) meta.push(pat.date);
      if (pat.type) meta.push(pat.type);
      if (pat.status) meta.push(pat.status);
      if (pat.inventorOrder) meta.push(pat.inventorOrder);
      if (meta.length) itemHtml += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
      itemHtml += '</div>';
      patentItems.push(itemHtml);
    });
    add('patents', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">专利成果</h3></div>', patentItems);
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.length) {
    var crItems = [];
    formData.copyrights.forEach(function(cr) {
      if (!cr.name) return;
      var itemHtml = '<div class="mb-4 ml-1">' +
                       '<div class="font-semibold text-gray-800 mb-1">' + cr.name + '</div>';
      var meta = [];
      if (cr.number) meta.push(cr.number);
      if (cr.date) meta.push(cr.date);
      if (meta.length) itemHtml += '<div class="text-xs text-gray-500">' + meta.join(' | ') + '</div>';
      itemHtml += '</div>';
      crItems.push(itemHtml);
    });
    add('copyrights', '<div class="mb-3"><h3 class="text-lg font-bold text-gray-800 border-l-4 border-amber-500 pl-3">软件著作权</h3></div>', crItems);
  }

  return all;
};

window.template7MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 右侧内容区宽度 = 800 * 65% = 520px，与页面 padding 一致（p-6）
  return '<div style="width:520px;padding:1.5rem;">' + contentHtml + '</div>';
};

window.template7MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#1e293b;color:white;padding:0.5rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:600;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:#cbd5e1;font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="background:#fff;padding:1.5rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.5rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};