// ========== 侧边栏 HTML（仅第1页） ==========
function sidebarHTML(formData) {
  return `
    ${formData.avatar ? `
    <div class="w-32 h-32 mx-auto rounded-full overflow-hidden mb-4 border-4 border-white/30 flex-shrink-0">
      <img src="${formData.avatar}" alt="头像" class="w-full h-full object-cover">
    </div>
    ` : `
    <div class="w-32 h-32 mx-auto rounded-full bg-white/20 flex items-center justify-center mb-4 flex-shrink-0">
      <span class="text-white/40 text-5xl">+</span>
    </div>
    `}

    <div class="text-center mb-5 border-b border-white/20 pb-3">
      <h2 class="text-2xl font-bold mb-1">${formData.fullname}</h2>
      ${formData.age ? `<p class="text-sm mb-0.5 text-white/80">${formData.age}岁</p>` : ''}
      <p class="text-white/90">${formData.jobIntention}</p>
    </div>

    ${formData.politicalStatus ? `
    <div class="mb-4 text-sm text-center">
      <span class="bg-white/20 px-3 py-1 rounded-full text-white/90">${formData.politicalStatus}</span>
    </div>
    ` : ''}

    <div class="mb-5 flex-shrink-0">
      <h3 class="text-xs font-bold tracking-wider text-white/70 mb-2">联系方式</h3>
      <div class="space-y-1.5 text-sm">
        ${formData.phone ? `<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1">${formData.phone}</div></div>` : ''}
        ${formData.email ? `<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1">${formData.email}</div></div>` : ''}
        ${formData.website ? `<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1 break-all">${formData.website}</div></div>` : ''}
        ${formData.address ? `<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1">${formData.address}</div></div>` : ''}
      </div>
    </div>

    ${formData.honors ? `
    <div class="mb-5 flex-shrink-0">
      <h3 class="text-xs font-bold tracking-wider text-white/70 mb-2">荣誉证书</h3>
      <div class="space-y-1.5 text-sm">
        ${formData.honors.split('\n').map(function(honor) {
          var h = honor.trim();
          return h ? '<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1">' + h + '</div></div>' : '';
        }).join('')}
      </div>
    </div>
    ` : ''}

    ${formData.certificates ? `
    <div class="mb-5 flex-shrink-0">
      <h3 class="text-xs font-bold tracking-wider text-white/70 mb-2">技能证书</h3>
      <div class="space-y-1.5 text-sm">
        ${formData.certificates.split('\n').map(function(cert) {
          var c = cert.trim();
          return c ? '<div class="flex items-start gap-2"><span class="text-white/40 flex-shrink-0 mt-0.5">·</span><div class="flex-1">' + c + '</div></div>' : '';
        }).join('')}
      </div>
    </div>
    ` : ''}

    ${formData.selfIntro ? `
    <div class="mb-5 flex-shrink-0">
      <h3 class="text-xs font-bold tracking-wider text-white/70 mb-2">自我评价</h3>
      <p class="text-sm text-white/90 leading-relaxed">${formData.selfIntro}</p>
    </div>
    ` : ''}
  `;
}

// ========== 内容区域各板块渲染函数 ==========

function sectionEducation(formData) {
  if (!formData.education || formData.education.length === 0) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">教育背景</h2>' +
    '<div class="space-y-3.5">' +
    formData.education.map(function(edu) {
      return '<div>' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-bold text-sm flex-1">' + edu.school + '</div>' +
          '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' + edu.start + ' - ' + edu.end + '</div>' +
        '</div>' +
        '<div class="text-blue-600 text-sm">' + edu.major + '</div>' +
        (edu.courses ? '<div class="text-xs text-gray-500 mt-0.5 break-all">主修课程：' + edu.courses + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionSkills(formData) {
  if (!formData.skills) return '';
  var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
  if (skills.length === 0) return '';
  return '<div class="mb-6">' +
    '<div class="bg-sky-100 rounded-lg px-3.5 pt-2.5 pb-3">' +
      '<h2 class="text-base font-bold text-blue-800 border-b border-sky-200 pb-1.5 mb-2.5 tracking-wide">专业技能</h2>' +
      '<div class="flex flex-wrap gap-1.5">' +
      skills.map(function(s) {
        return '<span class="bg-white text-blue-700 border border-sky-200 px-2.5 py-1 rounded text-xs whitespace-nowrap">' + s + '</span>';
      }).join('') +
      '</div>' +
    '</div></div>';
}

function sectionExperience(formData) {
  if (!formData.experience || formData.experience.length === 0) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">实习工作经历</h2>' +
    '<div class="space-y-3.5">' +
    formData.experience.map(function(exp) {
      if (!exp.company && !exp.position) return '';
      return '<div>' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-bold text-sm flex-1">' + (exp.company || '') + '</div>' +
          '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' + (exp.start || '') + ' - ' + (exp.end || '') + '</div>' +
        '</div>' +
        (exp.position ? '<div class="text-blue-600 text-sm">' + exp.position + '</div>' : '') +
        (exp.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + exp.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionProjects(formData) {
  if (!formData.projects || formData.projects.length === 0 || !formData.projects.some(function(p) { return p.name; })) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">项目经历</h2>' +
    '<div class="space-y-3.5">' +
    formData.projects.map(function(proj) {
      if (!proj.name) return '';
      return '<div>' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-bold text-sm flex-1">' + proj.name + '</div>' +
          '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' +
            (proj.start && proj.end ? proj.start + ' 至 ' + proj.end : (proj.start || proj.end || '')) +
          '</div>' +
        '</div>' +
        (proj.role ? '<div class="text-blue-600 text-sm">' + proj.role + '</div>' : '') +
        (proj.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + proj.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionCampus(formData) {
  if (!formData.campus || formData.campus.length === 0 || !formData.campus.some(function(c) { return c.name; })) return '';
  return '<div>' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">校园经历</h2>' +
    '<div class="space-y-3.5">' +
    formData.campus.map(function(campus) {
      if (!campus.name) return '';
      return '<div>' +
        '<div class="flex justify-between items-start gap-2">' +
          '<div class="font-bold text-sm flex-1">' + campus.name + '</div>' +
          '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' +
            (campus.start && campus.end ? campus.start + ' 至 ' + campus.end : (campus.start || campus.end || '')) +
          '</div>' +
        '</div>' +
        (campus.role ? '<div class="text-blue-600 text-sm">' + campus.role + '</div>' : '') +
        (campus.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + campus.description + '</div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionPapers(formData) {
  if (!formData.papers || formData.papers.length === 0 || !formData.papers.some(function(p) { return p.title; })) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">论文</h2>' +
    '<div class="space-y-3">' +
    formData.papers.map(function(paper) {
      if (!paper.title) return '';
      return '<div>' +
        '<div class="font-bold text-sm">' + paper.title + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
          [paper.journal, paper.date, paper.authorOrder, paper.indexType].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
        '</div>' +
        (paper.doi ? '<div class="text-xs text-blue-600 mt-0.5 break-all"><a href="' + paper.doi + '" target="_blank">' + paper.doi + '</a></div>' : '') +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionPatents(formData) {
  if (!formData.patents || formData.patents.length === 0 || !formData.patents.some(function(p) { return p.name; })) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">专利</h2>' +
    '<div class="space-y-3">' +
    formData.patents.map(function(patent) {
      if (!patent.name) return '';
      return '<div>' +
        '<div class="font-bold text-sm">' + patent.name + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
          [patent.number, patent.date, patent.type, patent.status, patent.inventorOrder].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
        '</div>' +
      '</div>';
    }).join('') +
    '</div></div>';
}

function sectionCopyrights(formData) {
  if (!formData.copyrights || formData.copyrights.length === 0 || !formData.copyrights.some(function(c) { return c.name; })) return '';
  return '<div class="mb-6">' +
    '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">著作权</h2>' +
    '<div class="space-y-3">' +
    formData.copyrights.map(function(cr) {
      if (!cr.name) return '';
      return '<div>' +
        '<div class="font-bold text-sm">' + cr.name + '</div>' +
        '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
          [cr.number, cr.date].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
        '</div>' +
      '</div>';
    }).join('') +
    '</div></div>';
}

// ========== 公开 API ==========

// 侧边栏 HTML（供分页测量）
window.generateTemplate1Sidebar = function(formData) {
  return sidebarHTML(formData);
};

// 非空内容板块列表（供分页逻辑使用）
window.generateTemplate1Sections = function(formData) {
  var sections = [];
  var renderers = [
    { id: 'education', fn: sectionEducation },
    { id: 'skills', fn: sectionSkills },
    { id: 'experience', fn: sectionExperience },
    { id: 'projects', fn: sectionProjects },
    { id: 'campus', fn: sectionCampus },
    { id: 'papers', fn: sectionPapers },
    { id: 'patents', fn: sectionPatents },
    { id: 'copyrights', fn: sectionCopyrights },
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
window.generateTemplate1Page = function(formData, sectionsHtml) {
  return '<div class="flex h-full">' +
    '<div class="w-1/3 bg-blue-600 text-white p-5 flex flex-col" style="overflow:hidden;">' +
      sidebarHTML(formData) +
    '</div>' +
    '<div class="w-2/3 p-5" style="overflow:hidden;">' +
      sectionsHtml +
    '</div>' +
  '</div>';
};

// 完整第1页（向后兼容）
window.generateTemplate1 = function(formData) {
  var sections = window.generateTemplate1Sections(formData);
  return window.generateTemplate1Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

// 续页（第2页及以后）
window.generateContinuationPage = function(formData, pageNum, sectionsHtml) {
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

// ========== 逐项分页 API（支持板块内拆分） ==========
// 返回 [{id, type:'header'|'item', html}] 的扁平数组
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
  if (formData.education && formData.education.length > 0) {
    add('education',
      '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">教育背景</h2>',
      formData.education.map(function(edu) {
        return '<div class="mb-3.5">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div class="font-bold text-sm flex-1">' + edu.school + '</div>' +
            '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' + edu.start + ' - ' + edu.end + '</div>' +
          '</div>' +
          '<div class="text-blue-600 text-sm">' + edu.major + '</div>' +
          (edu.courses ? '<div class="text-xs text-gray-500 mt-0.5 break-all">主修课程：' + edu.courses + '</div>' : '') +
        '</div>';
      })
    );
  }

  // 专业技能
  if (formData.skills) {
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(Boolean);
    if (skills.length > 0) {
      all.push({
        id: 'skills',
        type: 'item',
        html: '<div class="bg-sky-100 rounded-lg px-3.5 pt-2.5 pb-3">' +
          '<h2 class="text-base font-bold text-blue-800 border-b border-sky-200 pb-1.5 mb-2.5 tracking-wide">专业技能</h2>' +
          '<div class="flex flex-wrap gap-1.5">' +
          skills.map(function(s) {
            return '<span class="bg-white text-blue-700 border border-sky-200 px-2.5 py-1 rounded text-xs whitespace-nowrap">' + s + '</span>';
          }).join('') +
          '</div>' +
        '</div>'
      });
    }
  }

  // 实习工作经历
  if (formData.experience && formData.experience.length > 0) {
    add('experience',
      '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">实习工作经历</h2>',
      formData.experience.map(function(exp) {
        if (!exp.company && !exp.position) return '';
        return '<div class="mb-3.5">' +
          '<div class="flex justify-between items-start gap-2">' +
            '<div class="font-bold text-sm flex-1">' + (exp.company || '') + '</div>' +
            '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' + (exp.start || '') + ' - ' + (exp.end || '') + '</div>' +
          '</div>' +
          (exp.position ? '<div class="text-blue-600 text-sm">' + exp.position + '</div>' : '') +
          (exp.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + exp.description + '</div>' : '') +
        '</div>';
      }).filter(Boolean)
    );
  }

  // 项目经历
  if (formData.projects && formData.projects.length > 0) {
    var hasProj = formData.projects.some(function(p) { return p.name; });
    if (hasProj) {
      add('projects',
        '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">项目经历</h2>',
        formData.projects.map(function(proj) {
          if (!proj.name) return '';
          return '<div class="mb-3.5">' +
            '<div class="flex justify-between items-start gap-2">' +
              '<div class="font-bold text-sm flex-1">' + proj.name + '</div>' +
              '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' +
                (proj.start && proj.end ? proj.start + ' 至 ' + proj.end : (proj.start || proj.end || '')) +
              '</div>' +
            '</div>' +
            (proj.role ? '<div class="text-blue-600 text-sm">' + proj.role + '</div>' : '') +
            (proj.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + proj.description + '</div>' : '') +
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
        '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">校园经历</h2>',
        formData.campus.map(function(campus) {
          if (!campus.name) return '';
          return '<div class="mb-3.5">' +
            '<div class="flex justify-between items-start gap-2">' +
              '<div class="font-bold text-sm flex-1">' + campus.name + '</div>' +
              '<div class="text-gray-500 text-xs flex-shrink-0 max-w-[30%] truncate">' +
                (campus.start && campus.end ? campus.start + ' 至 ' + campus.end : (campus.start || campus.end || '')) +
              '</div>' +
            '</div>' +
            (campus.role ? '<div class="text-blue-600 text-sm">' + campus.role + '</div>' : '') +
            (campus.description ? '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed break-words">' + campus.description + '</div>' : '') +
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
        '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">论文</h2>',
        formData.papers.map(function(paper) {
          if (!paper.title) return '';
          return '<div class="mb-3.5">' +
            '<div class="font-bold text-sm">' + paper.title + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
              [paper.journal, paper.date, paper.authorOrder, paper.indexType].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
            '</div>' +
            (paper.doi ? '<div class="text-xs text-blue-600 mt-0.5 break-all"><a href="' + paper.doi + '" target="_blank">' + paper.doi + '</a></div>' : '') +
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
        '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">专利</h2>',
        formData.patents.map(function(patent) {
          if (!patent.name) return '';
          return '<div class="mb-3.5">' +
            '<div class="font-bold text-sm">' + patent.name + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
              [patent.number, patent.date, patent.type, patent.status, patent.inventorOrder].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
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
        '<h2 class="text-base font-bold text-blue-800 border-b border-gray-300 pb-1.5 mb-3 tracking-wide">著作权</h2>',
        formData.copyrights.map(function(cr) {
          if (!cr.name) return '';
          return '<div class="mb-3.5">' +
            '<div class="font-bold text-sm">' + cr.name + '</div>' +
            '<div class="text-xs text-gray-500 mt-0.5 leading-relaxed flex flex-wrap gap-x-2">' +
              [cr.number, cr.date].filter(Boolean).map(function(m) { return '<span>' + m + '</span>'; }).join('') +
            '</div>' +
          '</div>';
        }).filter(Boolean)
      );
    }
  }

  return all;
};

// ========== 测量用布局函数（供分页系统使用） ==========
window.template1MeasurerPage1 = function(sidebarHtml, contentHtml) {
  // 只测量内容区域（右侧 2/3），侧边栏独立裁切，不影响分页判断
  // 内容区宽度 ≈ 534px (800 * 2/3)，高度自然展开
  return '<div style="width:534px;padding:1.25rem;">' + contentHtml + '</div>';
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
