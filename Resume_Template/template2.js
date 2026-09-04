// ========== 侧边栏 HTML（仅第1页） ==========
function sidebarHTML2(formData) {
  return `
    <div class="text-center mb-5 border-b border-white/15 pb-4">
      ${formData.avatar ? `
      <div class="w-28 h-28 mx-auto rounded-full overflow-hidden mb-3 border-2 border-white/40 flex-shrink-0">
        <img src="${formData.avatar}" alt="头像" class="w-full h-full object-cover">
      </div>
      ` : `
      <div class="w-28 h-28 mx-auto rounded-full bg-white/15 flex items-center justify-center mb-3 flex-shrink-0">
        <span class="text-white/30 text-4xl">+</span>
      </div>
      `}
      <h2 class="text-xl font-bold mb-0.5 text-white">${formData.fullname}</h2>
      ${formData.age ? `<p class="text-xs text-cyan-200">${formData.age}岁</p>` : ''}
      <p class="text-sm text-white/90 mt-1">${formData.jobIntention}</p>
    </div>

    <div class="mb-4">
      <h3 class="text-xs font-semibold tracking-wider text-cyan-200 mb-2 uppercase">联系方式</h3>
      <div class="space-y-1.5 text-sm">
        ${formData.phone ? `<div class="flex items-start gap-2"><span class="text-cyan-300 flex-shrink-0 mt-0.5">📞</span><div class="flex-1 text-white/85">${formData.phone}</div></div>` : ''}
        ${formData.email ? `<div class="flex items-start gap-2"><span class="text-cyan-300 flex-shrink-0 mt-0.5">✉</span><div class="flex-1 text-white/85 break-all">${formData.email}</div></div>` : ''}
        ${formData.website ? `<div class="flex items-start gap-2"><span class="text-cyan-300 flex-shrink-0 mt-0.5">🌐</span><div class="flex-1 text-white/85 break-all">${formData.website}</div></div>` : ''}
        ${formData.address ? `<div class="flex items-start gap-2"><span class="text-cyan-300 flex-shrink-0 mt-0.5">📍</span><div class="flex-1 text-white/85">${formData.address}</div></div>` : ''}
      </div>
    </div>

    ${formData.politicalStatus ? `
    <div class="mb-4">
      <span class="bg-white/15 text-white/90 px-2.5 py-0.5 rounded text-xs">${formData.politicalStatus}</span>
    </div>
    ` : ''}

    ${formData.selfIntro ? `
    <div class="mb-4">
      <h3 class="text-xs font-semibold tracking-wider text-cyan-200 mb-1.5 uppercase">自我评价</h3>
      <p class="text-xs text-white/85 leading-relaxed">${formData.selfIntro}</p>
    </div>
    ` : ''}

    ${formData.skills ? `
    <div class="mb-4">
      <h3 class="text-xs font-semibold tracking-wider text-cyan-200 mb-1.5 uppercase">专业技能</h3>
      <div class="flex flex-wrap gap-1">
        ${formData.skills.split(',').map(function(s) { var t = s.trim(); return t ? '<span class="bg-white/15 text-white/85 px-2 py-0.5 rounded text-xs">' + t + '</span>' : ''; }).join('')}
      </div>
    </div>
    ` : ''}
  `;
}

// ========== 内容区域各板块渲染函数 ==========

function sectionEducation2(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>教育背景</h2>' +
    '<div class="space-y-3">' +
    formData.education.map(function(edu) {
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-semibold text-sm flex-1">' + edu.school + '</div>' +
          '<div class="text-gray-400 text-xs flex-shrink-0">' + edu.start + ' - ' + edu.end + '</div>' +
        '</div>' +
        '<div class="text-cyan-600 text-sm">' + edu.major + '</div>' +
        (edu.courses ? '<div class="text-xs text-gray-500 mt-0.5">主修课程：' + edu.courses + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionExperience2(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>工作经历</h2>' +
    '<div class="space-y-3">' +
    formData.experience.map(function(exp) {
      if (!exp.company && !exp.position) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-semibold text-sm flex-1">' + (exp.company || '') + '</div>' +
          '<div class="text-gray-400 text-xs flex-shrink-0">' + (exp.start || '') + ' - ' + (exp.end || '') + '</div>' +
        '</div>' +
        (exp.position ? '<div class="text-cyan-600 text-sm">' + exp.position + '</div>' : '') +
        (exp.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + exp.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionProjects2(formData) {
  if (!formData.projects || formData.projects.length === 0 || !formData.projects.some(function(p) { return p.name; })) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>项目经历</h2>' +
    '<div class="space-y-3">' +
    formData.projects.map(function(proj) {
      if (!proj.name) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-semibold text-sm flex-1">' + proj.name + '</div>' +
          '<div class="text-gray-400 text-xs flex-shrink-0">' +
            (proj.start && proj.end ? proj.start + ' 至 ' + proj.end : (proj.start || proj.end || '')) +
          '</div>' +
        '</div>' +
        (proj.role ? '<div class="text-cyan-600 text-sm">' + proj.role + '</div>' : '') +
        (proj.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + proj.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionCampus2(formData) {
  if (!formData.campus || formData.campus.length === 0 || !formData.campus.some(function(c) { return c.name; })) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>校园经历</h2>' +
    '<div class="space-y-3">' +
    formData.campus.map(function(campus) {
      if (!campus.name) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-semibold text-sm flex-1">' + campus.name + '</div>' +
          '<div class="text-gray-400 text-xs flex-shrink-0">' +
            (campus.start && campus.end ? campus.start + ' 至 ' + campus.end : (campus.start || campus.end || '')) +
          '</div>' +
        '</div>' +
        (campus.role ? '<div class="text-cyan-600 text-sm">' + campus.role + '</div>' : '') +
        (campus.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + campus.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionPapers2(formData) {
  if (!formData.papers || formData.papers.length === 0 || !formData.papers.some(function(p) { return p.title; })) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>论文</h2>' +
    '<div class="space-y-2.5">' +
    formData.papers.map(function(paper) {
      if (!paper.title) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="font-semibold text-sm">' + paper.title + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
          [paper.journal, paper.date, paper.authorOrder, paper.indexType].filter(Boolean).join(' | ') +
        '</div>' +
        (paper.doi ? '<div class="text-xs text-cyan-600 mt-0.5 break-all"><a>' + paper.doi + '</a></div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionPatents2(formData) {
  if (!formData.patents || formData.patents.length === 0 || !formData.patents.some(function(p) { return p.name; })) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>专利</h2>' +
    '<div class="space-y-2.5">' +
    formData.patents.map(function(patent) {
      if (!patent.name) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="font-semibold text-sm">' + patent.name + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
          [patent.number, patent.date, patent.type, patent.status, patent.inventorOrder].filter(Boolean).join(' | ') +
        '</div>' +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionCopyrights2(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0 || !formData.copyrights.some(function(c) { return c.name; })) return '';
  return '<div class="mb-5">' +
    '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3">' +
      '<span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>著作权</h2>' +
    '<div class="space-y-2.5">' +
    formData.copyrights.map(function(cr) {
      if (!cr.name) return '';
      return '<div class="border-l-2 border-cyan-100 pl-3">' +
        '<div class="font-semibold text-sm">' + cr.name + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
          [cr.number, cr.date].filter(Boolean).join(' | ') +
        '</div>' +
      '</div>';
    }).join('') +
    '</div></div>';
}

// ========== 公开 API ==========

window.generateTemplate2Sidebar = function(formData) {
  return sidebarHTML2(formData);
};

window.generateTemplate2Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education', fn: sectionEducation2 },
    { id: 'experience', fn: sectionExperience2 },
    { id: 'projects', fn: sectionProjects2 },
    { id: 'campus', fn: sectionCampus2 },
    { id: 'papers', fn: sectionPapers2 },
    { id: 'patents', fn: sectionPatents2 },
    { id: 'copyrights', fn: sectionCopyrights2 },
  ];

  renderers.forEach(function(r) {
    var html = r.fn(formData);
    if (html) {
      sections.push({ id: r.id, html: html });
    }
  });

  return sections;
};

// 第1页：侧边栏 + 内容板块
window.generateTemplate2Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-[35%] bg-gradient-to-b from-cyan-600 to-cyan-700 text-white p-5 flex flex-col" style="overflow:hidden;">' +
      sidebarHTML2(formData) +
    '</div>' +
    '<div class="w-[65%] p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

// 完整第1页（向后兼容）
window.generateTemplate2 = function(formData) {
  var sections = window.generateTemplate2Sections(formData);
  return window.generateTemplate2Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

// 续页（第2页及以后）
window.generateTemplate2ContinuationPage = function(formData, pageNum, sectionsHtml) {
  return '<div class="flex flex-col h-full">' +
    '<div class="bg-gradient-to-r from-cyan-600 to-cyan-700 text-white px-6 py-1.5 flex items-center flex-shrink-0">' +
      '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>' +
      '<span class="text-white/60 text-xs ml-2">· 简历续页</span>' +
    '</div>' +
    '<div class="flex-1 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
    '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>' +
  '</div>';
};

// ========== 逐项分页 API（支持板块内拆分） ==========
window.generateTemplate2Items = function(formData) {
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
    add('education',
      '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>教育背景</h2>',
      formData.education.map(function(edu) {
        return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div class="font-semibold text-sm flex-1">' + edu.school + '</div>' +
            '<div class="text-gray-400 text-xs flex-shrink-0">' + edu.start + ' - ' + edu.end + '</div>' +
          '</div>' +
          '<div class="text-cyan-600 text-sm">' + edu.major + '</div>' +
          (edu.courses ? '<div class="text-xs text-gray-500 mt-0.5">主修课程：' + edu.courses + '</div>' : '') +
        '</div>';
      })
    );
  }

  // 工作经历
  if (formData.experience && formData.experience.length > 0) {
    add('experience',
      '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>工作经历</h2>',
      formData.experience.map(function(exp) {
        if (!exp.company && !exp.position) return '';
        return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div class="font-semibold text-sm flex-1">' + (exp.company || '') + '</div>' +
            '<div class="text-gray-400 text-xs flex-shrink-0">' + (exp.start || '') + ' - ' + (exp.end || '') + '</div>' +
          '</div>' +
          (exp.position ? '<div class="text-cyan-600 text-sm">' + exp.position + '</div>' : '') +
          (exp.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + exp.description + '</div>' : '') +
        '</div>';
      }).filter(Boolean)
    );
  }

  // 项目经历
  if (formData.projects && formData.projects.length > 0) {
    var hasProj = formData.projects.some(function(p) { return p.name; });
    if (hasProj) {
      add('projects',
        '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>项目经历</h2>',
        formData.projects.map(function(proj) {
          if (!proj.name) return '';
          return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
            '<div class="flex justify-between items-start gap-2">' +
              '<div class="font-semibold text-sm flex-1">' + proj.name + '</div>' +
              '<div class="text-gray-400 text-xs flex-shrink-0">' +
                (proj.start && proj.end ? proj.start + ' 至 ' + proj.end : (proj.start || proj.end || '')) +
              '</div>' +
            '</div>' +
            (proj.role ? '<div class="text-cyan-600 text-sm">' + proj.role + '</div>' : '') +
            (proj.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + proj.description + '</div>' : '') +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  // 校园经历
  if (formData.campus && formData.campus.length > 0) {
    var hasCamp = formData.campus.some(function(c) { return c.name; });
    if (hasCamp) {
      add('campus',
        '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>校园经历</h2>',
        formData.campus.map(function(campus) {
          if (!campus.name) return '';
          return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
            '<div class="flex justify-between items-start gap-2">' +
              '<div class="font-semibold text-sm flex-1">' + campus.name + '</div>' +
              '<div class="text-gray-400 text-xs flex-shrink-0">' +
                (campus.start && campus.end ? campus.start + ' 至 ' + campus.end : (campus.start || campus.end || '')) +
              '</div>' +
            '</div>' +
            (campus.role ? '<div class="text-cyan-600 text-sm">' + campus.role + '</div>' : '') +
            (campus.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed">' + campus.description + '</div>' : '') +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  // 论文
  if (formData.papers && formData.papers.length > 0) {
    var hasPaper = formData.papers.some(function(p) { return p.title; });
    if (hasPaper) {
      add('papers',
        '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>论文</h2>',
        formData.papers.map(function(paper) {
          if (!paper.title) return '';
          return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
            '<div class="font-semibold text-sm">' + paper.title + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
              [paper.journal, paper.date, paper.authorOrder, paper.indexType].filter(Boolean).join(' | ') +
            '</div>' +
            (paper.doi ? '<div class="text-xs text-cyan-600 mt-0.5 break-all"><a>' + paper.doi + '</a></div>' : '') +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  // 专利
  if (formData.patents && formData.patents.length > 0) {
    var hasPatent = formData.patents.some(function(p) { return p.name; });
    if (hasPatent) {
      add('patents',
        '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>专利</h2>',
        formData.patents.map(function(patent) {
          if (!patent.name) return '';
          return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
            '<div class="font-semibold text-sm">' + patent.name + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
              [patent.number, patent.date, patent.type, patent.status, patent.inventorOrder].filter(Boolean).join(' | ') +
            '</div>' +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  // 著作权
  if (formData.copyrights && formData.copyrights.length > 0) {
    var hasCr = formData.copyrights.some(function(c) { return c.name; });
    if (hasCr) {
      add('copyrights',
        '<h2 class="text-base font-bold text-cyan-700 flex items-center gap-1.5 mb-3"><span class="w-1 h-4 bg-cyan-500 rounded-full flex-shrink-0"></span>著作权</h2>',
        formData.copyrights.map(function(cr) {
          if (!cr.name) return '';
          return '<div class="mb-3 border-l-2 border-cyan-100 pl-3">' +
            '<div class="font-semibold text-sm">' + cr.name + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 flex flex-wrap gap-x-2">' +
              [cr.number, cr.date].filter(Boolean).join(' | ') +
            '</div>' +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  return all;
};

// ========== 测量用布局函数（供分页系统使用） ==========
window.template2MeasurerPage1 = function(sidebarHtml, contentHtml) {
  return '<div style="width:520px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template2MeasurerContinuation = function(formData, contentHtml) {
  return '<div>' +
    '<div style="background:linear-gradient(to right,#0891B2,#0E7490);color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">' +
      '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>' +
      '<span style="color:rgba(255,255,255,0.6);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>' +
    '</div>' +
    '<div style="padding:1.25rem;">' + contentHtml + '</div>' +
    '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>' +
  '</div>';
};
