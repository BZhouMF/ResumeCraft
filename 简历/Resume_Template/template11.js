/**
 * Template 11: 顶部横幅风格 (Top Banner Style)
 * 主色: Amber (琥珀)
 * 布局: 顶部彩色横幅（包含头像、姓名、联系方式）+ 下方全宽内容区
 * 特点: 现代简洁，信息层次分明，顶部横幅占据页面约1/3高度
 */

function sidebarHTML_11_(formData) {
    var html = '';
    var hasAvatar = formData.avatar && formData.avatar !== 'null';
    var hasContact = formData.phone || formData.email || formData.address || formData.website;
    var hasPersonalInfo = formData.age || formData.politicalStatus;
    var hasIntro = formData.selfIntro;
    var hasHonorsCerts = formData.honors || formData.certificates;

    // 顶部横幅容器
    html += '<div class="bg-gradient-to-r from-amber-600 to-amber-700 text-white p-6 min-h-[35%] flex flex-col justify-between">';

    // 上半部分：头像、姓名、求职意向
    html += '<div class="flex items-start space-x-4">';
    
    if (hasAvatar) {
        html += '<div class="w-24 h-24 rounded-full border-4 border-white shadow-lg overflow-hidden flex-shrink-0">';
        html += '<img src="' + formData.avatar + '" alt="头像" class="w-full h-full object-cover" />';
        html += '</div>';
    }
    
    html += '<div class="flex-1">';
    html += '<h1 class="text-3xl font-bold mb-1">' + (formData.fullname || '') + '</h1>';
    if (formData.jobIntention) {
        html += '<p class="text-amber-200 text-lg italic">' + formData.jobIntention + '</p>';
    }
    
    if (hasPersonalInfo) {
        var infoParts = [];
        if (formData.age) infoParts.push('年龄: ' + formData.age);
        if (formData.politicalStatus) infoParts.push(formData.politicalStatus);
        if (infoParts.length > 0) {
            html += '<p class="text-amber-100 text-sm mt-1">' + infoParts.join(' • ') + '</p>';
        }
    }
    html += '</div>';
    html += '</div>';

    // 中间部分：联系方式
    if (hasContact) {
        html += '<div class="mt-4 pt-3 border-t border-amber-500 grid grid-cols-2 gap-2 text-sm">';
        if (formData.phone) {
            html += '<div class="flex items-center space-x-2"><span class="text-amber-200">📱</span><span class="break-words">' + formData.phone + '</span></div>';
        }
        if (formData.email) {
            html += '<div class="flex items-center space-x-2"><span class="text-amber-200">✉️</span><span class="break-words">' + formData.email + '</span></div>';
        }
        if (formData.address) {
            html += '<div class="flex items-center space-x-2"><span class="text-amber-200">📍</span><span class="break-words">' + formData.address + '</span></div>';
        }
        if (formData.website) {
            html += '<div class="flex items-center space-x-2"><span class="text-amber-200">🌐</span><span class="break-words"><a href="' + formData.website + '" target="_blank" class="hover:text-white underline">' + formData.website + '</a></span></div>';
        }
        html += '</div>';
    }

    // 下半部分：自我介绍、荣誉、证书
    if (hasIntro || hasHonorsCerts) {
        html += '<div class="mt-4 space-y-3">';
        if (hasIntro) {
            html += '<div>';
            html += '<h3 class="text-lg font-semibold text-amber-100 mb-1 flex items-center"><span class="mr-2">💬</span>自我评价</h3>';
            html += '<p class="text-amber-50 text-sm leading-relaxed break-words">' + formData.selfIntro.replace(/\n/g, '<br/>') + '</p>';
            html += '</div>';
        }
        
        if (hasHonorsCerts) {
            var honorsList = formData.honors ? formData.honors.split('\n').filter(function(h) { return h.trim(); }) : [];
            var certsList = formData.certificates ? formData.certificates.split('\n').filter(function(c) { return c.trim(); }) : [];
            
            if (honorsList.length > 0 || certsList.length > 0) {
                html += '<div>';
                html += '<h3 class="text-lg font-semibold text-amber-100 mb-1">荣誉与证书</h3>';
                
                if (honorsList.length > 0) {
                    html += '<div class="mb-2"><span class="text-amber-200 text-xs">🏆 荣誉: </span>';
                    html += '<span class="text-amber-100 text-sm">' + honorsList.join(', ') + '</span></div>';
                }
                
                if (certsList.length > 0) {
                    html += '<div><span class="text-amber-200 text-xs">📜 证书: </span>';
                    html += '<span class="text-amber-100 text-sm">' + certsList.join(', ') + '</span></div>';
                }
                
                html += '</div>';
            }
        }
        html += '</div>';
    }

    html += '</div>';
    return html;
}

function sectionEducation_11_(formData) {
    if (!formData.education || formData.education.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🎓</span>教育背景</h3>';
    
    formData.education.forEach(function(edu) {
        if (!edu.school && !edu.major) return;
        html += '<div class="mb-4 p-4 bg-white border-l-4 border-amber-500 rounded-r shadow-sm hover:shadow-md transition-shadow">';
        html += '<div class="flex justify-between items-start">';
        html += '<div><strong class="text-lg text-gray-800">' + (edu.school || '') + '</strong></div>';
        var dateStr = '';
        if (edu.start || edu.end) {
            dateStr = (edu.start || '') + ' - ' + (edu.end || '');
        }
        html += '<span class="text-amber-600 text-sm font-medium bg-amber-100 px-2 py-1 rounded">' + dateStr + '</span>';
        html += '</div>';
        if (edu.major) {
            html += '<p class="text-gray-600 mt-1"><strong>专业:</strong> ' + edu.major + '</p>';
        }
        if (edu.courses) {
            html += '<p class="text-gray-500 text-sm mt-1 break-words"><strong>主修课程:</strong> ' + edu.courses + '</p>';
        }
        html += '</div>';
    });
    return html;
}

function sectionSkills_11_(formData) {
    if (!formData.skills) return '';
    var skills = formData.skills.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s; });
    if (skills.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🛠️</span>专业技能</h3>';
    html += '<div class="flex flex-wrap gap-2 mb-4">';
    skills.forEach(function(skill) {
        html += '<span class="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-full text-sm font-medium border border-amber-300 hover:bg-amber-200 transition-colors">' + skill + '</span>';
    });
    html += '</div>';
    return html;
}

function sectionExperience_11_(formData) {
    if (!formData.experience || formData.experience.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">💼</span>工作经历</h3>';
    
    formData.experience.forEach(function(exp) {
        if (!exp.company && !exp.position) return;
        html += '<div class="mb-4 p-4 bg-gradient-to-r from-amber-50 to-white border border-amber-200 rounded-lg shadow-sm">';
        html += '<div class="flex justify-between items-start">';
        html += '<div>';
        if (exp.company) html += '<div class="text-xl font-bold text-gray-800">' + exp.company + '</div>';
        if (exp.position) html += '<div class="text-amber-600 font-medium mt-1">担任: ' + exp.position + '</div>';
        </div>';
        var dateStr = '';
        if (exp.start || exp.end) {
            dateStr = (exp.start || '') + ' - ' + (exp.end || '');
        }
        html += '<span class="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded-full">' + dateStr + '</span>';
        html += '</div>';
        if (exp.description) {
            html += '<div class="text-gray-600 text-sm mt-3 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
        }
        html += '</div>';
    });
    return html;
}

function sectionProjects_11_(formData) {
    if (!formData.projects || formData.projects.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🚀</span>项目经历</h3>';
    
    formData.projects.forEach(function(proj) {
        if (!proj.name) return;
        html += '<div class="mb-4 p-4 bg-white border border-amber-200 rounded-lg shadow-sm">';
        html += '<div class="flex justify-between items-start">';
        html += '<div><strong class="text-xl text-gray-800">' + proj.name + '</strong></div>';
        var dateStr = '';
        if (proj.start || proj.end) {
            dateStr = (proj.start || '') + ' - ' + (proj.end || '');
        }
        html += '<span class="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded">' + dateStr + '</span>';
        html += '</div>';
        if (proj.role) {
            html += '<div class="text-amber-600 text-sm mt-2">担任角色: ' + proj.role + '</div>';
        }
        if (proj.description) {
            html += '<div class="text-gray-600 text-sm mt-2 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
        }
        html += '</div>';
    });
    return html;
}

function sectionCampus_11_(formData) {
    if (!formData.campus || formData.campus.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🏫</span>校园经历</h3>';
    
    formData.campus.forEach(function(cam) {
        if (!cam.name) return;
        html += '<div class="mb-3 p-3 bg-amber-50 border border-amber-200 rounded">';
        html += '<div class="flex justify-between items-start">';
        html += '<div><strong>' + cam.name + '</strong></div>';
        var dateStr = '';
        if (cam.start || cam.end) {
            dateStr = (cam.start || '') + ' - ' + (cam.end || '');
        }
        html += '<span class="text-xs text-amber-600">' + dateStr + '</span>';
        html += '</div>';
        if (cam.role) html += '<div class="text-sm text-gray-700 mt-1">担任: ' + cam.role + '</div>';
        if (cam.description) html += '<div class="text-sm text-gray-600 mt-1 break-words">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
        html += '</div>';
    });
    return html;
}

function sectionPapers_11_(formData) {
    if (!formData.papers || formData.papers.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">📄</span>论文发表</h3>';
    
    formData.papers.forEach(function(paper) {
        if (!paper.title) return;
        html += '<div class="mb-3 p-3 border-l-4 border-amber-400 bg-white">';
        html += '<div class="font-medium text-gray-800">' + paper.title + '</div>';
        var meta = [];
        if (paper.journal) meta.push(paper.journal);
        if (paper.date) meta.push(paper.date);
        if (paper.authorOrder) meta.push('第' + paper.authorOrder + '作者');
        if (paper.indexType) meta.push(paper.indexType);
        if (meta.length > 0) {
            html += '<div class="text-sm text-amber-600 mt-1">' + meta.join(' | ') + '</div>';
        }
        if (paper.doi) {
            var doiUrl = paper.doi;
            if (!doiUrl.includes('https://')) {
                doiUrl = 'https://doi.org/' + paper.doi;
            }
            html += '<div class="mt-2"><a href="' + doiUrl + '" target="_blank" class="text-amber-500 hover:text-amber-700 text-sm break-words">DOI: ' + paper.doi + '</a></div>';
        }
        html += '</div>';
    });
    return html;
}

function sectionPatents_11_(formData) {
    if (!formData.patents || formData.patents.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">💡</span>专利成果</h3>';
    
    formData.patents.forEach(function(pat) {
        if (!pat.name) return;
        html += '<div class="mb-3 p-3 bg-white border border-amber-200 rounded">';
        html += '<div class="font-bold text-gray-800">' + pat.name + '</div>';
        var meta = [];
        if (pat.number) meta.push('专利号: ' + pat.number);
        if (pat.date) meta.push(pat.date);
        if (pat.type) meta.push(pat.type);
        if (pat.status) meta.push(pat.status);
        if (pat.inventorOrder) meta.push('发明人排序: ' + pat.inventorOrder);
        if (meta.length > 0) {
            html += '<div class="text-sm text-gray-600 mt-1">' + meta.join(' | ') + '</div>';
        }
        html += '</div>';
    });
    return html;
}

function sectionCopyrights_11_(formData) {
    if (!formData.copyrights || formData.copyrights.length === 0) return '';
    var html = '';
    html += '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">✍️</span>著作权</h3>';
    
    formData.copyrights.forEach(function(cpy) {
        if (!cpy.name) return;
        html += '<div class="mb-3 p-3 bg-gray-50 border border-amber-100 rounded">';
        html += '<div class="font-medium text-gray-800">' + cpy.name + '</div>';
        var meta = [];
        if (cpy.number) meta.push('登记号: ' + cpy.number);
        if (cpy.date) meta.push(cpy.date);
        if (meta.length > 0) {
            html += '<div class="text-sm text-gray-500 mt-1">' + meta.join(' | ') + '</div>';
        }
        html += '</div>';
    });
    return html;
}

window.generateTemplate11Sidebar = function(formData) {
    return sidebarHTML_11_(formData);
};

window.generateTemplate11Sections = function(formData) {
    var sections = [];
    var renderers = [
        { id: 'education', fn: sectionEducation_11_ },
        { id: 'skills', fn: sectionSkills_11_ },
        { id: 'experience', fn: sectionExperience_11_ },
        { id: 'projects', fn: sectionProjects_11_ },
        { id: 'campus', fn: sectionCampus_11_ },
        { id: 'papers', fn: sectionPapers_11_ },
        { id: 'patents', fn: sectionPatents_11_ },
        { id: 'copyrights', fn: sectionCopyrights_11_ }
    ];
    renderers.forEach(function(r) {
        var html = r.fn(formData);
        if (html) {
            sections.push({ id: r.id, html: html });
        }
    });
    return sections;
};

window.generateTemplate11Page = function(formData, sectionsHtml) {
    // 上下结构：顶部横幅 + 下方内容区
    return '<div class="flex flex-col h-full bg-white">'
        + '<div class="flex-shrink-0" style="overflow:hidden;">'
        + sidebarHTML_11_(formData)
        + '</div>'
        + '<div class="flex-1 p-6 bg-gray-50" style="overflow:hidden;">'
        + '<div class="max-w-full">'
        + sectionsHtml
        + '</div>'
        + '</div>'
        + '</div>';
};

window.generateTemplate11 = function(formData) {
    var sections = window.generateTemplate11Sections(formData);
    return window.generateTemplate11Page(formData, sections.map(function(s) { return s.html; }).join(''));
};

window.generateTemplate11ContinuationPage = function(formData, pageNum, sectionsHtml) {
    return '<div class="flex flex-col h-full bg-white">'
        + '<div class="bg-amber-600 text-white px-6 py-1.5 flex items-center flex-shrink-0">'
        + '<span class="text-sm font-medium">' + (formData.fullname || '') + '</span>'
        + '<span class="text-amber-200 text-xs ml-2">· 简历续页</span>'
        + '</div>'
        + '<div class="flex-1 p-6 bg-gray-50" style="overflow:hidden;">'
        + '<div class="max-w-full">'
        + sectionsHtml
        + '</div>'
        + '</div>'
        + '<div class="px-6 py-1.5 text-right text-xs text-gray-400 border-t border-gray-200 flex-shrink-0">第 ' + pageNum + ' 页</div>'
        + '</div>';
};

window.generateTemplate11Items = function(formData) {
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
            var itemHtml = '<div class="mb-4 p-4 bg-white border-l-4 border-amber-500 rounded-r shadow-sm">';
            itemHtml += '<div class="flex justify-between items-start">';
            itemHtml += '<div><strong class="text-lg text-gray-800">' + (edu.school || '') + '</strong></div>';
            var dateStr = '';
            if (edu.start || edu.end) {
                dateStr = (edu.start || '') + ' - ' + (edu.end || '');
            }
            itemHtml += '<span class="text-amber-600 text-sm font-medium bg-amber-100 px-2 py-1 rounded">' + dateStr + '</span>';
            itemHtml += '</div>';
            if (edu.major) {
                itemHtml += '<p class="text-gray-600 mt-1"><strong>专业:</strong> ' + edu.major + '</p>';
            }
            if (edu.courses) {
                itemHtml += '<p class="text-gray-500 text-sm mt-1 break-words"><strong>主修课程:</strong> ' + edu.courses + '</p>';
            }
            itemHtml += '</div>';
            eduItems.push(itemHtml);
        });
    }
    add('education', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🎓</span>教育背景</h3>', eduItems);

    // 技能
    var skills = formData.skills ? formData.skills.split(',').map(function(s) { return s.trim(); }).filter(function(s) { return s; }) : [];
    if (skills.length > 0) {
        var skillsHtml = '<div class="mb-4"><h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🛠️</span>专业技能</h3>';
        skillsHtml += '<div class="flex flex-wrap gap-2 mb-4">';
        skills.forEach(function(skill) {
            skillsHtml += '<span class="px-3 py-1.5 bg-amber-100 text-amber-800 rounded-full text-sm font-medium border border-amber-300">' + skill + '</span>';
        });
        skillsHtml += '</div></div>';
        all.push({ id: 'skills', type: 'header', html: '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🛠️</span>专业技能</h3>' });
        all.push({ id: 'skills', type: 'item', html: skillsHtml });
    }

    // 工作经历
    var expItems = [];
    if (formData.experience && formData.experience.length > 0) {
        formData.experience.forEach(function(exp) {
            if (!exp.company && !exp.position) return;
            var itemHtml = '<div class="mb-4 p-4 bg-gradient-to-r from-amber-50 to-white border border-amber-200 rounded-lg shadow-sm">';
            itemHtml += '<div class="flex justify-between items-start">';
            itemHtml += '<div>';
            if (exp.company) itemHtml += '<div class="text-xl font-bold text-gray-800">' + exp.company + '</div>';
            if (exp.position) itemHtml += '<div class="text-amber-600 font-medium mt-1">担任: ' + exp.position + '</div>';
            </div>';
            var dateStr = '';
            if (exp.start || exp.end) {
                dateStr = (exp.start || '') + ' - ' + (exp.end || '');
            }
            itemHtml += '<span class="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded-full">' + dateStr + '</span>';
            itemHtml += '</div>';
            if (exp.description) {
                itemHtml += '<div class="text-gray-600 text-sm mt-3 leading-relaxed break-words">' + exp.description.replace(/\n/g, '<br/>') + '</div>';
            }
            itemHtml += '</div>';
            expItems.push(itemHtml);
        });
    }
    add('experience', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">💼</span>工作经历</h3>', expItems);

    // 项目经历
    var projItems = [];
    if (formData.projects && formData.projects.length > 0) {
        formData.projects.forEach(function(proj) {
            if (!proj.name) return;
            var itemHtml = '<div class="mb-4 p-4 bg-white border border-amber-200 rounded-lg shadow-sm">';
            itemHtml += '<div class="flex justify-between items-start">';
            itemHtml += '<div><strong class="text-xl text-gray-800">' + proj.name + '</strong></div>';
            var dateStr = '';
            if (proj.start || proj.end) {
                dateStr = (proj.start || '') + ' - ' + (proj.end || '');
            }
            itemHtml += '<span class="text-xs text-amber-600 bg-amber-100 px-2 py-1 rounded">' + dateStr + '</span>';
            itemHtml += '</div>';
            if (proj.role) {
                itemHtml += '<div class="text-amber-600 text-sm mt-2">担任角色: ' + proj.role + '</div>';
            }
            if (proj.description) {
                itemHtml += '<div class="text-gray-600 text-sm mt-2 leading-relaxed break-words">' + proj.description.replace(/\n/g, '<br/>') + '</div>';
            }
            itemHtml += '</div>';
            projItems.push(itemHtml);
        });
    }
    add('projects', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🚀</span>项目经历</h3>', projItems);

    // 校园经历
    var campItems = [];
    if (formData.campus && formData.campus.length > 0) {
        formData.campus.forEach(function(cam) {
            if (!cam.name) return;
            var itemHtml = '<div class="mb-3 p-3 bg-amber-50 border border-amber-200 rounded">';
            itemHtml += '<div class="flex justify-between items-start">';
            itemHtml += '<div><strong>' + cam.name + '</strong></div>';
            var dateStr = '';
            if (cam.start || cam.end) {
                dateStr = (cam.start || '') + ' - ' + (cam.end || '');
            }
            itemHtml += '<span class="text-xs text-amber-600">' + dateStr + '</span>';
            itemHtml += '</div>';
            if (cam.role) itemHtml += '<div class="text-sm text-gray-700 mt-1">担任: ' + cam.role + '</div>';
            if (cam.description) itemHtml += '<div class="text-sm text-gray-600 mt-1 break-words">' + cam.description.replace(/\n/g, '<br/>') + '</div>';
            itemHtml += '</div>';
            campItems.push(itemHtml);
        });
    }
    add('campus', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">🏫</span>校园经历</h3>', campItems);

    // 论文
    var paperItems = [];
    if (formData.papers && formData.papers.length > 0) {
        formData.papers.forEach(function(paper) {
            if (!paper.title) return;
            var itemHtml = '<div class="mb-3 p-3 border-l-4 border-amber-400 bg-white">';
            itemHtml += '<div class="font-medium text-gray-800">' + paper.title + '</div>';
            var meta = [];
            if (paper.journal) meta.push(paper.journal);
            if (paper.date) meta.push(paper.date);
            if (paper.authorOrder) meta.push('第' + paper.authorOrder + '作者');
            if (paper.indexType) meta.push(paper.indexType);
            if (meta.length > 0) {
                itemHtml += '<div class="text-sm text-amber-600 mt-1">' + meta.join(' | ') + '</div>';
            }
            if (paper.doi) {
                var doiUrl = paper.doi;
                if (!doiUrl.includes('https://')) {
                    doiUrl = 'https://doi.org/' + paper.doi;
                }
                itemHtml += '<div class="mt-2"><a href="' + doiUrl + '" target="_blank" class="text-amber-500 hover:text-amber-700 text-sm break-words">DOI: ' + paper.doi + '</a></div>';
            }
            itemHtml += '</div>';
            paperItems.push(itemHtml);
        });
    }
    add('papers', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">📄</span>论文发表</h3>', paperItems);

    // 专利
    var patentItems = [];
    if (formData.patents && formData.patents.length > 0) {
        formData.patents.forEach(function(pat) {
            if (!pat.name) return;
            var itemHtml = '<div class="mb-3 p-3 bg-white border border-amber-200 rounded">';
            itemHtml += '<div class="font-bold text-gray-800">' + pat.name + '</div>';
            var meta = [];
            if (pat.number) meta.push('专利号: ' + pat.number);
            if (pat.date) meta.push(pat.date);
            if (pat.type) meta.push(pat.type);
            if (pat.status) meta.push(pat.status);
            if (pat.inventorOrder) meta.push('发明人排序: ' + pat.inventorOrder);
            if (meta.length > 0) {
                itemHtml += '<div class="text-sm text-gray-600 mt-1">' + meta.join(' | ') + '</div>';
            }
            itemHtml += '</div>';
            patentItems.push(itemHtml);
        });
    }
    add('patents', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">💡</span>专利成果</h3>', patentItems);

    // 著作权
    var copyItems = [];
    if (formData.copyrights && formData.copyrights.length > 0) {
        formData.copyrights.forEach(function(cpy) {
            if (!cpy.name) return;
            var itemHtml = '<div class="mb-3 p-3 bg-gray-50 border border-amber-100 rounded">';
            itemHtml += '<div class="font-medium text-gray-800">' + cpy.name + '</div>';
            var meta = [];
            if (cpy.number) meta.push('登记号: ' + cpy.number);
            if (cpy.date) meta.push(cpy.date);
            if (meta.length > 0) {
                itemHtml += '<div class="text-sm text-gray-500 mt-1">' + meta.join(' | ') + '</div>';
            }
            itemHtml += '</div>';
            copyItems.push(itemHtml);
        });
    }
    add('copyrights', '<h3 class="text-xl font-bold text-amber-700 mb-4 pb-2 border-b-2 border-amber-200 flex items-center"><span class="mr-2">✍️</span>著作权</h3>', copyItems);

    return all;
};

window.template11MeasurerPage1 = function(sidebarHtml, contentHtml) {
    // 内容区宽度为全宽减去padding (1.25rem = 20px)
    var contentWidth = 800 - 40; // 760px
    return '<div style="width:' + contentWidth + 'px;padding:1.25rem;">' + contentHtml + '</div>';
};

window.template11MeasurerContinuation = function(formData, contentHtml) {
    return '<div>'
        + '<div style="background:#D97706;color:white;padding:0.375rem 1.5rem;display:flex;align-items:center;">'
        + '<span style="font-size:0.875rem;font-weight:500;">' + (formData.fullname || '') + '</span>'
        + '<span style="color:rgba(255,255,255,0.5);font-size:0.75rem;margin-left:0.5rem;">· 简历续页</span>'
        + '</div>'
        + '<div style="padding:1.25rem;">' + contentHtml + '</div>'
        + '<div style="padding:0.375rem 1.5rem;text-align:right;font-size:0.75rem;color:#9CA3AF;border-top:1px solid #E5E7EB;">第 X 页</div>'
        + '</div>';
};
