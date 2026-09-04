// template14.js - 青绿全宽沉浸式简历模板
// 布局：全宽内容区 + 右上角浮动个人信息卡片（固定内容）
// 主色：teal (#0d9488)，未被其他模板占用

// ========== 第1页固定内容（浮动卡片） ==========
function sidebarHTML14_(formData) {
  var html = '';
  // 头像
  if (formData.avatar) {
    html += '<div class="flex justify-center mb-2"><img src="' + formData.avatar + '" alt="头像" class="w-16 h-16 rounded-full object-cover border-2 border-teal-300"></div>';
  }
  // 姓名
  if (formData.fullname) {
    html += '<h2 class="text-center text-lg font-bold text-gray-800">' + formData.fullname + '</h2>';
  }
  // 求职意向
  if (formData.jobIntention) {
    html += '<p class="text-center text-teal-600 text-xs mt-1 font-medium">' + formData.jobIntention + '</p>';
  }
  // 分隔线
  html += '<hr class="my-2 border-teal-200">';
  // 联系方式
  var info = [];
  if (formData.age) info.push('<span>年龄：' + formData.age + '</span>');
  if (formData.phone) info.push('<span>' + formData.phone + '</span>');
  if (formData.email) info.push('<span class="break-words">' + formData.email + '</span>');
  if (formData.website) info.push('<span class="break-words">' + formData.website + '</span>');
  if (formData.address) info.push('<span>现居：' + formData.address + '</span>');
  if (formData.politicalStatus) info.push('<span>' + formData.politicalStatus + '</span>');
  if (info.length) {
    html += '<div class="text-xs text-gray-600 space-y-1">';
    for (var i = 0; i < info.length; i++) {
      html += '<p>' + info[i] + '</p>';
    }
    html += '</div>';
  }
  return html;
}

// ========== 内容区板块渲染函数 ==========

// 教育背景
function sectionEducation14_(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">教育背景</h3>';
  formData.education.forEach(function(edu) {
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800 text-sm">' + edu.school + '</span>';
    if (edu.start || edu.end) {
      var dateStr = '';
      if (edu.start) dateStr += edu.start;
      if (edu.start && edu.end) dateStr += ' - ';
      if (edu.end) dateStr += edu.end;
      html += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
    }
    html += '</div>';
    if (edu.major) {
      html += '<p class="text-teal-600 text-xs mt-0.5">' + edu.major + '</p>';
    }
    if (edu.courses) {
      html += '<p class="text-gray-600 text-xs mt-1 break-words"><span class="font-medium">主修课程：</span>' + edu.courses + '</p>';
    }
    html += '</div>';
  });
  return html;
}

// 专业技能
function sectionSkills14_(formData) {
  if (!formData.skills) return '';
  var tags = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (tags.length === 0) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">专业技能</h3>';
  html += '<div class="flex flex-wrap gap-2 mb-4">';
  for (var i = 0; i < tags.length; i++) {
    html += '<span class="bg-teal-100 text-teal-700 text-xs px-2.5 py-1 rounded-full">' + tags[i] + '</span>';
  }
  html += '</div>';
  return html;
}

// 实习工作经历
function sectionExperience14_(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">工作经历</h3>';
  formData.experience.forEach(function(exp) {
    if (!exp.company && !exp.position) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800 text-sm">' + (exp.company || '') + '</span>';
    if (exp.start || exp.end) {
      var dateStr = '';
      if (exp.start) dateStr += exp.start;
      if (exp.start && exp.end) dateStr += ' - ';
      if (exp.end) dateStr += exp.end;
      html += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
    }
    html += '</div>';
    if (exp.position) {
      html += '<p class="text-teal-600 text-xs mt-0.5">' + exp.position + '</p>';
    }
    if (exp.description) {
      var lines = exp.description.split('\n');
      html += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].trim()) html += '<li>' + lines[i].trim() + '</li>';
      }
      html += '</ul>';
    }
    html += '</div>';
  });
  return html;
}

// 项目经历
function sectionProjects14_(formData) {
  if (!formData.projects || formData.projects.length === 0 || !formData.projects.some(function(p) { return p.name; })) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">项目经历</h3>';
  formData.projects.forEach(function(proj) {
    if (!proj.name) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800 text-sm">' + proj.name + '</span>';
    if (proj.start || proj.end) {
      var dateStr = '';
      if (proj.start) dateStr += proj.start;
      if (proj.start && proj.end) dateStr += ' - ';
      if (proj.end) dateStr += proj.end;
      html += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
    }
    html += '</div>';
    if (proj.role) {
      html += '<p class="text-teal-600 text-xs mt-0.5">' + proj.role + '</p>';
    }
    if (proj.description) {
      var lines = proj.description.split('\n');
      html += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].trim()) html += '<li>' + lines[i].trim() + '</li>';
      }
      html += '</ul>';
    }
    html += '</div>';
  });
  return html;
}

// 校园经历
function sectionCampus14_(formData) {
  if (!formData.campus || formData.campus.length === 0 || !formData.campus.some(function(c) { return c.name; })) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">校园经历</h3>';
  formData.campus.forEach(function(cam) {
    if (!cam.name) return;
    html += '<div class="mb-4">';
    html += '<div class="flex justify-between items-baseline">';
    html += '<span class="font-semibold text-gray-800 text-sm">' + cam.name + '</span>';
    if (cam.start || cam.end) {
      var dateStr = '';
      if (cam.start) dateStr += cam.start;
      if (cam.start && cam.end) dateStr += ' - ';
      if (cam.end) dateStr += cam.end;
      html += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
    }
    html += '</div>';
    if (cam.role) {
      html += '<p class="text-teal-600 text-xs mt-0.5">' + cam.role + '</p>';
    }
    if (cam.description) {
      var lines = cam.description.split('\n');
      html += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].trim()) html += '<li>' + lines[i].trim() + '</li>';
      }
      html += '</ul>';
    }
    html += '</div>';
  });
  return html;
}

// 论文
function sectionPapers14_(formData) {
  if (!formData.papers || formData.papers.length === 0 || !formData.papers.some(function(p) { return p.title; })) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">论文</h3>';
  formData.papers.forEach(function(paper) {
    if (!paper.title) return;
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 text-sm">' + paper.title + '</p>';
    var meta = [];
    if (paper.journal) meta.push(paper.journal);
    if (paper.date) meta.push(paper.date);
    if (paper.authorOrder) meta.push(paper.authorOrder);
    if (paper.indexType) meta.push(paper.indexType);
    if (meta.length) html += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
    if (paper.doi) {
      var doiUrl = (paper.doi.indexOf('https://') !== -1) ? paper.doi : 'https://doi.org/' + paper.doi;
      html += '<a href="' + doiUrl + '" class="text-teal-600 text-xs mt-0.5 block break-words" target="_blank">DOI:' + paper.doi + '</a>';
    }
    html += '</div>';
  });
  return html;
}

// 专利
function sectionPatents14_(formData) {
  if (!formData.patents || formData.patents.length === 0 || !formData.patents.some(function(p) { return p.name; })) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">专利</h3>';
  formData.patents.forEach(function(pat) {
    if (!pat.name) return;
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 text-sm">' + pat.name + '</p>';
    var meta = [];
    if (pat.number) meta.push('专利号：' + pat.number);
    if (pat.date) meta.push(pat.date);
    if (pat.type) meta.push(pat.type);
    if (pat.status) meta.push(pat.status);
    if (pat.inventorOrder) meta.push(pat.inventorOrder);
    if (meta.length) html += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
    html += '</div>';
  });
  return html;
}

// 著作权
function sectionCopyrights14_(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0 || !formData.copyrights.some(function(c) { return c.name; })) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">著作权</h3>';
  formData.copyrights.forEach(function(cr) {
    if (!cr.name) return;
    html += '<div class="mb-4">';
    html += '<p class="font-semibold text-gray-800 text-sm">' + cr.name + '</p>';
    var meta = [];
    if (cr.number) meta.push('登记号：' + cr.number);
    if (cr.date) meta.push(cr.date);
    if (meta.length) html += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
    html += '</div>';
  });
  return html;
}

// 荣誉证书（可选）
function sectionHonors14_(formData) {
  if (!formData.honors) return '';
  var items = formData.honors.split('\n').filter(Boolean);
  if (items.length === 0) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">奖项荣誉</h3>';
  for (var i = 0; i < items.length; i++) {
    html += '<div class="mb-2 text-gray-700 text-sm">' + items[i] + '</div>';
  }
  return html;
}

// 技能证书（可选）
function sectionCertificates14_(formData) {
  if (!formData.certificates) return '';
  var items = formData.certificates.split('\n').filter(Boolean);
  if (items.length === 0) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">技能证书</h3>';
  for (var i = 0; i < items.length; i++) {
    html += '<div class="mb-2 text-gray-700 text-sm">' + items[i] + '</div>';
  }
  return html;
}

// 自我评价（可选）
function sectionSelfIntro14_(formData) {
  if (!formData.selfIntro) return '';
  var html = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">自我评价</h3>';
  html += '<div class="mb-4 text-gray-700 text-sm leading-relaxed break-words">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</div>';
  return html;
}

// ========== 公开 API ==========

window.generateTemplate14Sidebar = function(formData) {
  return sidebarHTML14_(formData);
};

window.generateTemplate14Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education',    fn: sectionEducation14_ },
    { id: 'skills',       fn: sectionSkills14_ },
    { id: 'experience',   fn: sectionExperience14_ },
    { id: 'projects',     fn: sectionProjects14_ },
    { id: 'campus',       fn: sectionCampus14_ },
    { id: 'papers',       fn: sectionPapers14_ },
    { id: 'patents',      fn: sectionPatents14_ },
    { id: 'copyrights',   fn: sectionCopyrights14_ },
    { id: 'honors',       fn: sectionHonors14_ },
    { id: 'certificates', fn: sectionCertificates14_ },
    { id: 'selfIntro',    fn: sectionSelfIntro14_ }
  ];
  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) { sections.push({ id: r.id, html: html }); }
  });
  return sections;
};

// 第1页完整布局：全宽沉浸式 + 右上角浮动固定信息卡片
window.generateTemplate14Page = function(formData, sectionsHtml) {
  return '<div class="h-full relative bg-white" style="overflow:hidden;">' +
    // 全宽内容区
    '<div class="p-5 h-full" style="overflow:hidden;">' + sectionsHtml + '</div>' +
    // 固定信息卡片（右上角）
    '<div class="absolute top-4 right-4 w-48 bg-teal-50 rounded-xl shadow-lg p-4 text-sm text-gray-700" style="overflow:hidden;">' +
      sidebarHTML14_(formData) +
    '</div>' +
  '</div>';
};

window.generateTemplate14 = function(formData) {
  var sections = window.generateTemplate14Sections(formData);
  return window.generateTemplate14Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

// 续页
window.generateTemplate14ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-teal-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/50 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' + sectionsHtml + '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

// 分页用 items 列表
window.generateTemplate14Items = function(formData) {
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
    var eduHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">教育背景</h3>';
    var eduItems = [];
    formData.education.forEach(function(edu) {
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800 text-sm">' + edu.school + '</span>';
      if (edu.start || edu.end) {
        var dateStr = '';
        if (edu.start) dateStr += edu.start;
        if (edu.start && edu.end) dateStr += ' - ';
        if (edu.end) dateStr += edu.end;
        itemHtml += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
      }
      itemHtml += '</div>';
      if (edu.major) itemHtml += '<p class="text-teal-600 text-xs mt-0.5">' + edu.major + '</p>';
      if (edu.courses) itemHtml += '<p class="text-gray-600 text-xs mt-1 break-words"><span class="font-medium">主修课程：</span>' + edu.courses + '</p>';
      itemHtml += '</div>';
      eduItems.push(itemHtml);
    });
    add('education', eduHeader, eduItems);
  }

  // 专业技能
  if (formData.skills) {
    var tags = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (tags.length > 0) {
      var skillsHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">专业技能</h3>';
      var tagCloudHtml = '<div class="flex flex-wrap gap-2 mb-4">';
      for (var i = 0; i < tags.length; i++) {
        tagCloudHtml += '<span class="bg-teal-100 text-teal-700 text-xs px-2.5 py-1 rounded-full">' + tags[i] + '</span>';
      }
      tagCloudHtml += '</div>';
      add('skills', skillsHeader, [tagCloudHtml]);
    }
  }

  // 工作经历
  if (formData.experience && formData.experience.length > 0) {
    var expHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">工作经历</h3>';
    var expItems = [];
    formData.experience.forEach(function(exp) {
      if (!exp.company && !exp.position) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800 text-sm">' + (exp.company || '') + '</span>';
      if (exp.start || exp.end) {
        var dateStr = '';
        if (exp.start) dateStr += exp.start;
        if (exp.start && exp.end) dateStr += ' - ';
        if (exp.end) dateStr += exp.end;
        itemHtml += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
      }
      itemHtml += '</div>';
      if (exp.position) itemHtml += '<p class="text-teal-600 text-xs mt-0.5">' + exp.position + '</p>';
      if (exp.description) {
        var lines = exp.description.split('\n');
        itemHtml += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
        for (var i = 0; i < lines.length; i++) {
          if (lines[i].trim()) itemHtml += '<li>' + lines[i].trim() + '</li>';
        }
        itemHtml += '</ul>';
      }
      itemHtml += '</div>';
      expItems.push(itemHtml);
    });
    add('experience', expHeader, expItems);
  }

  // 项目经历
  if (formData.projects && formData.projects.some(function(p) { return p.name; })) {
    var projHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">项目经历</h3>';
    var projItems = [];
    formData.projects.forEach(function(proj) {
      if (!proj.name) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800 text-sm">' + proj.name + '</span>';
      if (proj.start || proj.end) {
        var dateStr = '';
        if (proj.start) dateStr += proj.start;
        if (proj.start && proj.end) dateStr += ' - ';
        if (proj.end) dateStr += proj.end;
        itemHtml += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
      }
      itemHtml += '</div>';
      if (proj.role) itemHtml += '<p class="text-teal-600 text-xs mt-0.5">' + proj.role + '</p>';
      if (proj.description) {
        var lines = proj.description.split('\n');
        itemHtml += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
        for (var i = 0; i < lines.length; i++) {
          if (lines[i].trim()) itemHtml += '<li>' + lines[i].trim() + '</li>';
        }
        itemHtml += '</ul>';
      }
      itemHtml += '</div>';
      projItems.push(itemHtml);
    });
    add('projects', projHeader, projItems);
  }

  // 校园经历
  if (formData.campus && formData.campus.some(function(c) { return c.name; })) {
    var camHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">校园经历</h3>';
    var camItems = [];
    formData.campus.forEach(function(cam) {
      if (!cam.name) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<div class="flex justify-between items-baseline">';
      itemHtml += '<span class="font-semibold text-gray-800 text-sm">' + cam.name + '</span>';
      if (cam.start || cam.end) {
        var dateStr = '';
        if (cam.start) dateStr += cam.start;
        if (cam.start && cam.end) dateStr += ' - ';
        if (cam.end) dateStr += cam.end;
        itemHtml += '<span class="text-gray-500 text-xs whitespace-nowrap ml-2">' + dateStr + '</span>';
      }
      itemHtml += '</div>';
      if (cam.role) itemHtml += '<p class="text-teal-600 text-xs mt-0.5">' + cam.role + '</p>';
      if (cam.description) {
        var lines = cam.description.split('\n');
        itemHtml += '<ul class="list-disc list-inside text-gray-600 text-xs mt-1 space-y-0.5">';
        for (var i = 0; i < lines.length; i++) {
          if (lines[i].trim()) itemHtml += '<li>' + lines[i].trim() + '</li>';
        }
        itemHtml += '</ul>';
      }
      itemHtml += '</div>';
      camItems.push(itemHtml);
    });
    add('campus', camHeader, camItems);
  }

  // 论文
  if (formData.papers && formData.papers.some(function(p) { return p.title; })) {
    var papersHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">论文</h3>';
    var papersItems = [];
    formData.papers.forEach(function(paper) {
      if (!paper.title) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<p class="font-semibold text-gray-800 text-sm">' + paper.title + '</p>';
      var meta = [];
      if (paper.journal) meta.push(paper.journal);
      if (paper.date) meta.push(paper.date);
      if (paper.authorOrder) meta.push(paper.authorOrder);
      if (paper.indexType) meta.push(paper.indexType);
      if (meta.length) itemHtml += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
      if (paper.doi) {
        var doiUrl = (paper.doi.indexOf('https://') !== -1) ? paper.doi : 'https://doi.org/' + paper.doi;
        itemHtml += '<a href="' + doiUrl + '" class="text-teal-600 text-xs mt-0.5 block break-words" target="_blank">DOI:' + paper.doi + '</a>';
      }
      itemHtml += '</div>';
      papersItems.push(itemHtml);
    });
    add('papers', papersHeader, papersItems);
  }

  // 专利
  if (formData.patents && formData.patents.some(function(p) { return p.name; })) {
    var patentsHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">专利</h3>';
    var patentsItems = [];
    formData.patents.forEach(function(pat) {
      if (!pat.name) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<p class="font-semibold text-gray-800 text-sm">' + pat.name + '</p>';
      var meta = [];
      if (pat.number) meta.push('专利号：' + pat.number);
      if (pat.date) meta.push(pat.date);
      if (pat.type) meta.push(pat.type);
      if (pat.status) meta.push(pat.status);
      if (pat.inventorOrder) meta.push(pat.inventorOrder);
      if (meta.length) itemHtml += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
      itemHtml += '</div>';
      patentsItems.push(itemHtml);
    });
    add('patents', patentsHeader, patentsItems);
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.some(function(c) { return c.name; })) {
    var copyrightsHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">著作权</h3>';
    var copyrightsItems = [];
    formData.copyrights.forEach(function(cr) {
      if (!cr.name) return;
      var itemHtml = '<div class="mb-4">';
      itemHtml += '<p class="font-semibold text-gray-800 text-sm">' + cr.name + '</p>';
      var meta = [];
      if (cr.number) meta.push('登记号：' + cr.number);
      if (cr.date) meta.push(cr.date);
      if (meta.length) itemHtml += '<p class="text-gray-500 text-xs mt-0.5">' + meta.join(' | ') + '</p>';
      itemHtml += '</div>';
      copyrightsItems.push(itemHtml);
    });
    add('copyrights', copyrightsHeader, copyrightsItems);
  }

  // 荣誉证书
  if (formData.honors) {
    var honorsItems = formData.honors.split('\n').filter(Boolean);
    if (honorsItems.length > 0) {
      var honorsHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">奖项荣誉</h3>';
      var honorsHtmlItems = [];
      for (var i = 0; i < honorsItems.length; i++) {
        honorsHtmlItems.push('<div class="mb-2 text-gray-700 text-sm">' + honorsItems[i] + '</div>');
      }
      add('honors', honorsHeader, honorsHtmlItems);
    }
  }

  // 技能证书
  if (formData.certificates) {
    var certsItems = formData.certificates.split('\n').filter(Boolean);
    if (certsItems.length > 0) {
      var certsHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">技能证书</h3>';
      var certsHtmlItems = [];
      for (var i = 0; i < certsItems.length; i++) {
        certsHtmlItems.push('<div class="mb-2 text-gray-700 text-sm">' + certsItems[i] + '</div>');
      }
      add('certificates', certsHeader, certsHtmlItems);
    }
  }

  // 自我评价
  if (formData.selfIntro) {
    var selfHeader = '<h3 class="text-teal-700 font-bold text-sm mb-2 border-l-4 border-teal-500 pl-2">自我评价</h3>';
    var selfItem = '<div class="mb-4 text-gray-700 text-sm leading-relaxed break-words">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</div>';
    add('selfIntro', selfHeader, [selfItem]);
  }

  return all;
};

// 测量器
window.template14MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 宽度 = 800px - 左右内边距(20px*2) = 760px
  return '<div style="width:760px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template14MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:#0d9488;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};