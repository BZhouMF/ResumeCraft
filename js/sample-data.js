// 模板示例内容：只用于「新建稿件」的模板封面和「切换模板」弹窗的预览，绝不写入用户表单。
// 内容是专门写的一套展示样稿（与用户自己的简历无关），头像用 id-photo 证件照内嵌 data URL，避免 file:// 下 canvas 污染。
// 侧栏版式用内容更满的一套，单栏版式用精炼的一套，让每套模板都展示得比较完整、接近成品。
// 作品集样稿的配图用内联 SVG 生成，体积小、不依赖本地文件，也不会污染 PDF 画布。
function portfolioPoster(eyebrow, title, subtitle, bg, fg, accent, variant) {
  var xml = function(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var shape = '';
  if (variant === 'circle') {
    shape = '<circle cx="640" cy="190" r="128" fill="' + accent + '"/><circle cx="640" cy="190" r="64" fill="' + bg + '"/>';
  } else if (variant === 'grid') {
    shape = '<g opacity="0.9">' +
      '<rect x="520" y="78" width="92" height="92" fill="' + accent + '"/>' +
      '<rect x="628" y="78" width="92" height="92" fill="' + fg + '" opacity="0.28"/>' +
      '<rect x="520" y="186" width="92" height="92" fill="' + fg + '" opacity="0.18"/>' +
      '<rect x="628" y="186" width="92" height="92" fill="' + accent + '" opacity="0.55"/></g>';
  } else if (variant === 'bars') {
    shape = '<g opacity="0.92">' +
      '<rect x="540" y="92" width="34" height="330" fill="' + accent + '"/>' +
      '<rect x="596" y="150" width="34" height="272" fill="' + fg + '" opacity="0.3"/>' +
      '<rect x="652" y="118" width="34" height="304" fill="' + accent + '" opacity="0.55"/>' +
      '<rect x="708" y="210" width="34" height="212" fill="' + fg + '" opacity="0.22"/></g>';
  } else {
    shape = '<g opacity="0.9">' +
      '<circle cx="640" cy="170" r="102" fill="' + accent + '"/>' +
      '<rect x="540" y="300" width="220" height="26" fill="' + fg + '" opacity="0.32"/>' +
      '<rect x="540" y="340" width="160" height="26" fill="' + accent + '" opacity="0.65"/></g>';
  }
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600">' +
    '<rect width="800" height="600" fill="' + bg + '"/>' +
    '<rect x="0" y="0" width="18" height="600" fill="' + accent + '"/>' +
    shape +
    '<text x="56" y="94" font-family="Helvetica,Arial,sans-serif" font-size="17" letter-spacing="4" fill="' + accent + '">' + xml(eyebrow) + '</text>' +
    '<text x="56" y="300" font-family="Helvetica,Arial,sans-serif" font-size="86" font-weight="700" letter-spacing="-2" fill="' + fg + '">' + xml(title) + '</text>' +
    '<text x="56" y="352" font-family="Helvetica,Arial,sans-serif" font-size="25" letter-spacing="1" fill="' + fg + '" opacity="0.72">' + xml(subtitle) + '</text>' +
    '<line x1="56" y1="500" x2="250" y2="500" stroke="' + accent + '" stroke-width="3"/>' +
    '<text x="56" y="548" font-family="Helvetica,Arial,sans-serif" font-size="16" letter-spacing="3" fill="' + fg + '" opacity="0.62">SELECTED WORK / SHEN ZHIXIA</text>' +
  '</svg>';
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

window.ResumeSamples = {
  sidebar: {
    fullname: '周明远',
    age: '25',
    politicalStatus: '中共党员',
    phone: '138 0013 8000',
    email: 'zhoumingyuan@outlook.com',
    jobIntention: '前端开发工程师',
    address: '杭州市西湖区',
    website: 'https://github.com/zhoumingyuan',
    avatar: 'data:image/jpeg;base64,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',
    education: [
      {
        start: '2021-09',
        end: '2025-06',
        school: '浙江大学',
        major: '计算机科学与技术（本科）',
        courses: '数据结构、操作系统、计算机网络、数据库系统、软件工程'
      }
    ],
    experience: [
      {
        start: '2025-06',
        end: '2025-11',
        company: '杭州云梯科技',
        position: '前端开发实习生',
        description: '参与商家后台中台改版，用 Vue 3 + TypeScript 把订单中心从旧 jQuery 迁到组件化，封装表格、筛选和弹窗 20 多个公共组件。接入 ECharts 做数据看板，首屏加载从 2.8s 降到 1.1s；沉淀一份组件规范文档，转正答辩后被团队采用。'
      },
      {
        start: '2024-07',
        end: '2024-09',
        company: '上海澄明信息',
        position: '前端开发实习生',
        description: '负责官网与活动落地页，用 React + Vite 搭建，抽离动画与表单校验两个 Hook 复用。把图片按需懒加载并 WebP 化，Lighthouse 性能分从 68 提到 92。'
      }
    ],
    projects: [
      {
        name: '简历工坊',
        start: '2025-01',
        end: '2025-04',
        role: '个人项目',
        description: '纯前端多模板简历生成器，用 Vue 3 + Tailwind 实现，支持实时预览、PDF 导出与本地保存；用 IndexedDB 做草稿持久化，断网也不丢数据。'
      },
      {
        name: '校园二手书小程序 Web 后台',
        start: '2024-09',
        end: '2024-12',
        role: '课程项目 · 前端负责',
        description: '与后端同学合作，负责管理端页面的路由、权限与商品上下架流程，用 Axios 拦截器统一处理鉴权和错误提示。'
      },
      {
        name: '实验室设备借用系统前端',
        start: '2024-03',
        end: '2024-05',
        role: '课程项目 · 组长',
        description: '三人小组，负责设备台账和借用申请的页面与状态流转，封装表格分页与表单校验，答辩被选为班级示范项目。'
      }
    ],
    campus: [
      {
        name: '校计算机学院学生会 宣传部部长',
        start: '2022-09',
        end: '2023-06',
        role: '宣传部部长',
        description: '负责学院公众号视觉与活动海报，组织过 4 场新生分享会，累计 200+ 人次。'
      }
    ],
    papers: [],
    patents: [],
    copyrights: [
      {
        name: '简历工坊 V1.0',
        number: '2025SR1187654',
        date: '2025-05'
      }
    ],
    skills: 'Vue, React, TypeScript, JavaScript, HTML/CSS, Vite, Webpack, Node.js, Git, Tailwind',
    honors: '校级一等奖学金（2023、2024）\n全国大学生计算机设计大赛 省一等奖（2024）\n校 ACM 新生赛 一等奖（2022）\n蓝桥杯 Web 应用开发 省二等奖（2023）\n校优秀学生干部（2023）',
    certificates: '大学英语六级（CET-6）\n计算机技术与软件专业技术资格（前端，2024）\n普通话二级甲等',
    selfIntro: '喜欢把界面打磨到顺手：写组件先想清楚边界状态，做性能优化会先用 Lighthouse 定位再动手。习惯把常用封装沉淀成自己的小工具库，团队协作时优先保证代码可读和可维护。'
  },
  single: {
    fullname: '周明远',
    age: '25',
    politicalStatus: '中共党员',
    phone: '138 0013 8000',
    email: 'zhoumingyuan@outlook.com',
    jobIntention: '前端开发工程师',
    address: '杭州市西湖区',
    website: 'https://github.com/zhoumingyuan',
    avatar: 'data:image/jpeg;base64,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',
    education: [
      {
        start: '2021-09',
        end: '2025-06',
        school: '浙江大学',
        major: '计算机科学与技术（本科）',
        courses: '数据结构、操作系统、计算机网络、数据库系统、软件工程'
      }
    ],
    experience: [
      {
        start: '2025-06',
        end: '2025-11',
        company: '杭州云梯科技',
        position: '前端开发实习生',
        description: '参与商家后台中台改版，用 Vue 3 + TypeScript 把订单中心迁到组件化，封装表格、筛选和弹窗 20 多个公共组件。接入 ECharts 做数据看板，首屏加载从 2.8s 降到 1.1s；沉淀一份组件规范文档，被团队采用。'
      }
    ],
    projects: [
      {
        name: '简历工坊',
        start: '2025-01',
        end: '2025-04',
        role: '个人项目',
        description: '纯前端多模板简历生成器，用 Vue 3 + Tailwind 实现，支持实时预览、PDF 导出与本地保存；用 IndexedDB 做草稿持久化，断网也不丢数据。'
      }
    ],
    campus: [
      {
        name: '校计算机学院学生会 宣传部部长',
        start: '2022-09',
        end: '2023-06',
        role: '宣传部部长',
        description: '负责学院公众号视觉与活动海报，组织过 4 场新生分享会，累计 200+ 人次。'
      }
    ],
    papers: [],
    patents: [],
    copyrights: [
      {
        name: '简历工坊 V1.0',
        number: '2025SR1187654',
        date: '2025-05'
      }
    ],
    skills: 'Vue, React, TypeScript, JavaScript, HTML/CSS, Vite, Webpack, Node.js, Git, Tailwind',
    honors: '校级一等奖学金（2023、2024）\n全国大学生计算机设计大赛 省一等奖（2024）\n蓝桥杯 Web 应用开发 省二等奖（2023）\n校优秀学生干部（2023）',
    certificates: '大学英语六级（CET-6）\n计算机技术与软件专业技术资格（前端，2024）\n普通话二级甲等',
    selfIntro: '喜欢把界面打磨到顺手，写组件先想清楚边界状态；做性能优化会先用 Lighthouse 定位再动手，团队协作时优先保证可读和可维护。'
  },
  academic: {
    fullname: '陈知远',
    age: '29',
    politicalStatus: '',
    phone: '186 1092 7700',
    email: 'chenzhiyuan@ia.ac.cn',
    jobIntention: '计算机视觉 · 助理研究员 / 博士后',
    address: '北京市海淀区',
    website: 'https://scholar.google.com/citations?user=chenzhiyuan',
    education: [
      {
        start: '2019-09',
        end: '2023-06',
        school: '清华大学',
        major: '计算机科学与技术（博士）',
        courses: '多模态医学影像分析、弱监督分割、医学图像配准、统计学习'
      },
      {
        start: '2015-09',
        end: '2019-06',
        school: '浙江大学',
        major: '软件工程（本科）',
        courses: '数据结构、机器学习、数字图像处理、概率统计'
      }
    ],
    experience: [
      {
        start: '2023-07',
        end: '至今',
        company: '中国科学院自动化研究所',
        position: '助理研究员',
        description: '负责多模态医学影像分割课题，主导 3 项院内基金；搭建 12 万例标注数据管线，把标注周期从 6 周压到 9 天。与协和医院放射科合作，模型在肺结节检出任务上敏感度 94.2%，已进入临床试用。'
      },
      {
        start: '2021-09',
        end: '2023-06',
        company: '清华大学计算机系',
        position: '研究助理（博士期间）',
        description: '参与国家自然科学基金重点项目，负责弱监督语义分割分支；设计跨尺度伪标签校正方法，在 4 个公开数据集上 mIoU 平均提升 3.8 个点。'
      }
    ],
    projects: [
      {
        name: '多模态肺结节分割与随访系统',
        start: '2023-09',
        end: '2025-06',
        role: '课题负责人',
        description: '融合 CT、病理与电子病历三模态，设计缺失模态鲁棒训练策略；系统在 3 家医院部署，累计服务 2.1 万例随访。'
      },
      {
        name: '弱监督医学图像开源工具箱',
        start: '2022-03',
        end: '2024-12',
        role: '发起人 · 主要维护者',
        description: '面向 scribble / point 标注的统一切割框架，支持 6 类弱标签与 9 种网络结构；GitHub 1.8k stars，被 12 篇论文引用。'
      }
    ],
    campus: [
      {
        name: '清华大学《机器学习》课程助教',
        start: '2020-09',
        end: '2022-06',
        role: '助教',
        description: '连续 4 学期负责 120 人课堂的作业设计与答疑，独立讲授 6 次习题课；参与编写课程实验手册第 3 版。'
      },
      {
        name: 'MICCAI / CVPR 审稿人',
        start: '2022-01',
        end: '至今',
        role: '审稿人',
        description: '累计审稿 18 篇，连续两年获 MICCAI 杰出审稿人提名。'
      }
    ],
    papers: [
      {
        title: 'Cross-Scale Pseudo-Label Correction for Weakly Supervised Medical Image Segmentation',
        journal: 'IEEE Transactions on Medical Imaging',
        date: '2025-03',
        authorOrder: '第一作者',
        indexType: 'SCI Q1 · CCF-B',
        doi: 'https://doi.org/10.1109/TMI.2025.0001'
      },
      {
        title: 'Missing-Modality Robust Learning for Lung Nodule Follow-Up',
        journal: 'MICCAI 2024',
        date: '2024-10',
        authorOrder: '第一作者',
        indexType: 'CCF-B 会议',
        doi: 'https://doi.org/10.1007/978-3-031-00000-0_12'
      },
      {
        title: 'Scribble-Supervised Segmentation with Uncertainty-Aware Consistency',
        journal: 'CVPR 2023',
        date: '2023-06',
        authorOrder: '共同第一作者',
        indexType: 'CCF-A 会议',
        doi: 'https://doi.org/10.1109/CVPR.2023.00123'
      },
      {
        title: 'A Benchmark for Multi-Modal Medical Image Registration',
        journal: 'NeurIPS 2022 Datasets & Benchmarks',
        date: '2022-11',
        authorOrder: '第二作者',
        indexType: 'CCF-A 会议'
      }
    ],
    patents: [
      {
        name: '一种基于缺失模态补全的肺结节分割方法',
        number: 'CN202410123456.7',
        date: '2024-08',
        type: '发明专利',
        status: '实质审查',
        inventorOrder: '第一发明人'
      },
      {
        name: '弱监督医学图像标注与训练一体化装置',
        number: 'CN202320987654.1',
        date: '2023-05',
        type: '实用新型',
        status: '已授权',
        inventorOrder: '第二发明人'
      }
    ],
    copyrights: [
      {
        name: '弱监督医学图像分割工具箱 V1.0',
        number: '2024SR0456789',
        date: '2024-04'
      }
    ],
    skills: 'Python, PyTorch, MONAI, ITK, OpenCV, NumPy, Pandas, LaTeX, Git, Docker, Linux, 医学影像配准',
    honors: '国家奖学金（2022）\n清华大学优秀博士论文（2023）\nMICCAI 杰出审稿人提名（2022、2023）\n中国图象图形学学会优秀学生论文（2022）',
    certificates: '大学英语六级（CET-6，621）\n全国计算机等级考试三级（数据库技术）\n高校教师资格证（高等教育学）',
    selfIntro: '研究方向是多模态医学影像的弱监督学习，关注标注成本高、模态缺失这两类真实临床约束。做课题的习惯是先跑通数据与评价口径，再动模型；代码与实验记录全部开源，方便合作者复现。'
  },
  executive: {
    fullname: '林致远',
    age: '38',
    politicalStatus: '中共党员',
    phone: '139 1188 6600',
    email: 'linzhiyuan@retailgroup.com',
    jobIntention: '首席运营官 / 运营副总裁',
    address: '上海市浦东新区',
    website: 'https://www.linkedin.com/in/linzhiyuan',
    education: [
      {
        start: '2010-09',
        end: '2012-06',
        school: '中欧国际工商学院',
        major: '工商管理硕士（MBA）',
        courses: '战略管理、运营管理、组织行为学；交换：IESE Business School'
      },
      {
        start: '2002-09',
        end: '2006-06',
        school: '上海交通大学',
        major: '工业工程（本科）',
        courses: '生产计划、质量管理、运筹学、供应链管理'
      }
    ],
    experience: [
      {
        start: '2019-04',
        end: '至今',
        company: '某全国连锁零售集团',
        position: '首席运营官（COO）',
        description: '统管全国 1,200 家门店与 3 个区域仓，负责 P&L、门店扩张与供应链。推动门店分级运营模型，把坪效后 20% 的门店 18 个月内关停并转，整体坪效提升 23%；牵头仓配一体化改造，履约成本下降 11%，缺货率从 8.6% 降到 3.9%。'
      },
      {
        start: '2014-03',
        end: '2019-03',
        company: '某国际快消品牌中国区',
        position: '运营总监',
        description: '负责华东、华中 6 省的分销与重点客户，管理 260 人团队与 12 亿年营收。重建经销商准入与分级体系，把活跃经销商从 480 家精简到 310 家，单店产出提升 34%；主导 S&OP 月度机制，库存周转从 62 天降到 41 天。'
      },
      {
        start: '2008-07',
        end: '2014-02',
        company: '某战略咨询公司',
        position: '项目经理',
        description: '服务零售与消费品客户，交付 14 个运营改善项目；其中某区域超市连锁的品类优化项目，帮助客户 12 个月内毛利率提升 2.4 个百分点。'
      }
    ],
    projects: [
      {
        name: '全国门店分级运营体系',
        start: '2020-06',
        end: '2022-12',
        role: '项目发起人 · 总负责',
        description: '建立选址、坪效、客流、履约四维评分模型，把 1,200 家门店分为 A/B/C 三档并匹配不同投入策略；C 档门店改造后平均坪效提升 19%。'
      },
      {
        name: '区域仓配一体化改造',
        start: '2021-03',
        end: '2023-09',
        role: '项目总负责',
        description: '整合 7 个城市仓为 3 个区域中心仓，重构干线班次与门店补货算法；履约成本下降 11%，次日达覆盖率从 72% 提升到 94%。'
      }
    ],
    campus: [
      {
        name: '中欧 MBA 运营管理俱乐部',
        start: '2011-09',
        end: '2012-06',
        role: '主席',
        description: '组织 8 场供应链主题分享与 2 次企业参访，参与人数累计 600+。'
      }
    ],
    papers: [],
    patents: [],
    copyrights: [],
    skills: 'P&L 管理, 战略规划, 供应链, 门店运营, S&OP, 组织设计, 数据分析, 变革管理, 跨区域团队管理, 英文商务谈判',
    honors: '集团年度最佳管理者（2022）\n中国连锁经营协会运营创新奖（2021）\n中欧 MBA 优秀毕业生（2012）',
    certificates: '六西格玛黑带（2016）\nPMP 项目管理专业人士（2013）\n高级经济师（2019）',
    selfIntro: '15 年零售与快消运营，管过 1,200 家门店、30 亿盘子和 1,000 人团队。擅长把模糊的增长目标拆成门店、品类、履约三段可执行的指标；遇到问题先看数据口径和一线现场，再谈组织与流程。'
  },
  skilled: {
    fullname: '王建国',
    age: '42',
    politicalStatus: '群众',
    phone: '136 8800 4521',
    email: 'wangjianguo.work@163.com',
    jobIntention: '高级电工 / 设备维修技师',
    address: '成都市龙泉驿区',
    website: '',
    education: [
      {
        start: '2000-09',
        end: '2003-06',
        school: '成都机电工程学校',
        major: '机电一体化（中专）',
        courses: '电工基础、电气控制、PLC、机械制图、液压气动'
      }
    ],
    experience: [
      {
        start: '2015-03',
        end: '至今',
        company: '成都某汽车零部件有限公司',
        position: '设备维修班长',
        description: '带 6 人班组负责 3 条冲压线与 2 条焊装线的电气维护。主导冲压线 PLC 程序改造，把换模调试从 45 分钟压到 18 分钟；建立设备点检与备件台账，年度非计划停机从 126 小时降到 41 小时。'
      },
      {
        start: '2008-05',
        end: '2015-02',
        company: '成都某食品机械厂',
        position: '维修电工',
        description: '负责灌装线、包装线的日常检修与技改；独立完成 12 台老旧设备的变频改造，单台节电约 18%；带 3 名学徒完成低压电工取证。'
      },
      {
        start: '2003-07',
        end: '2008-04',
        company: '成都某物业公司',
        position: '维修电工',
        description: '负责 3 个住宅小区的配电、水泵与消防设备巡检；处理业主报修累计 2,000 余次，零安全事故。'
      }
    ],
    projects: [
      {
        name: '冲压线电气系统改造',
        start: '2022-03',
        end: '2023-08',
        role: '现场负责人',
        description: '把 2 台老式继电器控制柜改为 PLC + 触摸屏控制，保留手动应急回路；改造后故障率下降 62%，备件成本每年节省约 8 万元。'
      },
      {
        name: '空压站节能改造',
        start: '2020-06',
        end: '2021-05',
        role: '电气负责',
        description: '加装变频器与压力闭环控制，按用气峰谷自动切机；空压站年耗电从 96 万度降到 71 万度。'
      }
    ],
    campus: [],
    papers: [],
    patents: [],
    copyrights: [],
    skills: '低压电气维修, 高压设备巡检, PLC（西门子 S7-200/1200）, 变频器调试, 液压气动, 电气识图, 二次回路, 焊工, 设备点检, 备件管理',
    honors: '成都市职工技能大赛电工组二等奖（2023）\n公司年度优秀员工（2019、2021、2024）\n龙泉驿区技术能手（2022）',
    certificates: '低压电工作业证（安监局，复审有效）\n高压电工作业证\n熔化焊接与热切割作业证\n特种设备作业人员证（叉车）\nISO 9001 内审员',
    selfIntro: '12 年工厂设备维护，熟悉冲压、焊装、灌装线的电气与液压故障排查。习惯先断电挂牌、再按图纸分段测量；修完必做点检记录和备件消耗复盘，尽量把突发故障变成计划检修。'
  },
  portfolio: {
    fullname: '沈知夏',
    age: '28',
    politicalStatus: '',
    phone: '137 8890 2210',
    email: 'zhixia.shen@hey.com',
    jobIntention: '视觉设计师 / 品牌与数字体验',
    address: '上海市静安区',
    website: 'https://www.behance.net/shenzhixia',
    education: [
      {
        start: '2015-09',
        end: '2019-06',
        school: '中国美术学院',
        major: '视觉传达设计（本科）',
        courses: '品牌设计、字体排印、信息设计、动态图形、用户研究'
      }
    ],
    experience: [
      {
        start: '2022-04',
        end: '至今',
        company: '上海某品牌咨询公司',
        position: '资深视觉设计师',
        description: '带 3 人小组服务餐饮、消费与文旅客户，主导 9 个品牌项目；把策略、字体、色彩与门店物料收进同一套规范，客户复购率 70%。'
      }
    ],
    projects: [
      {
        name: 'HUSH 咖啡品牌视觉重塑',
        start: '2024-03',
        end: '2024-09',
        role: '品牌视觉负责人',
        description: '把老咖啡馆从 3 家店做成区域连锁：重做标志、菜单与门店导视，新店首月客流提升 32%。',
        images: [
          {
            src: portfolioPoster('HUSH / 2024', 'HUSH', 'COFFEE IDENTITY', '#123B32', '#F5E9D7', '#E4572E', 'circle'),
            caption: '品牌标志与主色系统'
          },
          {
            src: portfolioPoster('HUSH / 2024', 'MENU', 'EDITORIAL SYSTEM', '#F2E8D8', '#1C1B19', '#C4472C', 'grid'),
            caption: '菜单与包装延展'
          }
        ],
        links: [
          { label: 'Behance 项目页', url: 'https://www.behance.net/gallery/184000001/HUSH-Coffee' },
          { label: '品牌站点', url: 'https://hush-coffee.example.com' }
        ]
      },
      {
        name: '城市漫游 App 视觉系统',
        start: '2023-05',
        end: '2023-12',
        role: '视觉主设计',
        description: '为日活 40 万的 citywalk App 重做首页与地图信息层级，核心路径点击率提升 21%。',
        images: [
          {
            src: portfolioPoster('CITYWALK / 2023', 'WANDER', 'DIGITAL EXPERIENCE', '#F3EDE3', '#171614', '#4E6A5C', 'bars'),
            caption: '首页与地图卡片'
          },
          {
            src: portfolioPoster('CITYWALK / 2023', 'ROUTE 02', 'MOTION & UI KIT', '#1C1B19', '#F3EDE3', '#E4572E', 'type'),
            caption: '动效与组件规范'
          }
        ],
        links: [
          { label: '项目主页', url: 'https://www.behance.net/gallery/172000002/Wander-App' }
        ]
      }
    ],
    campus: [],
    papers: [],
    patents: [],
    copyrights: [],
    skills: '品牌策略, 视觉识别, 字体排印, 信息设计, 包装设计, Figma, Adobe Illustrator, After Effects, Blender',
    honors: 'GDC 设计奖 品牌类铜奖（2024）\n站酷年度推荐设计师（2023）',
    certificates: 'Adobe 认证视觉设计师（2021）\n雅思 7.0（2018）',
    selfIntro: '做品牌先找清楚“为什么”，再决定长什么样。习惯把策略、字体、色彩、影像和门店物料放在同一套系统里验证；交付时不只给图，也给可复用的规范与落地清单。'
  }
};

window.ResumeSamples.academic.avatar = window.ResumeSamples.sidebar.avatar;
window.ResumeSamples.executive.avatar = window.ResumeSamples.sidebar.avatar;
window.ResumeSamples.skilled.avatar = window.ResumeSamples.sidebar.avatar;
window.ResumeSamples.portfolio.avatar = window.ResumeSamples.sidebar.avatar;
