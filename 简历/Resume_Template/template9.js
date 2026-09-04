// ============================================================
// template9.js — 墨林模板
// 深绿渐变侧栏 + 翠绿点缀，沉稳大气
// ============================================================

// ========== 通用板块标题生成（私有） ==========
function sectionTitle_9_(title) {
  return '<div class="flex items-center mb-3">' +
    '<div class="w-1 h-5 bg-emerald-500 rounded-full mr-2.5"></div>' +
    '<h2 class="text-sm font-bold text-gray-800 tracking-wide">' + title + '</h2>' +
    '<div class="flex-1 h-px bg-gradient-to-r from-emerald-200 to-transparent ml-3"></div>' +
    '</div>';
}

// ========== 第1页固定内容（左侧深绿侧栏） ==========
function sidebarHTML_9_(formData) {
  var html = '';
  var hasContentAfter = false;

  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-4">' +
      '<div class="w-24 h-24 rounded-full border-2 border-emerald-400/50 overflow-hidden">' +
      '<img src="' + formData.avatar + '" class="w-full h-full object-cover" alt="avatar">' +
      '</div></div>';
  }

  // 姓名
  if (formData.fullname) {
    html += '<h1 class="text-xl font-bold text-white text-center mb-1">' + formData.fullname + '</h1>';
  }

  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-emerald-300 text-xs text-center mb-5">' + formData.jobIntention + '</p>';
    hasContentAfter = true;
  }

  // 联系方式
  var hasContact = formData.phone || formData.email || formData.address || formData.website;
  if (hasContact) {
    if (hasContentAfter) {
      html += '<div class="w-12 h-px bg-emerald-400/40 mx-auto mb-5"></div>';
    }
    html += '<div class="mb-5">';
    if (formData.phone) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 flex-shrink-0"></div><span class="text-white/75 text-xs break-words">' + formData.phone + '</span></div>';
    }
    if (formData.email) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 flex-shrink-0"></div><span class="text-white/75 text-xs break-words">' + formData.email + '</span></div>';
    }
    if (formData.address) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 flex-shrink-0"></div><span class="text-white/75 text-xs break-words">' + formData.address + '</span></div>';
    }
    if (formData.website) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-2 flex-shrink-0"></div><span class="text-white/75 text-xs break-words">' + formData.website + '</span></div>';
    }
    html += '</div>';
    hasContentAfter = true;
  }

  // 基本信息（年龄、政治面貌）
  if (formData.age || formData.politicalStatus) {
    if (hasContentAfter) {
      html += '<div class="w-12 h-px bg-emerald-400/40 mx-auto mb-5"></div>';
    }
    html += '<div class="mb-5">';
    if (formData.age) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-500/60 mr-2 flex-shrink-0"></div><span class="text-white/60 text-xs">' + formData.age + '</span></div>';
    }
    if (formData.politicalStatus) {
      html += '<div class="flex items-center mb-2"><div class="w-1.5 h-1.5 rounded-full bg-emerald-500/60 mr-2 flex-shrink-0"></div><span class="text-white/60 text-xs">' + formData.politicalStatus + '</span></div>';
    }
    html += '</div>';
    hasContentAfter = true;
  }

  // 自我评价（限制行数防止截断风险）
  if (formData.selfIntro) {
    if (hasContentAfter) {
      html += '<div class="w-12 h-px bg-emerald-400/40 mx-auto mb-5"></div>';
    }
    html += '<div>' +
      '<p class="text-xs text-white/70 leading-relaxed break-words" style="display:-webkit-box;-webkit-line-clamp:6;-webkit-box-orient:vertical;overflow:hidden;">' + formData.selfIntro + '</p>' +
      '</div>';
  }

  return html;
}

// ========== 内容区域各板块渲染函数 ==========

// (1) 教育背景
function sectionEducation_9_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  var html = sectionTitle_9_('教育背景');
  formData.education.forEach(function(edu) {
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<span class="text-sm font-semibold text-gray-800">' + (edu.school || '') + '</span>';
    if (edu.start || edu.end) {
      html += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
    }
    html += '</div>';
    if (edu.major) {
      html += '<p class="text-xs text-gray-600 mb-1">' + edu.major + '</p>';
    }
    if (edu.courses) {
      html += '<p class="text-xs text-gray-500 break-words">' + edu.courses + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// (2) 专业技能
function sectionSkills_9_(formData) {
  if (!formData.skills) return '';
  var items = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (items.length === 0) return '';
  var html = sectionTitle_9_('专业技能');
  html += '<div class="flex flex-wrap mb-4">';
  items.forEach(function(skill) {
    html += '<span class="inline-block px-2.5 py-1 text-xs rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 mr-2 mb-2 break-words">' + skill + '</span>';
  });
  html += '</div>';
  return html;
}

// (3) 实习工作经历
function sectionExperience_9_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  var hasValid = formData.experience.some(function(exp) { return exp.company || exp.position; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('实习工作经历');
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<span class="text-sm font-semibold text-gray-800">' + (exp.company || '') + '</span>';
    if (exp.start || exp.end) {
      html += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
    }
    html += '</div>';
    if (exp.position) {
      html += '<p class="text-xs text-emerald-600 font-medium mb-1">' + exp.position + '</p>';
    }
    if (exp.description) {
      html += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + exp.description + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// (4) 项目经历
function sectionProjects_9_(formData) {
  if (!formData.projects || formData.projects.length === 0) return '';
  var hasValid = formData.projects.some(function(p) { return p.name; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('项目经历');
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<span class="text-sm font-semibold text-gray-800">' + proj.name + '</span>';
    if (proj.start || proj.end) {
      html += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
    }
    html += '</div>';
    if (proj.role) {
      html += '<p class="text-xs text-emerald-600 font-medium mb-1">' + proj.role + '</p>';
    }
    if (proj.description) {
      html += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + proj.description + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// (5) 校园经历
function sectionCampus_9_(formData) {
  if (!formData.campus || formData.campus.length === 0) return '';
  var hasValid = formData.campus.some(function(c) { return c.name; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('校园经历');
  formData.campus.forEach(function(c) {
    if (!c.name) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline mb-1">';
    html += '<span class="text-sm font-semibold text-gray-800">' + c.name + '</span>';
    if (c.start || c.end) {
      html += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (c.start || '') + ' - ' + (c.end || '') + '</span>';
    }
    html += '</div>';
    if (c.role) {
      html += '<p class="text-xs text-emerald-600 font-medium mb-1">' + c.role + '</p>';
    }
    if (c.description) {
      html += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + c.description + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// (6) 论文
function sectionPapers_9_(formData) {
  if (!formData.papers || formData.papers.length === 0) return '';
  var hasValid = formData.papers.some(function(p) { return p.title; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('论文');
  formData.papers.forEach(function(p) {
    if (!p.title) return;
    html += '<div class="mb-4">';
    html += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + p.title + '</p>';
    var meta = [];
    if (p.journal) meta.push(p.journal);
    if (p.date) meta.push(p.date);
    if (p.authorOrder) meta.push(p.authorOrder);
    if (p.indexType) meta.push(p.indexType);
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
    }
    if (p.doi) {
      var doiUrl = p.doi.indexOf('https://') === -1 ? 'https://doi.org/' + p.doi : p.doi;
      html += '<a href="' + doiUrl + '" class="text-xs text-emerald-600 break-words" target="_blank">' + doiUrl + '</a>';
    }
    html += '</div>';
  });
  return html;
}

// (7) 专利
function sectionPatents_9_(formData) {
  if (!formData.patents || formData.patents.length === 0) return '';
  var hasValid = formData.patents.some(function(p) { return p.name; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('专利');
  formData.patents.forEach(function(p) {
    if (!p.name) return;
    html += '<div class="mb-4">';
    html += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + p.name + '</p>';
    var meta = [];
    if (p.number) meta.push(p.number);
    if (p.date) meta.push(p.date);
    if (p.type) meta.push(p.type);
    if (p.status) meta.push(p.status);
    if (p.inventorOrder) meta.push(p.inventorOrder);
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// (8) 著作权
function sectionCopyrights_9_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0) return '';
  var hasValid = formData.copyrights.some(function(c) { return c.name; });
  if (!hasValid) return '';
  var html = sectionTitle_9_('著作权');
  formData.copyrights.forEach(function(c) {
    if (!c.name) return;
    html += '<div class="mb-4">';
    html += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + c.name + '</p>';
    var meta = [];
    if (c.number) meta.push(c.number);
    if (c.date) meta.push(c.date);
    if (meta.length > 0) {
      html += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// ========== 公开 API ==========

// (1) 第1页固定内容 HTML
window.generateTemplate9Sidebar = function(formData) {
  return sidebarHTML_9_(formData);
};

// (2) 非空内容板块列表
window.generateTemplate9Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education', fn: sectionEducation_9_ },
    { id: 'skills', fn: sectionSkills_9_ },
    { id: 'experience', fn: sectionExperience_9_ },
    { id: 'projects', fn: sectionProjects_9_ },
    { id: 'campus', fn: sectionCampus_9_ },
    { id: 'papers', fn: sectionPapers_9_ },
    { id: 'patents', fn: sectionPatents_9_ },
    { id: 'copyrights', fn: sectionCopyrights_9_ }
  ];
  renderers.forEach(function(r) {
    var h = r.fn(formData);
    if (h) {
      sections.push({ id: r.id, html: h });
    }
  });
  return sections;
};

// (3) 第1页完整布局（左右结构：30%侧栏 + 70%内容区）
window.generateTemplate9Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[30%] p-5 flex flex-col bg-gradient-to-b from-[#1B4332] to-[#081C15]" style="overflow:hidden;">' +
    sidebarHTML_9_(formData) +
    '</div>' +
    '<div class="w-[70%] p-5 bg-white" style="overflow:hidden;">' +
    sectionsHtml +
    '</div>' +
    '</div>';
};

// (4) 完整第1页（向后兼容，用于模板卡片预览缩略图）
window.generateTemplate9 = function(formData) {
  var sections = window.generateTemplate9Sections(formData);
  return window.generateTemplate9Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

// (5) 续页布局（第2页及以后）
window.generateTemplate9ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-[#1B4332] text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
    '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
    '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5 bg-white" style="overflow:hidden;">' +
    sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
    '</div>';
};

// (6) 分页用逐项列表
window.generateTemplate9Items = function(formData) {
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
    formData.education.forEach(function(edu) {
      var h = '<div class="mb-4">';
      h += '<div class="flex justify-between items-baseline mb-1">';
      h += '<span class="text-sm font-semibold text-gray-800">' + (edu.school || '') + '</span>';
      if (edu.start || edu.end) {
        h += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (edu.start || '') + ' - ' + (edu.end || '') + '</span>';
      }
      h += '</div>';
      if (edu.major) {
        h += '<p class="text-xs text-gray-600 mb-1">' + edu.major + '</p>';
      }
      if (edu.courses) {
        h += '<p class="text-xs text-gray-500 break-words">' + edu.courses + '</p>';
      }
      h += '</div>';
      eduItems.push(h);
    });
    add('education', sectionTitle_9_('教育背景'), eduItems);
  }

  // 专业技能（整个标签云为1个item）
  if (formData.skills) {
    var skillArr = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skillArr.length > 0) {
      var tagCloud = '<div class="flex flex-wrap mb-4">';
      skillArr.forEach(function(skill) {
        tagCloud += '<span class="inline-block px-2.5 py-1 text-xs rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 mr-2 mb-2 break-words">' + skill + '</span>';
      });
      tagCloud += '</div>';
      add('skills', sectionTitle_9_('专业技能'), [tagCloud]);
    }
  }

  // 实习工作经历
  if (formData.experience && formData.experience.length > 0) {
    var expItems = [];
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      var h = '<div class="mb-4">';
      h += '<div class="flex justify-between items-baseline mb-1">';
      h += '<span class="text-sm font-semibold text-gray-800">' + (exp.company || '') + '</span>';
      if (exp.start || exp.end) {
        h += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (exp.start || '') + ' - ' + (exp.end || '') + '</span>';
      }
      h += '</div>';
      if (exp.position) {
        h += '<p class="text-xs text-emerald-600 font-medium mb-1">' + exp.position + '</p>';
      }
      if (exp.description) {
        h += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + exp.description + '</p>';
      }
      h += '</div>';
      expItems.push(h);
    });
    if (expItems.length > 0) {
      add('experience', sectionTitle_9_('实习工作经历'), expItems);
    }
  }

  // 项目经历
  if (formData.projects && formData.projects.length > 0) {
    var projItems = [];
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var h = '<div class="mb-4">';
      h += '<div class="flex justify-between items-baseline mb-1">';
      h += '<span class="text-sm font-semibold text-gray-800">' + proj.name + '</span>';
      if (proj.start || proj.end) {
        h += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (proj.start || '') + ' - ' + (proj.end || '') + '</span>';
      }
      h += '</div>';
      if (proj.role) {
        h += '<p class="text-xs text-emerald-600 font-medium mb-1">' + proj.role + '</p>';
      }
      if (proj.description) {
        h += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + proj.description + '</p>';
      }
      h += '</div>';
      projItems.push(h);
    });
    if (projItems.length > 0) {
      add('projects', sectionTitle_9_('项目经历'), projItems);
    }
  }

  // 校园经历
  if (formData.campus && formData.campus.length > 0) {
    var campusItems = [];
    formData.campus.forEach(function(c) {
      if (!c.name) return;
      var h = '<div class="mb-4">';
      h += '<div class="flex justify-between items-baseline mb-1">';
      h += '<span class="text-sm font-semibold text-gray-800">' + c.name + '</span>';
      if (c.start || c.end) {
        h += '<span class="text-xs text-gray-500 flex-shrink-0 ml-2">' + (c.start || '') + ' - ' + (c.end || '') + '</span>';
      }
      h += '</div>';
      if (c.role) {
        h += '<p class="text-xs text-emerald-600 font-medium mb-1">' + c.role + '</p>';
      }
      if (c.description) {
        h += '<p class="text-xs text-gray-600 leading-relaxed break-words">' + c.description + '</p>';
      }
      h += '</div>';
      campusItems.push(h);
    });
    if (campusItems.length > 0) {
      add('campus', sectionTitle_9_('校园经历'), campusItems);
    }
  }

  // 论文
  if (formData.papers && formData.papers.length > 0) {
    var paperItems = [];
    formData.papers.forEach(function(p) {
      if (!p.title) return;
      var h = '<div class="mb-4">';
      h += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + p.title + '</p>';
      var meta = [];
      if (p.journal) meta.push(p.journal);
      if (p.date) meta.push(p.date);
      if (p.authorOrder) meta.push(p.authorOrder);
      if (p.indexType) meta.push(p.indexType);
      if (meta.length > 0) {
        h += '<p class="text-xs text-gray-500 mb-1">' + meta.join(' | ') + '</p>';
      }
      if (p.doi) {
        var doiUrl = p.doi.indexOf('https://') === -1 ? 'https://doi.org/' + p.doi : p.doi;
        h += '<a href="' + doiUrl + '" class="text-xs text-emerald-600 break-words" target="_blank">' + doiUrl + '</a>';
      }
      h += '</div>';
      paperItems.push(h);
    });
    if (paperItems.length > 0) {
      add('papers', sectionTitle_9_('论文'), paperItems);
    }
  }

  // 专利
  if (formData.patents && formData.patents.length > 0) {
    var patentItems = [];
    formData.patents.forEach(function(p) {
      if (!p.name) return;
      var h = '<div class="mb-4">';
      h += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + p.name + '</p>';
      var meta = [];
      if (p.number) meta.push(p.number);
      if (p.date) meta.push(p.date);
      if (p.type) meta.push(p.type);
      if (p.status) meta.push(p.status);
      if (p.inventorOrder) meta.push(p.inventorOrder);
      if (meta.length > 0) {
        h += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
      }
      h += '</div>';
      patentItems.push(h);
    });
    if (patentItems.length > 0) {
      add('patents', sectionTitle_9_('专利'), patentItems);
    }
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.length > 0) {
    var copyItems = [];
    formData.copyrights.forEach(function(c) {
      if (!c.name) return;
      var h = '<div class="mb-4">';
      h += '<p class="text-sm font-semibold text-gray-800 mb-1 break-words">' + c.name + '</p>';
      var meta = [];
      if (c.number) meta.push(c.number);
      if (c.date) meta.push(c.date);
      if (meta.length > 0) {
        h += '<p class="text-xs text-gray-500">' + meta.join(' | ') + '</p>';
      }
      h += '</div>';
      copyItems.push(h);
    });
    if (copyItems.length > 0) {
      add('copyrights', sectionTitle_9_('著作权'), copyItems);
    }
  }

  return all;
};

// (7) 第1页测量函数（只测量可分页内容区域）
// 内容区 w-[70%] = 800 × 0.7 = 560px，减去 p-5 两侧 40px，有效宽度 520px
window.template9MeasurerPage1 = function(sidebarHtml, contentHtml) {
  return '<div style="width:520px;padding:1.25rem;">' + contentHtml + '</div>';
};

// (8) 续页测量函数
window.template9MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#1B4332;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
    '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
    '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
    '</div>';
};
