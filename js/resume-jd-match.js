// ResumeCraft 岗位关键词对照（E4）
// 纯前端、无网络：从岗位描述里提取技能/工具/方法关键词，再与当前简历正文做字面覆盖检查。
// 只返回提示结果，不修改简历正文；JD 原文由工作台随稿保存。
(function(global) {
  'use strict';

  var SKIP_KEYS = {
    start: true, end: true, date: true, validFrom: true, validUntil: true,
    avatar: true, src: true, url: true,
    phone: true, email: true, website: true, address: true,
    politicalStatus: true, nativePlace: true, birthDate: true, ethnicity: true, kind: true, gpa: true, rank: true,
    number: true, doi: true, degreeType: true,
    referees: true
  };

  // 词表只负责“常见岗位词”的召回；未登录词仍会从 JD 中补充，避免只认固定词。
  var TERMS = [
    { label: 'Python', aliases: ['python'] },
    { label: 'JavaScript', aliases: ['javascript', 'js'] },
    { label: 'TypeScript', aliases: ['typescript', 'ts'] },
    { label: 'Java', aliases: ['java'] },
    { label: 'C++', aliases: ['c++', 'cpp'] },
    { label: 'C#', aliases: ['c#', 'csharp'] },
    { label: 'Go', aliases: ['golang', 'go'] },
    { label: 'Rust', aliases: ['rust'] },
    { label: 'SQL', aliases: ['sql'] },
    { label: 'MySQL', aliases: ['mysql'] },
    { label: 'PostgreSQL', aliases: ['postgresql', 'postgres'] },
    { label: 'Redis', aliases: ['redis'] },
    { label: 'MongoDB', aliases: ['mongodb', 'mongo'] },
    { label: 'Linux', aliases: ['linux'] },
    { label: 'Git', aliases: ['git', 'github', 'gitlab'] },
    { label: 'Nginx', aliases: ['nginx'] },
    { label: 'Docker', aliases: ['docker'] },
    { label: 'Kubernetes', aliases: ['kubernetes', 'k8s'] },
    { label: 'AWS', aliases: ['aws', 'amazon web services'] },
    { label: 'Azure', aliases: ['azure'] },
    { label: 'GCP', aliases: ['gcp', 'google cloud'] },
    { label: 'React', aliases: ['react', 'react.js', 'reactjs'] },
    { label: 'Vue', aliases: ['vue', 'vue.js', 'vuejs'] },
    { label: 'Angular', aliases: ['angular'] },
    { label: 'Node.js', aliases: ['node.js', 'nodejs', 'node'] },
    { label: 'Spring', aliases: ['spring', 'spring boot'] },
    { label: 'Django', aliases: ['django'] },
    { label: 'Flask', aliases: ['flask'] },
    { label: 'FastAPI', aliases: ['fastapi', 'fast api'] },
    { label: 'HTML', aliases: ['html'] },
    { label: 'CSS', aliases: ['css'] },
    { label: 'REST API', aliases: ['rest api', 'restful'] },
    { label: 'API', aliases: ['api'], target: 'experience' },
    { label: '微服务', aliases: ['微服务'], target: 'experience' },
    { label: '分布式', aliases: ['分布式'], target: 'experience' },
    { label: '高并发', aliases: ['高并发'], target: 'experience' },
    { label: '性能优化', aliases: ['性能优化', '性能调优'], target: 'experience' },
    { label: '自动化测试', aliases: ['自动化测试'], target: 'experience' },
    { label: '软件测试', aliases: ['软件测试'], target: 'skills' },
    { label: '测试', aliases: ['测试'], target: 'skills' },
    { label: '接口测试', aliases: ['接口测试'], target: 'experience' },
    { label: '单元测试', aliases: ['单元测试'], target: 'experience' },
    { label: '测试用例', aliases: ['测试用例'], target: 'experience' },
    { label: '持续集成', aliases: ['持续集成', 'ci/cd', 'cicd'], target: 'experience' },
    { label: '并发编程', aliases: ['并发编程', '并发'], target: 'experience' },
    { label: '协程', aliases: ['协程'], target: 'experience' },
    { label: '多线程', aliases: ['多线程'], target: 'experience' },
    { label: '多进程', aliases: ['多进程'], target: 'experience' },
    { label: '面向对象', aliases: ['面向对象', 'oop'], target: 'experience' },
    { label: '封装', aliases: ['封装'], target: 'experience' },
    { label: '抽象', aliases: ['抽象'], target: 'experience' },
    { label: '编码习惯', aliases: ['编码习惯', '代码规范'], target: 'experience' },
    { label: '可维护性', aliases: ['可维护性', '可维护'], target: 'experience' },
    { label: '问题排查', aliases: ['问题排查', '排障', 'troubleshooting'], target: 'experience' },
    { label: '自动化', aliases: ['自动化', 'automation'], target: 'experience' },
    { label: '脚本', aliases: ['脚本', 'scripting'], target: 'experience' },
    { label: '工具链', aliases: ['工具链', 'toolchain'], target: 'experience' },
    { label: '接口联调', aliases: ['接口联调', '联调'], target: 'experience' },
    { label: '数据分析', aliases: ['数据分析'] },
    { label: '数据可视化', aliases: ['数据可视化'] },
    { label: '数据挖掘', aliases: ['数据挖掘'] },
    { label: '机器学习', aliases: ['机器学习', 'ml'] },
    { label: '深度学习', aliases: ['深度学习', 'dl'] },
    { label: '自然语言处理', aliases: ['自然语言处理', 'nlp'] },
    { label: '计算机视觉', aliases: ['计算机视觉', '机器视觉'] },
    { label: '爬虫', aliases: ['爬虫'], target: 'experience' },
    { label: '算法', aliases: ['算法'] },
    { label: '数据结构', aliases: ['数据结构'] },
    { label: '数据库', aliases: ['数据库'] },
    { label: '缓存', aliases: ['缓存'] },
    { label: '消息队列', aliases: ['消息队列', 'mq'] },
    { label: '向量数据库', aliases: ['向量数据库', 'vector database', 'vector db', 'vectordb'], target: 'skills' },
    { label: 'FAISS', aliases: ['faiss'], target: 'skills' },
    { label: 'Chroma', aliases: ['chroma'], target: 'skills' },
    { label: '容器化', aliases: ['容器化'] },
    { label: '云原生', aliases: ['云原生'] },
    { label: '运维', aliases: ['运维'] },
    { label: '部署', aliases: ['部署'] },
    { label: '监控', aliases: ['监控'] },
    { label: '项目管理', aliases: ['项目管理'], target: 'experience' },
    { label: 'RPA', aliases: ['rpa'], target: 'experience' },
    { label: 'Windows API', aliases: ['windows api', 'windowsapi'], target: 'experience' },
    { label: 'uiautomation', aliases: ['uiautomation'], target: 'experience' },
    { label: '键鼠控制', aliases: ['鼠标键盘控制', '键鼠控制', 'mouse keyboard'], target: 'experience' },
    { label: '窗口操作', aliases: ['窗口操作'], target: 'experience' },
    { label: '逆向', aliases: ['逆向'], target: 'experience' },
    { label: '大模型', aliases: ['大模型', 'llm', 'large language model'], target: 'skills' },
    { label: '本地模型部署', aliases: ['本地模型部署'], target: 'experience' },
    { label: '推理加速', aliases: ['推理加速', '推理优化'], target: 'experience' },
    { label: 'API 对接', aliases: ['api对接', 'api 对接', '接口对接'], target: 'experience' },
    { label: '敏捷开发', aliases: ['敏捷开发', 'agile'], target: 'experience' },
    { label: '用户增长', aliases: ['用户增长'], target: 'experience' },
    { label: '产品设计', aliases: ['产品设计'], target: 'experience' },
    { label: '产品运营', aliases: ['产品运营'], target: 'experience' },
    { label: '内容运营', aliases: ['内容运营'], target: 'experience' },
    { label: '财务分析', aliases: ['财务分析'], target: 'experience' },
    { label: '供应链', aliases: ['供应链'], target: 'experience' },
    { label: '教学设计', aliases: ['教学设计'], target: 'experience' },
    { label: '临床护理', aliases: ['临床护理'], target: 'experience' },
    { label: '电工', aliases: ['电工'], target: 'experience' },
    { label: '焊接', aliases: ['焊接'], target: 'experience' },
    { label: '沟通能力', aliases: ['沟通能力', '沟通'], target: 'selfIntro' },
    { label: '团队协作', aliases: ['团队协作', '团队合作'], target: 'selfIntro' },
    { label: '问题解决', aliases: ['问题解决', '解决问题'], target: 'selfIntro' },
    { label: '抗压能力', aliases: ['抗压能力', '抗压'], target: 'selfIntro' },
    { label: '责任心', aliases: ['责任心'], target: 'selfIntro' },
    { label: '学习能力', aliases: ['学习能力'], target: 'selfIntro' },
    { label: '英语', aliases: ['英语', 'english'], target: 'selfIntro' },
    { label: '日语', aliases: ['日语', 'japanese'], target: 'selfIntro' },
    { label: '电商', aliases: ['电商', '电子商务'], target: 'experience' },
    { label: '金融', aliases: ['金融'], target: 'experience' },
    { label: '医疗', aliases: ['医疗'], target: 'experience' },
    { label: '教育', aliases: ['教育'], target: 'experience' },
    { label: '制造', aliases: ['制造'], target: 'experience' },
    { label: '游戏', aliases: ['游戏'], target: 'experience' },
    { label: 'SaaS', aliases: ['saas'] },
    { label: 'B2B', aliases: ['b2b'] },
    { label: 'B2C', aliases: ['b2c'] }
  ];

  var STOP_ZH = {
    '负责': true, '熟悉': true, '熟练': true, '掌握': true, '了解': true,
    '具备': true, '具有': true, '优先': true, '相关': true, '工作': true,
    '经验': true, '能力': true, '以上': true, '岗位': true, '职责': true,
    '要求': true, '我们': true, '公司': true, '团队': true, '进行': true,
    '完成': true, '使用': true, '参与': true, '协助': true, '支持': true,
    '推动': true, '制定': true, '落地': true, '任职': true, '资格': true,
    '描述': true, '招聘': true, '薪资': true, '福利': true, '地点': true,
    '上班': true, '地址': true, '简历': true, '投递': true, '面试': true,
    '全职': true, '兼职': true, '实习': true, '应届': true, '毕业生': true,
    '本科': true, '硕士': true, '博士': true, '专业': true, '以及': true,
    '能够': true, '善于': true, '良好': true, '优秀': true, '扎实': true,
    '丰富': true, '至少': true, '其中': true, '根据': true, '通过': true,
    '针对': true, '围绕': true, '结合': true, '一年': true, '两年': true,
    '三年': true, '五年': true, '时间': true, '日期': true, '城市': true,
    '行业': true, '业务': true, '需求': true, '流程': true, '文档': true,
    '质量': true, '效率': true, '结果': true, '目标': true, '方向': true,
    '服务': true, '开发': true, '精神': true, '后端': true, '前端': true,
    '工程师': true, '技术': true, '系统': true, '平台': true, '产品': true,
    '项目': true, '数据': true, '设计': true, '运营': true, '管理': true,
    '维护': true, '建设': true, '提升': true, '保障': true, '确保': true,
    '接口': true, '功能': true, '模块': true, '代码': true, '版本': true,
    '测试': true, '研发': true, '生产': true, '线上': true, '日常': true,
    '理解': true, '快速': true, '问题': true, '常用': true, '场景': true,
    '定位': true, '独立': true, '工具': true, '基本': true, '模型': true,
    '向量': true, '一定': true, '自动': true, '指定': true, '部分': true,
    '其他': true, '方案': true, '职位': true, '协作': true, '实现': true,
    '承担': true, '项目经验': true, '能写': true, '结构': true, '清晰': true,
    '合理': true, '即可': true, '精通': true, '底层': true, '思想': true,
    '实际': true, '编程': true, '原理': true, '解决': true, '推进': true,
    '编码': true, '习惯': true, '工程': true, '加分': true, '复杂': true,
    '动手': true, '愿意': true, '成长': true, '机会': true, '氛围': true,
    '福利': true, '尝试': true
  };

  var STOP_EN = {
    the: true, and: true, or: true, with: true, for: true, from: true,
    this: true, that: true, you: true, your: true, our: true, we: true,
    are: true, is: true, be: true, to: true, of: true, in: true, on: true,
    at: true, as: true, by: true, an: true, a: true, will: true, can: true,
    able: true, work: true, team: true, role: true, job: true, company: true,
    etc: true, years: true, year: true, experience: true, skills: true,
    skill: true, ability: true, strong: true, good: true, familiar: true,
    preferred: true, plus: true, using: true, use: true, new: true,
    other: true, more: true, than: true, have: true, has: true, not: true,
    all: true, any: true, who: true, what: true, when: true, where: true,
    how: true, about: true, into: true, over: true, under: true, per: true,
    responsibilities: true, requirements: true
  };

  var segmenter = null;
  try {
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      segmenter = new Intl.Segmenter('zh-Hans', { granularity: 'word' });
    }
  } catch (error) { /* 老浏览器走正则兜底 */ }

  function normalize(value) {
    return String(value == null ? '' : value).toLowerCase();
  }

  function compactText(value) {
    return normalize(value)
      .replace(/[\s\u3000]+/g, '')
      .replace(/[，。；;：:、|（）()【】\[\]{}<>《》"'“”‘’!?！？,]/g, '')
      .replace(/[._\-/·]/g, '');
  }

  function escapeRegExp(value) {
    return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function aliasHit(raw, compact, alias) {
    var candidate = normalize(alias);
    var candidateCompact = compactText(candidate);
    if (!candidateCompact) return false;
    // 两三个字母的英文缩写按词边界匹配，避免 go 命中 django、api 命中 rapid。
    if (/^[a-z0-9+#]+$/.test(candidate) && candidate.length <= 3) {
      var pattern = new RegExp('(^|[^a-z0-9])' + escapeRegExp(candidate) + '([^a-z0-9]|$)', 'i');
      return pattern.test(raw);
    }
    return compact.indexOf(candidateCompact) !== -1;
  }

  function countOccurrences(raw, compact, alias) {
    var candidate = normalize(alias);
    var candidateCompact = compactText(candidate);
    if (!candidateCompact) return 0;
    if (/^[a-z0-9+#]+$/.test(candidate) && candidate.length <= 3) {
      var pattern = new RegExp('(^|[^a-z0-9])' + escapeRegExp(candidate) + '([^a-z0-9]|$)', 'gi');
      var matches = raw.match(pattern);
      return matches ? matches.length : 0;
    }
    var index = compact.indexOf(candidateCompact);
    var count = 0;
    while (index !== -1) {
      count += 1;
      index = compact.indexOf(candidateCompact, index + candidateCompact.length);
    }
    return count;
  }

  function firstIndexIn(compact, alias) {
    var candidate = compactText(alias);
    if (!candidate) return 999999;
    var index = compact.indexOf(candidate);
    return index === -1 ? 999999 : index;
  }

  function labelForToken(token) {
    var value = String(token || '').trim();
    if (!value) return '';
    if (/^[a-z0-9+#.]+$/i.test(value)) {
      if (value.length <= 3) return value.toUpperCase();
      return value.charAt(0).toUpperCase() + value.slice(1);
    }
    return value;
  }

  function termForAlias(alias) {
    var target = normalize(alias);
    for (var i = 0; i < TERMS.length; i += 1) {
      var aliases = TERMS[i].aliases;
      for (var j = 0; j < aliases.length; j += 1) {
        if (normalize(aliases[j]) === target) return TERMS[i];
      }
    }
    return null;
  }

  function addCandidate(list, seen, candidate) {
    var key = compactText(candidate.label);
    if (!key || seen[key]) return;
    seen[key] = true;
    list.push(candidate);
  }

  function dictionaryCandidates(raw, compact) {
    var list = [];
    var seen = {};
    TERMS.forEach(function(term) {
      var bestAlias = null;
      var bestCount = 0;
      var bestIndex = 999999;
      term.aliases.forEach(function(alias) {
        if (!aliasHit(raw, compact, alias)) return;
        var hits = countOccurrences(raw, compact, alias);
        var index = firstIndexIn(compact, alias);
        if (hits > bestCount || !bestAlias || (hits === bestCount && index < bestIndex)) {
          bestAlias = alias;
          bestCount = hits;
          bestIndex = index;
        }
      });
      if (!bestAlias) return;
      addCandidate(list, seen, {
        label: term.label,
        target: term.target || 'skills',
        aliases: term.aliases,
        weight: 3,
        count: bestCount || 1,
        firstIndex: bestIndex
      });
    });
    // 「测试」与「自动化测试」这类中文包含关系只保留更具体的长词。
    var filtered = list.filter(function(item) {
      var key = compactText(item.label);
      if (!/[\u3400-\u9fff]/.test(item.label)) return true;
      return !list.some(function(other) {
        if (other === item) return false;
        var otherKey = compactText(other.label);
        return /[\u3400-\u9fff]/.test(other.label) && otherKey.length > key.length && otherKey.indexOf(key) !== -1;
      });
    });
    // 「REST API / Windows API / FastAPI」已经出现时，不再单列泛词 API。
    return filtered.filter(function(item) {
      if (item.label !== 'API') return true;
      return !filtered.some(function(other) {
        var otherKey = compactText(other.label);
        return other !== item && otherKey.length > 3 && otherKey.indexOf('api') !== -1;
      });
    });
  }

  function englishCandidates(raw, compact, present) {
    var list = [];
    var seen = {};
    var tokens = raw.match(/[a-z][a-z0-9+#.]{1,}/g) || [];
    tokens.forEach(function(token) {
      var clean = token.replace(/\.+$/, '');
      if (!clean || STOP_EN[clean]) return;
      if (/^\d+$/.test(clean)) return;
      if (clean.length > 24) return;
      if (present.some(function(alias) {
        var value = compactText(alias);
        return value && (value === compactText(clean) || (value.indexOf(compactText(clean)) !== -1 && value.length > compactText(clean).length));
      })) return;
      var known = termForAlias(clean);
      if (known) return;
      addCandidate(list, seen, {
        label: labelForToken(clean),
        target: 'skills',
        aliases: [clean],
        weight: 1,
        count: countOccurrences(raw, compact, clean),
        firstIndex: firstIndexIn(compact, clean)
      });
    });
    return list;
  }

  function chineseWords(text) {
    var words = [];
    if (segmenter) {
      try {
        var segments = segmenter.segment(text);
        for (var part of segments) {
          if (part && part.isWordLike) words.push(part.segment);
        }
        return words;
      } catch (error) { /* 继续用正则兜底 */ }
    }
    return String(text).match(/[\u3400-\u9fff]{2,6}/g) || [];
  }

  function chineseCandidates(text, compact, present) {
    var list = [];
    var seen = {};
    chineseWords(text).forEach(function(word) {
      var value = String(word || '').trim();
      if (!value || value.length < 2 || value.length > 8) return;
      if (STOP_ZH[value] || /^\d+$/.test(value)) return;
      if (present.some(function(alias) {
        var candidate = compactText(alias);
        return candidate && (candidate === compactText(value) || (candidate.indexOf(compactText(value)) !== -1 && candidate.length > compactText(value).length));
      })) return;
      if (termForAlias(value)) return;
      addCandidate(list, seen, {
        label: value,
        target: 'experience',
        aliases: [value],
        weight: 1,
        count: countOccurrences(text, compact, value),
        firstIndex: firstIndexIn(compact, value)
      });
    });
    return list;
  }

  function extractKeywords(jdText) {
    var raw = normalize(jdText);
    var compact = compactText(raw);
    var dictionary = dictionaryCandidates(raw, compact);
    var present = [];
    dictionary.forEach(function(item) { present = present.concat(item.aliases || []); });
    var english = englishCandidates(raw, compact, present);
    var chinese = chineseCandidates(jdText, compact, present);
    // 词表词优先保留；分词补充词最多带 10 个，避免未登录词把技术词挤出上限。
    var all = dictionary.concat(english, chinese.slice(0, 10));
    all.sort(function(a, b) {
      if (a.weight !== b.weight) return b.weight - a.weight;
      if (a.count !== b.count) return b.count - a.count;
      if (a.firstIndex !== b.firstIndex) return a.firstIndex - b.firstIndex;
      return a.label.localeCompare(b.label, 'zh-Hans-CN');
    });
    // 长 JD 可能命中几十个技术词；保留 40 个，仍然只作为可读提示。
    return all.slice(0, 40).map(function(item) {
      return { label: item.label, target: item.target, aliases: item.aliases || [item.label] };
    });
  }

  function collectResumeText(value, key, output) {
    if (value == null) return;
    if (SKIP_KEYS[key]) return;
    if (typeof value === 'string') {
      if (value.trim()) output.push(value);
      return;
    }
    if (Array.isArray(value)) {
      value.forEach(function(item) {
        // D16：隐藏条目不参与岗位关键词覆盖，避免把没投出去的内容算成已覆盖。
        if (item && typeof item === 'object' && (item.hidden === true || item.hidden === 'true' || item.hidden === 1 || item.hidden === '1')) return;
        collectResumeText(item, key, output);
      });
      return;
    }
    if (typeof value === 'object') {
      Object.keys(value).forEach(function(childKey) {
        collectResumeText(value[childKey], childKey, output);
      });
    }
  }

  function resumeText(data) {
    var output = [];
    collectResumeText(data || {}, '', output);
    return output.join('\n');
  }

  function count(value) {
    if (value == null) return 0;
    return Array.from(String(value).replace(/\s+/g, '')).length;
  }

  function normalizeKeywords(list) {
    var output = [];
    var seen = {};
    (Array.isArray(list) ? list : []).forEach(function(item) {
      if (item == null) return;
      var value = typeof item === 'string' ? { label: item } : item;
      var label = String(value.label == null ? '' : value.label).trim();
      if (!label) return;
      var key = label.toLowerCase();
      if (seen[key]) return;
      seen[key] = true;
      var aliases = Array.isArray(value.aliases) ? value.aliases.filter(function(alias) {
        return alias != null && String(alias).trim();
      }).map(function(alias) { return String(alias).trim(); }) : [];
      if (!aliases.length) aliases = [label];
      output.push({
        label: label,
        target: value.target || 'skills',
        aliases: aliases
      });
    });
    return output;
  }

  function resolveKeyword(value) {
    var label = String(value == null ? '' : value).trim();
    if (!label) return null;
    var term = termForAlias(label);
    var aliases = [label];
    if (term) aliases = aliases.concat(term.aliases || []);
    var seen = {};
    aliases = aliases.filter(function(alias) {
      var key = String(alias).trim().toLowerCase();
      if (!key || seen[key]) return false;
      seen[key] = true;
      return true;
    });
    return {
      label: label,
      target: term && term.target ? term.target : 'skills',
      aliases: aliases
    };
  }

  function analyze(jdText, resumeData, keywords) {
    var list = Array.isArray(keywords) ? normalizeKeywords(keywords) : extractKeywords(jdText);
    var text = resumeText(resumeData);
    var raw = normalize(text);
    var compact = compactText(raw);
    var covered = [];
    var missing = [];
    list.forEach(function(item) {
      var hit = item.aliases.some(function(alias) {
        return aliasHit(raw, compact, alias);
      });
      var result = { label: item.label, target: item.target };
      if (hit) covered.push(result);
      else missing.push(result);
    });
    var total = list.length;
    return {
      total: total,
      covered: covered,
      missing: missing,
      score: total ? Math.round((covered.length / total) * 100) : null,
      jdLength: count(jdText),
      keywords: list
    };
  }

  global.ResumeJdMatch = {
    analyze: analyze,
    extractKeywords: extractKeywords,
    resolveKeyword: resolveKeyword,
    resumeText: resumeText,
    count: count
  };
})(window);
