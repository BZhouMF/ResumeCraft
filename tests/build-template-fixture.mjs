// 生成「模板测试稿 28 份」并同步定位夹具里的同名 28 份。
// 短稿 = js/sample-data.js 的展示样稿（按模板版式选侧栏/单栏变体，与新建/切换弹窗封面同源）；
// 长稿 = 同一个人物的加厚版，用于覆盖多页分页、续页与补充信息。
// 另外追加 3 份「特殊提示稿」，只写入工作台测试稿，不进入定位夹具：
// 日期重复/倒置/重叠、七类超长文本、日期格式兼容与本地头像导入提示。
// 每份稿件补 display.sections 默认全显示，导入后投递显示的七项可选板块均勾选。
// 28 份模板稿再按稿件分配最新功能：技能详情、语言能力、证书详情、论文引用/分区/IF/
// 通讯作者、学术主页、管理幅度、科研基金/会议、教育 GPA/排名/成绩与学习形式/双学位/辅修、
// 项目链接、应届模式、岗位对照、页面目标、栏目顺序、模板变体、强调色/字号、求职期望、
// 籍贯/出生年月/民族与投递显示开关。
// 头像统一用样稿里的证件照内嵌 data URL，避免 file:// 下 canvas 污染。
// 运行：node tests/build-template-fixture.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const sampleOut = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-28份.json');
const locatorOut = join(testsDir, 'fixtures', 'locator-workspace.json');

// 浏览器脚本用 vm 取数据，不引入 DOM（清单末尾会 document.write 加载模板文件，这里给个空壳跳过）
const sandbox = { window: {}, document: { getElementsByTagName: () => [], write: () => {} } };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(projectRoot, 'js', 'sample-data.js'), 'utf8'), sandbox);
vm.runInContext(readFileSync(join(projectRoot, 'Resume_Template', 'template-manifest.js'), 'utf8'), sandbox);
const samples = sandbox.window.ResumeSamples;
const registry = sandbox.window.templateRegistry;
const SIDEBAR_IDS = new Set(['1', '3', '4', '7', '8', '12', '13']);
const SAMPLE_BY_TEMPLATE = { 11: 'academic', 12: 'executive', 13: 'skilled', 14: 'portfolio' };

// 长稿：与短稿同一个人，履历更满（转正经历、远程实习、四个项目、论文/专利/两项软著）
const LONG = {
  fullname: '周明远',
  age: '25',
  politicalStatus: '中共党员',
  phone: '138 0013 8000',
  email: 'zhoumingyuan@outlook.com',
  jobIntention: '前端开发工程师',
  address: '杭州市西湖区',
  website: 'https://github.com/zhoumingyuan',
  avatar: samples.sidebar.avatar,
  education: [
    {
      start: '2021-09',
      end: '2025-06',
      school: '浙江大学',
      major: '计算机科学与技术（本科）',
      courses: '数据结构、操作系统、计算机网络、数据库系统、软件工程'
    },
    {
      start: '2023-07',
      end: '2023-08',
      school: '新加坡国立大学',
      major: '暑期学校 · Web 工程与人机交互',
      courses: '交互设计、Web 性能工程、数据可视化'
    }
  ],
  experience: [
    {
      start: '2025-11',
      end: '至今',
      company: '杭州云梯科技',
      position: '前端开发工程师 · 商家中台',
      description: '负责订单与营销两个模块的前端。把 12 个业务页面迁到统一的表单/表格协议层，新增一个业务页从 3 天缩到 1 天；推动构建从 Webpack 换成 Vite，冷启动 42s 降到 4s，热更新稳定在 200ms 内。落地前端埋点与错误监控，线上白屏的定位时间从半天缩短到 20 分钟。带 2 名实习生做需求评审与代码走查，兼任组内组件规范评审人。'
    },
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
    },
    {
      start: '2023-07',
      end: '2023-12',
      company: '杭州鲸落网络',
      position: '前端开发实习生 · 远程',
      description: '独立负责小程序配套 H5 的活动页与会员中心，用 Taro 一套代码同时出小程序与 H5。做了骨架屏与接口预请求，弱网首屏可交互时间从 4.2s 降到 1.9s；沉淀 6 套活动页模板，运营自助配置不再排前端工时。'
    }
  ],
  projects: [
    {
      name: '简历工坊',
      start: '2025-01',
      end: '2025-04',
      role: '个人项目',
      description: '纯前端多模板简历生成器，用 Vue 3 + Tailwind 实现，支持实时预览、自动分页、PDF 导出与本地草稿。排版引擎与模板视觉分离：模板只声明槽位与样式，长内容由引擎按真实 DOM 测量分页，避免裁切；用 IndexedDB 持久化草稿，断网也不丢数据。上线后被学院就业中心推荐，累计生成简历 3000 多份。'
    },
    {
      name: '校园二手书小程序 Web 后台',
      start: '2024-09',
      end: '2024-12',
      role: '课程项目 · 前端负责',
      description: '与后端同学合作，负责管理端页面的路由、权限与商品上下架流程，用 Axios 拦截器统一处理鉴权和错误提示。补了一层请求缓存与列表虚拟滚动，两千条商品的操作不再卡顿。'
    },
    {
      name: '低代码活动页搭建平台',
      start: '2024-10',
      end: '2025-01',
      role: '实验室项目 · 前端负责人',
      description: '面向学院活动的拖拽搭建平台，负责画布、组件协议与撤销重做。用 JSON Schema 描述组件属性，渲染层与编辑层解耦；撤销重做基于命令栈，支持 50 步回退；产物导出为静态 HTML，活动页平均搭建时间从 2 天降到 2 小时。'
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
    },
    {
      name: '校 ACM 集训队 队员',
      start: '2021-10',
      end: '2022-06',
      role: '队员',
      description: '每周两次训练与题解分享，整理队内 Web 方向入门讲义，带过 6 名新队员。'
    }
  ],
  papers: [
    {
      title: '面向弱网环境的 Web 首屏资源调度策略',
      journal: '计算机应用与软件',
      date: '2025-08',
      authorOrder: '第二作者',
      indexType: '科技核心',
      doi: '10.3969/j.issn.1000-386x.2025.08.012'
    }
  ],
  patents: [
    {
      name: '一种简历版式的自动分页与续页方法',
      number: 'CN202510234567.8',
      date: '2025-04',
      type: '发明',
      status: '实审',
      inventorOrder: '第二发明人'
    }
  ],
  copyrights: [
    { name: '简历工坊 V1.0', number: '2025SR1187654', date: '2025-05' },
    { name: '简历工坊 V2.0', number: '2025SR1678902', date: '2025-09' }
  ],
  skills: 'Vue, React, TypeScript, JavaScript, HTML/CSS, Vite, Webpack, Node.js, Tailwind, ECharts, Taro, Vitest, Playwright, Git',
  honors: [
    '校级一等奖学金（2023、2024）',
    '全国大学生计算机设计大赛 省一等奖（2024）',
    '校 ACM 新生赛 一等奖（2022）',
    '蓝桥杯 Web 应用开发 省二等奖（2023）',
    '校优秀学生干部（2023）',
    '校优秀毕业生（2025）',
    '云梯科技实习之星（2025）',
    '院级科技创新先进个人（2024）'
  ].join('\n'),
  certificates: [
    '大学英语六级（CET-6）',
    '计算机技术与软件专业技术资格（前端，2024）',
    '软件设计师（软考中级，2024）',
    '普通话二级甲等',
    '阿里云 ACA 云计算认证（2024）'
  ].join('\n'),
  qualifications: [
    {
      name: '软件设计师（软考中级）',
      title: '中级',
      number: '2024RJ003812',
      issuer: '工信部教育与考试中心',
      validFrom: '2024-06',
      validUntil: '',
      permanent: true,
      scope: 'Web 前端开发与软件设计'
    }
  ],
  selfIntro: '喜欢把界面打磨到顺手：写组件先想清楚边界状态，做性能优化会先用 Lighthouse 和 Performance 面板定位再动手。习惯把常用封装沉淀成自己的小工具库，也愿意写文档把踩过的坑讲清楚。团队协作时优先保证代码可读和可维护，遇到方案分歧先把数据和约束摆出来再决定。'
};

// 学术 / 高管 / 技能三套新模板的长稿：在对应样稿上加厚，保持人物与场景一致
const LONG_BY_TEMPLATE = {};
LONG_BY_TEMPLATE['11'] = JSON.parse(JSON.stringify(samples.academic));
LONG_BY_TEMPLATE['11'].qualifications = [{
  name: '高校教师资格证',
  title: '讲师',
  number: '2023JS00871',
  issuer: '教育部',
  validFrom: '2023-09',
  validUntil: '',
  permanent: true,
  scope: '高等教育（计算机）'
}];
LONG_BY_TEMPLATE['11'].papers.push(
  {
    title: 'Uncertainty-Guided Annotation for 3D Medical Segmentation',
    journal: 'Medical Image Analysis',
    date: '2024-04',
    authorOrder: '第一作者',
    indexType: 'SCI Q1',
    doi: 'https://doi.org/10.1016/j.media.2024.103456'
  },
  {
    title: 'Towards Clinical Deployment of Weakly Supervised Nodule Detection',
    journal: 'MICCAI 2023',
    date: '2023-10',
    authorOrder: '第一作者',
    indexType: 'CCF-B 会议',
    doi: 'https://doi.org/10.1007/978-3-031-00000-0_34'
  }
);
LONG_BY_TEMPLATE['11'].patents.push({
  name: '一种多模态医学影像配准与融合方法',
  number: 'CN202510987654.3',
  date: '2025-02',
  type: '发明专利',
  status: '已授权',
  inventorOrder: '第一发明人'
});
LONG_BY_TEMPLATE['11'].projects.push({
  name: '跨医院多模态影像联邦学习平台',
  start: '2024-01',
  end: '2025-09',
  role: '技术负责人',
  description: '在不共享原始影像的前提下，联合 5 家医院训练分割模型；设计梯度压缩与差分隐私方案，通信量下降 72%，模型 Dice 仅下降 0.8 个点。'
});
LONG_BY_TEMPLATE['11'].campus.push({
  name: '中国图象图形学学会 医学影像专委会',
  start: '2024-01',
  end: '至今',
  role: '青年委员',
  description: '参与年度学术会议的组织与审稿，负责医学影像分论坛的日程与青年学者邀请。'
});

LONG_BY_TEMPLATE['12'] = JSON.parse(JSON.stringify(samples.executive));
LONG_BY_TEMPLATE['12'].qualifications = [{
  name: '高级经济师',
  title: '高级',
  number: '2021JJ00452',
  issuer: '上海市人社局',
  validFrom: '2021-12',
  validUntil: '',
  permanent: true,
  scope: '工商管理'
}];
LONG_BY_TEMPLATE['12'].experience.push({
  start: '2006-07',
  end: '2008-06',
  company: '某区域连锁超市',
  position: '区域运营经理',
  description: '负责 38 家门店的日常运营与损耗管理，带 12 名店长；推行生鲜日报与损耗预警，区域损耗率从 4.1% 降到 2.7%，年度利润提升 1,800 万元。'
});
LONG_BY_TEMPLATE['12'].experience.push({
  start: '2004-07',
  end: '2006-06',
  company: '某连锁超市',
  position: '门店店长',
  description: '负责 1 家 2,400 平米卖场的全盘经营，带 45 人团队；重做动线与堆头陈列，开业 12 个月销售额提升 28%，人效提升 15%。'
});
LONG_BY_TEMPLATE['12'].experience.push({
  start: '2002-07',
  end: '2004-06',
  company: '某第三方物流公司',
  position: '运营专员',
  description: '负责华东区域 26 条配送线路的排班与成本核算；用 Excel 重建线路成本模型，单均配送成本下降 9%，准点率从 88% 提升到 96%。'
});
LONG_BY_TEMPLATE['12'].projects.push({
  name: '品类结构与定价优化',
  start: '2017-03',
  end: '2018-12',
  role: '项目负责人',
  description: '基于 18 个月 POS 数据重做品类角色与价格带，淘汰 1,100 个低效 SKU，引入 320 个高潜新品；品类毛利率提升 2.1 个百分点，库存周转加快 9 天。'
});
LONG_BY_TEMPLATE['12'].projects.push({
  name: '自有品牌孵化',
  start: '2016-01',
  end: '2017-06',
  role: '项目发起人',
  description: '从 0 搭建自有品牌选品、代工与质检流程，首批 18 个 SKU 覆盖纸品、粮油与零食；上市 12 个月贡献毛利 4,200 万元，复购率高于同品类 12%。'
});
LONG_BY_TEMPLATE['12'].projects.push({
  name: '门店数字化巡检',
  start: '2023-01',
  end: '2024-06',
  role: '项目总负责',
  description: '把陈列、效期、卫生三类巡检搬到移动端，照片留痕与问题闭环；巡检覆盖率从 61% 提升到 98%，问题平均关闭时间从 5.2 天降到 1.4 天。'
});
LONG_BY_TEMPLATE['12'].honors += '\n上海市商业联合会 运营管理先进个人（2018）';

LONG_BY_TEMPLATE['13'] = JSON.parse(JSON.stringify(samples.skilled));
LONG_BY_TEMPLATE['13'].qualifications = [{
  name: '特种作业操作证（低压电工作业）',
  title: '高级技师',
  number: 'T510100202300118',
  issuer: '成都市应急管理局',
  validFrom: '2023-04',
  validUntil: '2029-04',
  permanent: false,
  scope: '低压电气维修与设备调试'
}];
LONG_BY_TEMPLATE['13'].experience[1].end = '2012-02';
LONG_BY_TEMPLATE['13'].experience.push({
  start: '2012-03',
  end: '2015-02',
  company: '成都某包装材料有限公司',
  position: '电气维修技师',
  description: '负责 2 条瓦楞纸板线与 1 条印刷线的电气维护；把主传动直流调速改为变频控制，断纸率下降 35%；建立电机绝缘与温升台账，提前更换 7 台隐患电机。'
});
LONG_BY_TEMPLATE['13'].experience.push({
  start: '2001-07',
  end: '2003-06',
  company: '成都某机电设备维修部',
  position: '实习电工',
  description: '跟随师傅参与水泵、行车与配电柜检修，独立完成控制箱二次接线与绝缘测试；两年间累计出勤 420 次，未发生一起人身或设备事故。'
});
LONG_BY_TEMPLATE['13'].projects.push({
  name: '焊装线机器人工作站电气集成',
  start: '2018-09',
  end: '2019-12',
  role: '电气负责',
  description: '完成 6 台焊接机器人的供电、接地与安全回路，配置双通道急停与光栅联锁；工作站通过客户验收，连续 3 年零安全事故。'
});
LONG_BY_TEMPLATE['13'].projects.push({
  name: '设备点检数字化',
  start: '2016-03',
  end: '2017-08',
  role: '现场推进',
  description: '把纸质点检表改成扫码打卡，异常自动推送到维修群；点检漏项从每月 23 项降到 2 项，备件月结时间从 3 天缩到半天。'
});
LONG_BY_TEMPLATE['13'].projects.push({
  name: '空压机余热回收',
  start: '2024-03',
  end: '2025-05',
  role: '电气负责',
  description: '回收空压机余热用于车间热水，加装换热与温控回路；年节省天然气费用约 11 万元，投资回收期 1.6 年。'
});
LONG_BY_TEMPLATE['13'].experience.sort((a, b) => String(b.start).localeCompare(String(a.start)));
LONG_BY_TEMPLATE['13'].certificates += '\n建（构）筑物消防员（初级）';
LONG_BY_TEMPLATE['13'].honors += '\n成都市龙泉驿区 首席技师（2024）';

LONG_BY_TEMPLATE['14'] = JSON.parse(JSON.stringify(samples.portfolio));
LONG_BY_TEMPLATE['14'].qualifications = [{
  name: 'Adobe Certified Professional',
  title: '视觉设计',
  number: 'ACP-2021-00872',
  issuer: 'Adobe',
  validFrom: '2021-06',
  validUntil: '',
  permanent: true,
  scope: '视觉设计与品牌物料'
}];
LONG_BY_TEMPLATE['14'].experience.push({
  start: '2019-07',
  end: '2022-03',
  company: '杭州某互联网公司',
  position: '视觉设计师',
  description: '负责会员、支付与内容三条业务线的界面与活动视觉；主导设计组件库从 0 到 1，覆盖 46 个组件，产品与前端交付效率提升约 30%。'
});
LONG_BY_TEMPLATE['14'].projects.push({
  name: '《生长的城市》年度报告',
  start: '2023-08',
  end: '2024-01',
  role: '视觉与信息设计',
  description: '把 5 年城市更新数据做成 96 页图表与影像册；建立可复用的图表规范，印刷与线上版本同步交付。',
  images: [
    {
      src: samples.portfolio.projects[0].images[0].src,
      caption: '年度报告封面与章节页'
    },
    {
      src: samples.portfolio.projects[0].images[1].src,
      caption: '数据图表与信息层级'
    }
  ],
  links: [
    { label: '线上版本', url: 'https://www.behance.net/gallery/190000003/Growing-City' }
  ]
});
LONG_BY_TEMPLATE['14'].projects.push({
  name: '独立书店「纸间」空间导视',
  start: '2022-06',
  end: '2022-11',
  role: '导视设计',
  description: '为 2 层独立书店设计楼层、分类与活动导视；用可替换的插卡结构控制成本，开业后导视维护从每周 3 小时降到 1 小时。',
  images: [
    {
      src: samples.portfolio.projects[1].images[0].src,
      caption: '空间导视与插卡结构'
    }
  ],
  links: [
    { label: '项目记录', url: 'https://www.behance.net/gallery/168000004/Paper-Space' }
  ]
});
LONG_BY_TEMPLATE['14'].honors += '\nYoung Guns 21 入围（2023）\n上海设计 100 新锐设计师（2022）';
LONG_BY_TEMPLATE['14'].certificates += '\nGoogle UX Design 专业证书（2022）';

// ---------- 最新功能展示素材 ----------
// 测试稿不只保留早期模板样例，还要让 D1/D2/D3/D4/D6/D7/D9/D10/D11/E1/E4/C2/C8/C10-A
// 等能力在导入工作台后可直接看到。素材只写入测试稿，不影响模板封面样稿。
const SHOWCASE_JD_TEXT = [
  '岗位职责：',
  '1. 负责商家后台前端开发，使用 Vue 3 / TypeScript 构建表格、表单与权限模块；',
  '2. 推动组件库与工程化建设，优化 Vite 构建、首屏性能与埋点监控；',
  '3. 参与 CI/CD 流程，使用 Playwright 编写关键链路测试。',
  '任职要求：熟悉 JavaScript、HTML/CSS、Node.js，了解 Webpack 与性能优化，有跨团队协作经验。'
].join('\n');

const SHOWCASE_JD_KEYWORDS = [
  { label: 'Vue 3', target: 'skills', aliases: ['Vue', 'Vue3'] },
  { label: 'TypeScript', target: 'skills', aliases: ['TS'] },
  { label: 'Vite', target: 'skills', aliases: ['构建工具'] },
  { label: 'CI/CD', target: 'experience', aliases: ['持续集成', '持续交付'] },
  { label: 'Playwright', target: 'skills', aliases: ['端到端测试'] },
  { label: '组件库', target: 'projects', aliases: ['组件规范'] },
  { label: '性能优化', target: 'experience', aliases: ['首屏性能'] },
  { label: 'Node.js', target: 'skills', aliases: ['Node'] },
  { label: 'Webpack', target: 'skills', aliases: ['打包'] },
  { label: '埋点监控', target: 'experience', aliases: ['错误监控'] }
];

const SHOWCASE_SKILLS_4 = [
  { name: 'Vue', category: '前端框架', level: 'expert' },
  { name: 'TypeScript', category: '开发语言', level: 'proficient' },
  { name: 'Vite', category: '工程化', level: 'proficient' },
  { name: 'Playwright', category: '测试', level: 'familiar' }
];

const SHOWCASE_SKILLS_12 = [
  { name: '低压电气维修', category: '电气维修', level: 'expert' },
  { name: '高压设备巡检', category: '电气维修', level: 'proficient' },
  { name: 'PLC（西门子 S7-200/1200）', category: '自动化', level: 'proficient' },
  { name: '变频器调试', category: '自动化', level: 'expert' },
  { name: '液压气动', category: '设备维护', level: 'familiar' },
  { name: '电气识图', category: '电气维修', level: 'expert' },
  { name: '二次回路', category: '电气维修', level: 'proficient' },
  { name: '焊工', category: '特种作业', level: 'basic' },
  { name: '设备点检', category: '设备管理', level: 'proficient' },
  { name: '备件管理', category: '设备管理', level: 'familiar' },
  { name: '安全用电', category: '安全生产', level: 'expert' },
  { name: '团队带教', category: '班组管理', level: 'familiar' }
];

const SHOWCASE_CERTS_3_ACADEMIC = [
  { name: '大学英语六级（CET-6，621）', issuer: '教育部考试中心', number: 'CET6-2020-621', year: '2020' },
  { name: '全国计算机等级考试三级（数据库技术）', issuer: '教育部考试中心', number: 'NCRE-2021-0301', year: '2021' },
  { name: '高校教师资格证（高等教育学）', issuer: '教育部', number: 'JS-2023-0871', year: '2023' }
];

const SHOWCASE_CERTS_12_SKILLED = [
  { name: '低压电工作业证（安监局，复审有效）', issuer: '成都市应急管理局', number: 'T510100202300118', year: '2023' },
  { name: '高压电工作业证', issuer: '成都市应急管理局', number: 'T510100202200876', year: '2022' },
  { name: '熔化焊接与热切割作业证', issuer: '成都市应急管理局', number: 'T510100202100654', year: '2021' },
  { name: '特种设备作业人员证（叉车）', issuer: '成都市市场监督管理局', number: 'TS510100202000321', year: '2020' },
  { name: 'ISO 9001 内审员', issuer: '中国质量认证中心', number: 'ISO9001-2021-088', year: '2021' },
  { name: '建（构）筑物消防员（初级）', issuer: '四川省消防救援总队', number: 'XF-2022-0198', year: '2022' },
  { name: '电工高级技师（一级）', issuer: '四川省人力资源和社会保障厅', number: 'SCS-2023-1188', year: '2023' },
  { name: '西门子 S7-1200 认证工程师', issuer: '西门子工业自动化', number: 'SIE-2022-0456', year: '2022' },
  { name: '变频器维修工程师', issuer: '台达电子', number: 'DELTA-2021-089', year: '2021' },
  { name: '安全生产管理人员证', issuer: '成都市应急管理局', number: 'AQ-2020-1122', year: '2020' },
  { name: '特种设备安全管理证', issuer: '成都市市场监督管理局', number: 'TSA-2019-077', year: '2019' },
  { name: '企业内训师（中级）', issuer: '成都市人力资源和社会保障局', number: 'PX-2024-033', year: '2024' }
];

const SHOWCASE_LANGS_10 = [
  { name: '英语', level: 'CET-6 · 621', certificate: '可技术文档写作' },
  { name: '日语', level: 'N2', certificate: 'JLPT N2' },
  { name: '法语', level: 'B2', certificate: 'DELF B2' },
  { name: '德语', level: 'B1', certificate: 'Goethe B1' },
  { name: '西班牙语', level: 'A2', certificate: 'DELE A2' },
  { name: '韩语', level: 'TOPIK 4', certificate: 'TOPIK 4' },
  { name: '俄语', level: 'B1', certificate: 'TORFL-1' },
  { name: '意大利语', level: 'A2', certificate: 'CILS A2' },
  { name: '葡萄牙语', level: 'A1', certificate: 'CAPLE A1' },
  { name: '粤语', level: '母语', certificate: '' }
];

const SHOWCASE_LANGS_4 = [
  { name: '英语', level: 'CET-6 · 621', certificate: '学术写作' },
  { name: '日语', level: 'N2', certificate: 'JLPT N2' },
  { name: '德语', level: 'B1', certificate: 'Goethe B1' },
  { name: '法语', level: 'A2', certificate: 'DELF A2' }
];

const SHOWCASE_LANGS_3 = [
  { name: '英语', level: 'CET-6', certificate: '580' },
  { name: '日语', level: 'N2', certificate: '120' },
  { name: '法语', level: 'B1', certificate: 'DELF B1' }
];

// D7：给短稿 1 篇、长稿 8 篇论文补全引用、分区、影响因子与通讯作者。
const SHOWCASE_PAPER_META = [
  {
    citation: 'Chen Z., Zhang Y., Li M. Cross-Scale Pseudo-Label Correction for Weakly Supervised Medical Image Segmentation. IEEE TMI, 2025, 44(3): 1120-1133.',
    partition: 'Q1', impactFactor: '10.6', corresponding: true
  },
  {
    citation: 'Chen Z., Wang H. Missing-Modality Robust Learning for Lung Nodule Follow-Up. MICCAI 2024, LNCS 15001: 245-254.',
    partition: 'CCF-B', impactFactor: '', corresponding: false
  },
  {
    citation: 'Chen Z., Liu X., et al. Scribble-Supervised Segmentation with Uncertainty-Aware Consistency. CVPR 2023: 8891-8900.',
    partition: 'CCF-A', impactFactor: '', corresponding: true
  },
  {
    citation: 'Chen Z., et al. A Benchmark for Multi-Modal Medical Image Registration. NeurIPS 2022 Datasets & Benchmarks.',
    partition: 'CCF-A', impactFactor: '', corresponding: false
  },
  {
    citation: 'Chen Z., et al. Uncertainty-Guided Annotation for 3D Medical Segmentation. Medical Image Analysis, 2024, 94: 103456.',
    partition: 'Q1', impactFactor: '11.2', corresponding: true
  },
  {
    citation: 'Chen Z., et al. Towards Clinical Deployment of Weakly Supervised Nodule Detection. MICCAI 2023, LNCS 14220: 334-343.',
    partition: 'CCF-B', impactFactor: '', corresponding: false
  },
  {
    citation: 'Chen Z., et al. Federated Learning for Multi-Hospital Medical Image Segmentation. IEEE JBHI, 2025, 29(1): 88-99.',
    partition: 'Q1', impactFactor: '7.7', corresponding: true
  },
  {
    citation: 'Chen Z., et al. A Lightweight Framework for Real-Time Polyp Detection. CMIG, 2022, 99: 102077.',
    partition: 'Q2', impactFactor: '5.4', corresponding: false
  }
];

const SHOWCASE_EXTRA_PAPERS = [
  {
    title: 'Federated Learning for Multi-Hospital Medical Image Segmentation',
    journal: 'IEEE Journal of Biomedical and Health Informatics',
    date: '2025-01',
    authorOrder: '通讯作者',
    indexType: 'SCI Q1',
    doi: 'https://doi.org/10.1109/JBHI.2025.0007'
  },
  {
    title: 'A Lightweight Framework for Real-Time Polyp Detection',
    journal: 'Computerized Medical Imaging and Graphics',
    date: '2022-05',
    authorOrder: '第三作者',
    indexType: 'SCI Q2',
    doi: 'https://doi.org/10.1016/j.compmedimag.2022.102077'
  }
];

const SHOWCASE_RESEARCH_ACADEMIC = [
  {
    kind: 'grant', name: '国家自然科学基金面上项目（多模态医学影像弱监督分割）', role: '参与',
    organization: '国家自然科学基金委员会', start: '2022-01', end: '2025-12',
    description: '负责跨尺度伪标签校正与缺失模态鲁棒训练，项目经费 58 万元。'
  },
  {
    kind: 'conference', name: 'MICCAI 2024 医学影像分会', role: '口头报告',
    organization: 'MICCAI Society', start: '2024-10', end: '2024-10',
    description: '报告肺结节随访的缺失模态鲁棒学习工作。'
  }
];

const SHOWCASE_RESEARCH_SKILLED = [
  {
    kind: 'grant', name: '成都市技能大师工作室建设资助', role: '负责人',
    organization: '成都市人力资源和社会保障局', start: '2022-01', end: '2024-12',
    description: '牵头冲压线与焊装线电气改造，带教 6 名青年技师，完成 12 项点检标准。'
  },
  {
    kind: 'conference', name: '四川省高技能人才技术交流会', role: '报告人',
    organization: '四川省人力资源和社会保障厅', start: '2023-10', end: '2023-10',
    description: '分享《老设备变频改造与备件国产化》案例。'
  }
];

// D8：转行支持样例，补在技能长稿第 2 页，用来展示可迁移技能、培训与空窗说明。
const SHOWCASE_TRANSITION_SKILLED = {
  transitionSkills: ['跨团队沟通', '数据分析', '项目推进'],
  trainings: [
    {
      name: '数据分析实战训练营', provider: 'Coursera', start: '2024-04', end: '2024-08',
      description: '完成 6 个真实数据集分析，结业项目获评优秀。'
    }
  ],
  careerGap: '2024 年因家庭原因休息半年，期间完成数据分析培训并持续做开源项目。'
};

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function applySkillDetails(data, rows, replaceSkills) {
  data.skillDetails = rows.map(function(row) {
    return { name: row.name, category: row.category, level: row.level };
  });
  if (replaceSkills) data.skills = rows.map(function(row) { return row.name; }).join(', ');
}

function applyCertificateDetails(data, rows) {
  data.certificates = rows.map(function(row) { return row.name; }).join('\n');
  data.certificateDetails = rows.map(function(row) {
    return { name: row.name, issuer: row.issuer, number: row.number, year: row.year };
  });
}

function applyLanguages(data, rows) {
  data.languages = rows.map(function(row) {
    return { name: row.name, level: row.level, certificate: row.certificate };
  });
}

function applyPaperDetails(data, targetCount) {
  if (!Array.isArray(data.papers)) data.papers = [];
  SHOWCASE_EXTRA_PAPERS.forEach(function(paper) {
    if (data.papers.length < targetCount && !data.papers.some(function(item) { return item.title === paper.title; })) {
      data.papers.push(clone(paper));
    }
  });
  data.papers = data.papers.map(function(paper, index) {
    var meta = SHOWCASE_PAPER_META[index];
    return meta ? Object.assign({}, paper, meta) : paper;
  });
}

// 按稿件分配最新功能，避免把全部字段堆到同一份稿上。
// 侧栏间距回归会读取 test-short-1/3/4/7/8/12/13，这些短稿保持原数据不动。
function applyFeatureShowcase(draftId, data) {
  switch (draftId) {
    case 'test-short-2':
      // C10-A：极简黑白灰支持单行技能；D12：求职期望三项。
      data.features = { skillStyle: 'inline', dateStyle: '', experienceLayout: '' };
      data.expectedCity = '成都';
      data.expectedSalary = '15-20K';
      data.availableFrom = '一个月内';
      break;
    case 'test-short-5':
      // D10 + C2：应届模式、零实习，隐藏年龄/政治面貌；头像留给能力矩阵做形状校验。
      data.experience = [];
      data.display.age = false;
      data.display.politicalStatus = false;
      break;
    case 'test-short-6':
      // D9 压力样例 + C10-A：10 条语言与杂志衬线的双列技能/时间线。
      data.languages = SHOWCASE_LANGS_10.map(clone);
      data.features = { skillStyle: 'columns', dateStyle: '', experienceLayout: 'timeline' };
      break;
    case 'test-short-9':
      // D13：推荐人板块（单条紧凑样例）。
      data.referees = [{
        name: '周敏',
        title: '技术总监',
        organization: '成都云栈科技有限公司',
        relationship: '前直属上级',
        phone: '13800001234',
        email: 'zhoumin@example.com',
        note: '工作日 19:00 后可电话联系'
      }];
      break;
    case 'test-short-10':
      // D2 普通样例：4 条技能详情，其余技能仍走旧字符串回退；D18：体制内信息。
      applySkillDetails(data, SHOWCASE_SKILLS_4, false);
      data.nativePlace = '四川成都';
      data.birthDate = '1998-05';
      data.ethnicity = '汉族';
      break;
    case 'test-short-11':
      // D7 + D11 + C10 + 学术主页：短学术稿展示引用、证书详情与强调色。
      data.academicHomepage = 'https://orcid.org/0000-0002-1825-0097';
      data.style = { accent: '#1D4ED8', fontScale: 0.98 };
      applyCertificateDetails(data, SHOWCASE_CERTS_3_ACADEMIC);
      applyPaperDetails(data, 1);
      break;
    case 'test-long-2':
      // C10-A：极简模板的单行技能；D14：自定义栏目样例（放在标准栏目之后）。
      data.features = { skillStyle: 'inline', dateStyle: '', experienceLayout: '' };
      data.customSections = [{
        title: '行业资质',
        content: '注册安全工程师（2023）\n一级建造师（2022）'
      }];
      break;
    case 'test-long-3':
      // D1 + D3 + D4 + D9 + D15 + C8：奶油暖棕作为综合展示稿。
      if (data.experience && data.experience[0]) {
        data.experience[0].links = [{ label: '项目复盘', url: 'https://zhoumingyuan.example.com/case-study' }];
      }
      if (data.campus && data.campus[0]) {
        data.campus[0].links = [{ label: '社团主页', url: 'https://example.com/club' }];
      }
      if (data.research && data.research[0]) {
        data.research[0].links = [{ label: '基金公示', url: 'https://example.com/grant' }];
      }
      if (data.education[0]) {
        data.education[0].gpa = '3.8/4.0';
        data.education[0].rank = '5/120';
        data.education[0].courseGrades = '数据结构 95、操作系统 92、计算机网络 90';
        data.education[0].degreeType = 'regular';
        data.education[0].secondDegree = '金融学';
        data.education[0].minor = '英语';
      }
      if (data.experience[0]) {
        data.experience[0].teamSize = '12 人';
        data.experience[0].reportsTo = '技术总监';
        data.experience[0].budget = '800 万元';
        data.experience[0].revenue = '4,200 万元';
      }
      if (data.projects[0]) data.projects[0].links = [{ label: 'GitHub', url: 'https://github.com/zhoumingyuan/resume-craft' }];
      if (data.projects[1]) data.projects[1].links = [{ label: '在线演示', url: 'https://resume.example.com/demo' }];
      applyLanguages(data, SHOWCASE_LANGS_3);
      data.sectionOrder = ['languages', 'skills', 'education', 'experience', 'projects', 'research', 'campus', 'papers', 'patents', 'copyrights', 'honors', 'certificates', 'selfIntro'];
      break;
    case 'test-long-4':
      // E1：目标一页提示，不改变实际分页。
      data.pagePlan = { mode: 'warn', fitScale: null };
      break;
    case 'test-long-5':
      // C2：隐藏照片、执业资质与校园经历，验证整块开关。
      data.display.avatar = false;
      data.display.sections.qualifications = false;
      data.display.sections.campus = false;
      break;
    case 'test-long-11':
      // D7 + D6 + D9 + C10-A + D3：学术长稿 8 篇论文、学术主页、基金会议与项目链接。
      data.academicHomepage = 'https://orcid.org/0000-0002-1825-0097';
      data.research = SHOWCASE_RESEARCH_ACADEMIC.map(clone);
      applyLanguages(data, SHOWCASE_LANGS_4);
      if (data.projects[0]) data.projects[0].links = [{ label: '开源工具箱', url: 'https://github.com/chenzhiyuan/weakly-supervised-toolbox' }];
      data.features = { skillStyle: '', dateStyle: 'dot', experienceLayout: '' };
      applyPaperDetails(data, 8);
      break;
    case 'test-long-12':
      // D4 + C10-A：高管稿的管理幅度、单行技能与点分日期。
      if (data.experience[0]) {
        data.experience[0].teamSize = '120 人';
        data.experience[0].reportsTo = '集团 CEO';
        data.experience[0].budget = '2.4 亿元';
        data.experience[0].revenue = '18 亿元';
      }
      data.features = { skillStyle: 'inline', dateStyle: 'dot', experienceLayout: '' };
      break;
    case 'test-long-13':
      // D2 + D9 + D11 + C10-A：12 条技能、3 条语言与 8 条证书详情。
      // 证书压力上限由 D11 单测覆盖；工作台保留 8 条，确保 150% 字号下不压页脚。
      applySkillDetails(data, SHOWCASE_SKILLS_12, true);
      applyCertificateDetails(data, SHOWCASE_CERTS_12_SKILLED.slice(0, 8));
      applyLanguages(data, SHOWCASE_LANGS_3);
      data.research = SHOWCASE_RESEARCH_SKILLED.map(clone);
      data.transitionSkills = SHOWCASE_TRANSITION_SKILLED.transitionSkills.slice();
      data.trainings = SHOWCASE_TRANSITION_SKILLED.trainings.map(clone);
      data.careerGap = SHOWCASE_TRANSITION_SKILLED.careerGap;
      data.features = { skillStyle: 'inline', dateStyle: '', experienceLayout: '' };
      break;
    default:
      break;
  }
  return data;
}

// 只写入稿件元数据，不进入 data，不改变预览与分页。
function featureMetadata(draftId) {
  if (draftId === 'test-short-1') return { jdText: SHOWCASE_JD_TEXT, jdKeywords: SHOWCASE_JD_KEYWORDS.map(clone) };
  if (draftId === 'test-short-5') return { entryMode: true };
  return {};
}

// 生成固定长度的文本，用于超长提示夹具；只用于测试数据，不追求语义完整。
function repeatTo(length, seed) {
  let text = '';
  while (text.length < length) text += seed;
  return text.slice(0, length);
}

// 特殊提示稿的公共底座：清空模板样稿内容，保留头像、显示设置和语言骨架。
function specialBase(fullname, jobIntention, templateId) {
  const data = clone(shortData(templateId || '1'));
  data.fullname = fullname;
  data.jobIntention = jobIntention;
  data.phone = '138 0000 0000';
  data.email = 'special@example.com';
  data.age = '28';
  data.politicalStatus = '群众';
  data.address = '测试市特殊提示区';
  data.website = '';
  data.avatar = samples.sidebar.avatar;
  data.education = [];
  data.experience = [];
  data.projects = [];
  data.campus = [];
  data.research = [];
  data.papers = [];
  data.patents = [];
  data.copyrights = [];
  data.qualifications = [];
  data.skills = '特殊提示测试';
  data.honors = '';
  data.certificates = '';
  data.selfIntro = '';
  data.display = defaultDisplay();
  data.sectionOrder = [];
  data.style = { accent: null, fontScale: 1 };
  data.pagePlan = { mode: 'auto', fitScale: null };
  data.features = { skillStyle: '', dateStyle: '', experienceLayout: '' };
  return data;
}

// 覆盖 9 类条目的重复、6 类时间倒置和 1 组工作经历重叠。
// 日期故意混用 YYYY.MM / YYYY年M月 / YYYY/MM / YYYY-MM 等写法，验证归一到同一时间键。
function specialValidationData() {
  const data = specialBase('许校验', '日期与重复提示演示', '1');
  data.education = [
    { start: '2018.09', end: '2022.06', school: '提示大学', major: '重复专业', courses: '', courseGrades: '' },
    { start: '2018年9月', end: '2022-06', school: '提示大学', major: '重复专业', courses: '', courseGrades: '' },
    { start: '2025-06', end: '2024-01', school: '倒置学院', major: '时间倒置', courses: '', courseGrades: '' }
  ];
  data.experience = [
    { start: '2020-01', end: '2020-12', company: '重复经历公司', position: '重复岗位', description: '用于触发重复条目提示。' },
    { start: '2020年1月', end: '2020.12', company: '重复经历公司', position: '重复岗位', description: '日期写法不同，归一化后相同。' },
    { start: '2024-01', end: '2024-12', company: '重叠科技', position: '前端工程师', description: '与下一条工作经历时间重叠。' },
    { start: '2024/6', end: '2024-08', company: '并行网络', position: '兼职顾问', description: '与上一条工作经历时间重叠。' },
    { start: '2023-06', end: '2022-01', company: '倒置公司', position: '实习生', description: '结束时间早于开始时间。' }
  ];
  data.projects = [
    { name: '重复项目', start: '2023-01', end: '2023-06', role: '负责人', description: '用于触发重复条目提示。' },
    { name: '重复项目', start: '2023.01', end: '2023年6月', role: '负责人', description: '日期写法不同，归一化后相同。' },
    { name: '倒置项目', start: '2024-12', end: '2023-01', role: '成员', description: '结束时间早于开始时间。' }
  ];
  data.campus = [
    { name: '重复社团', role: '部长', start: '2021-09', end: '2022-06', description: '用于触发重复条目提示。' },
    { name: '重复社团', role: '部长', start: '2021.09', end: '2022年6月', description: '日期写法不同，归一化后相同。' },
    { name: '倒置校园', role: '成员', start: '2024-09', end: '2023-09', description: '结束时间早于开始时间。' }
  ];
  data.research = [
    { kind: 'grant', name: '重复基金', role: '主持', organization: '重复机构', start: '2022-01', end: '2022-12', description: '用于触发重复条目提示。' },
    { kind: 'grant', name: '重复基金', role: '主持', organization: '重复机构', start: '2022.01', end: '2022年12月', description: '日期写法不同，归一化后相同。' },
    { kind: 'conference', name: '倒置会议', role: '报告人', organization: '倒置学会', start: '2025-06', end: '2024-06', description: '结束时间早于开始时间。' }
  ];
  data.qualifications = [
    { name: '重复资质', title: '中级', number: 'DUP-001', issuer: '测试机构', validFrom: '2020-01', validUntil: '2025-01', permanent: false, scope: '测试' },
    { name: '重复资质', title: '中级', number: 'DUP-001', issuer: '测试机构', validFrom: '2020年1月', validUntil: '2025.01', permanent: false, scope: '测试' },
    { name: '倒置资质', title: '初级', number: 'REV-001', issuer: '测试机构', validFrom: '2025-01', validUntil: '2024-01', permanent: false, scope: '测试' }
  ];
  data.papers = [
    { title: '重复论文', journal: '测试期刊', date: '2024-01', authorOrder: '第一作者', indexType: '测试', doi: '' },
    { title: '重复论文', journal: '测试期刊', date: '2024年1月', authorOrder: '第一作者', indexType: '测试', doi: '' }
  ];
  data.patents = [
    { name: '重复专利', number: 'CN-DUP-001', date: '2023-05', type: '发明', status: '实审', inventorOrder: '第一发明人' },
    { name: '重复专利', number: 'CN-DUP-001', date: '2023年5月', type: '发明', status: '实审', inventorOrder: '第一发明人' }
  ];
  data.copyrights = [
    { name: '重复软著', number: '2023SR-DUP', date: '2023-06' },
    { name: '重复软著', number: '2023SR-DUP', date: '2023年6月' }
  ];
  data.selfIntro = '本稿只用于触发日期与重复条目提示，不影响保存和导出。';
  return data;
}

// 七类建议长度全部超出；同时把页面目标设为一页提示，触发页数超出目标。
function specialLengthData() {
  const data = specialBase('林超长', '七类超长提示演示', '1');
  data.education = [{
    start: '2018-09',
    end: '2022-06',
    school: '长度大学',
    major: '内容长度测试',
    gpa: '3.9/4.0',
    rank: '1/120',
    courses: repeatTo(120, '课程名称与知识点覆盖数据结构操作系统计算机网络数据库软件工程'),
    courseGrades: repeatTo(170, '课程成绩数据结构95操作系统92计算机网络90数据库94软件工程96')
  }];
  data.experience = [{
    start: '2022-07',
    end: '至今',
    company: '长度科技',
    position: '内容工程师',
    description: repeatTo(320, '负责内容平台的编辑与发布链路，梳理模板、字段和权限边界，推动多个业务页面复用同一套组件协议，补充错误监控与性能指标。')
  }];
  data.projects = [{
    name: '长度项目',
    start: '2023-01',
    end: '2023-12',
    role: '负责人',
    description: repeatTo(260, '项目用于验证项目描述的建议长度提示，内容包含背景、职责、技术方案和结果，保持可读但故意超过建议值。')
  }];
  data.campus = [{
    name: '长度校园',
    start: '2019-09',
    end: '2020-06',
    role: '成员',
    description: repeatTo(220, '校园经历用于验证校园描述的建议长度提示，包含组织活动、协作分工和最终结果，故意超过建议值。')
  }];
  data.research = [{
    kind: 'grant',
    name: '长度基金',
    role: '主持',
    organization: '长度学会',
    start: '2023-01',
    end: '2023-12',
    description: repeatTo(260, '科研说明用于验证科研基金描述的建议长度提示，包含研究问题、方法、实验过程和阶段性成果，故意超过建议值。')
  }];
  data.selfIntro = repeatTo(250, '自我评价用于验证建议长度提示，说明工作习惯、协作方式和学习方向，故意超过建议值。');
  data.pagePlan = { mode: 'warn', fitScale: null };
  return data;
}

// 覆盖旧日期写法兼容，并用本地头像路径触发「导入稿头像指向本地文件」提示。
function specialFormatData() {
  const data = specialBase('周格式', '日期格式兼容演示', '2');
  data.avatar = 'id-photo/id-photo-man.png';
  data.education = [{
    start: '2018.09',
    end: '2022年6月',
    school: '格式大学',
    major: '日期格式测试',
    courses: '数据结构、操作系统',
    courseGrades: '数据结构 95'
  }];
  data.experience = [
    { start: '2022/07', end: '2024-08', company: '格式科技', position: '前端工程师', description: '日期使用斜杠和短横写法，验证旧稿兼容。' },
    { start: '2024-09', end: '至今', company: '格式科技', position: '高级前端工程师', description: '结束日期使用「至今」。' }
  ];
  data.projects = [{
    name: '格式项目',
    start: '2023年3月',
    end: '2023.12',
    role: '负责人',
    description: '项目日期使用中文年月和点分写法。'
  }];
  data.campus = [{
    name: '格式社团',
    start: '2020',
    end: '2022',
    role: '成员',
    description: '校园日期只填年份。'
  }];
  data.research = [{
    kind: 'conference',
    name: '格式会议',
    role: '报告人',
    organization: '格式学会',
    start: '2025.01.15',
    end: '2025.06.30',
    description: '科研日期带日，排版只取年月。'
  }];
  data.qualifications = [{
    name: '格式资质',
    title: '中级',
    number: 'FMT-001',
    issuer: '测试机构',
    validFrom: '2021-06',
    validUntil: '',
    permanent: true,
    scope: '日期格式测试'
  }];
  data.papers = [{ title: '格式论文', journal: '测试期刊', date: '2024.05', authorOrder: '第一作者', indexType: '测试', doi: '' }];
  data.patents = [{ name: '格式专利', number: 'CN-FMT-001', date: '2023-11', type: '发明', status: '实审', inventorOrder: '第一发明人' }];
  data.copyrights = [{ name: '格式软著', number: '2023SR-FMT', date: '2023-06' }];
  data.selfIntro = '日期保留用户原写法，不自动改写；头像使用本地路径，用于验证导入提示。';
  return data;
}

function defaultDisplay() {
  return {
    avatar: true,
    age: true,
    politicalStatus: true,
    civilService: true,
    sections: {
      qualifications: true,
      academic: true,
      research: true,
      campus: true,
      honors: true,
      selfIntro: true,
      referees: true
    }
  };
}

function templateSample(templateId) {
  const key = SAMPLE_BY_TEMPLATE[String(templateId)];
  return key ? samples[key] : null;
}

function shortData(templateId) {
  const id = String(templateId);
  const custom = templateSample(id);
  if (custom) {
    const data = clone(custom);
    if (id === '11') {
      // 学术模板页眉与章节留白较大，短稿只留教育、1 段研究经历、1 篇论文与技能
      data.experience = data.experience.slice(0, 1);
      data.projects = data.projects.slice(0, 1);
      data.campus = [];
      data.papers = data.papers.slice(0, 1);
      data.patents = [];
      data.copyrights = [];
      data.honors = data.honors.split('\n').slice(0, 2).join('\n');
      data.certificates = data.certificates.split('\n').slice(0, 2).join('\n');
    } else if (id === '12') {
      data.experience = data.experience.slice(0, 3);
      data.projects = data.projects.slice(0, 2);
      data.campus = [];
      data.honors = data.honors.split('\n').slice(0, 2).join('\n');
      data.certificates = data.certificates.split('\n').slice(0, 2).join('\n');
    } else if (id === '13') {
      data.experience = data.experience.slice(0, 3);
      data.projects = data.projects.slice(0, 2);
      data.honors = data.honors.split('\n').slice(0, 2).join('\n');
      data.certificates = data.certificates.split('\n').slice(0, 4).join('\n');
    } else if (id === '14') {
      // 作品集短稿以项目配图为主；奖项与证书留给长稿，保证封面稿稳定 1 页
      data.honors = '';
      data.certificates = '';
    }
    return data;
  }

  // 与封面一致：侧栏版式用内容更满的一套，单栏版式用精炼的一套
  const sidebar = SIDEBAR_IDS.has(id);
  const data = clone(sidebar ? samples.sidebar : samples.single);
  if (!sidebar) {
    // 单栏模板正文区更窄，样稿原样会溢到第 2 页；测试短稿要稳定 1 页，这里再收一点
    data.campus = [];
    data.honors = data.honors.split('\n').slice(0, 2).join('\n');
    data.certificates = data.certificates.split('\n').slice(0, 2).join('\n');
    data.experience[0].description = '参与商家后台中台改版，用 Vue 3 + TypeScript 把订单中心迁到组件化，封装 20 多个公共组件；接入 ECharts 做数据看板，首屏从 2.8s 降到 1.1s。';
    data.projects[0].description = '纯前端多模板简历生成器，用 Vue 3 + Tailwind 实现，支持实时预览、PDF 导出与本地保存，用 IndexedDB 持久化草稿。';
    data.education[0].courses = '数据结构、操作系统、计算机网络、数据库系统';
    data.selfIntro = '写组件先想清楚边界状态，性能优化先用 Lighthouse 定位再动手。';
  }
  return data;
}

function longData(templateId) {
  const id = String(templateId);
  if (LONG_BY_TEMPLATE[id]) return clone(LONG_BY_TEMPLATE[id]);

  const data = clone(LONG);
  if (!SIDEBAR_IDS.has(id)) {
    // 单栏版式没有侧栏分流，荣誉/证书/自评都占正文；收一档让长稿保持精简
    data.projects = data.projects.slice(0, 3);
    // 杂志衬线（模板 6）刊头占位大，单栏长稿去掉校园经历控制页数；加入执业资质后自然到 3 页
    data.campus = [];
    data.honors = data.honors.split('\n').slice(0, 3).join('\n');
    data.certificates = data.certificates.split('\n').slice(0, 2).join('\n');
    data.experience[0].description = '负责订单与营销两个模块的前端。把 12 个业务页面迁到统一的表单/表格协议层，新增业务页从 3 天缩到 1 天；构建从 Webpack 换成 Vite，冷启动 42s 降到 4s。落地埋点与错误监控，线上白屏定位从半天缩短到 20 分钟。';
    data.experience[3].description = '独立负责小程序配套 H5 的活动页与会员中心，用 Taro 一套代码同时出小程序与 H5。做骨架屏与接口预请求，弱网首屏可交互从 4.2s 降到 1.9s。';
    data.projects[0].description = '纯前端多模板简历生成器，用 Vue 3 + Tailwind 实现，支持实时预览、自动分页、PDF 导出与本地草稿。排版引擎与模板视觉分离：模板只声明槽位与样式，长内容由引擎按真实 DOM 测量分页，避免裁切。';
    data.projects[2].description = '面向学院活动的拖拽搭建平台，负责画布、组件协议与撤销重做。用 JSON Schema 描述组件属性，渲染层与编辑层解耦；撤销重做基于命令栈，支持 50 步回退，活动页搭建从 2 天降到 2 小时。';
    data.selfIntro = '写组件先想清楚边界状态，性能优化先用 Lighthouse 定位再动手；习惯把常用封装沉淀成小工具库。';
  }
  return data;
}

// 时间戳：创建时间沿用旧夹具，更新时间统一到本次功能覆盖版本
const previous = new Map();
try {
  const old = JSON.parse(readFileSync(sampleOut, 'utf8'));
  for (const item of old.manuscripts || []) previous.set(item.id, item);
} catch {}

const STAMP = '2026-12-11T12:00:00+08:00';
const SPECIAL_STAMP = '2026-12-05T21:30:00+08:00';
const manuscripts = [];
for (const tmpl of registry) {
  const id = String(tmpl.id);
  for (const kind of ['short', 'long']) {
    const draftId = `test-${kind}-${id}`;
    const before = previous.get(draftId);
    const data = kind === 'short' ? shortData(id) : longData(id);
    data.display = defaultDisplay();
    applyFeatureShowcase(draftId, data);
    manuscripts.push({
      id: draftId,
      name: `${kind === 'short' ? '单页' : '多页'} · ${data.fullname} · ${tmpl.name}`,
      templateId: id,
      ...featureMetadata(draftId),
      createdAt: (before && before.createdAt) || STAMP,
      updatedAt: STAMP,
      data
    });
  }
}

// 只写入工作台测试稿，供人工导入查看提示；不进定位夹具，避免改变 29 份定位基线。
const specialManuscripts = [
  {
    id: 'special-validation',
    name: '特殊提示 · 日期重复与重叠',
    templateId: '1',
    createdAt: SPECIAL_STAMP,
    updatedAt: SPECIAL_STAMP,
    data: specialValidationData()
  },
  {
    id: 'special-length',
    name: '特殊提示 · 七类超长预警',
    templateId: '1',
    createdAt: SPECIAL_STAMP,
    updatedAt: SPECIAL_STAMP,
    data: specialLengthData()
  },
  {
    id: 'special-format',
    name: '特殊提示 · 日期格式与本地头像',
    templateId: '2',
    createdAt: SPECIAL_STAMP,
    updatedAt: SPECIAL_STAMP,
    data: specialFormatData()
  }
];

const sample = {
  format: 'resumecraft-workspace',
  version: 2,
  savedAt: STAMP,
  activeId: 'test-short-1',
  manuscripts: manuscripts.concat(specialManuscripts)
};
writeFileSync(sampleOut, JSON.stringify(sample, null, 2) + '\n', 'utf8');

// 定位夹具：只替换模板测试稿同 id 的稿件，保留开头的「定位全字段」稿与其余字段
const locator = JSON.parse(readFileSync(locatorOut, 'utf8'));
const byId = new Map(manuscripts.map((item) => [item.id, item]));
let replaced = 0;
locator.manuscripts = locator.manuscripts.map((item) => {
  const next = byId.get(item.id);
  if (!next) return item;
  replaced += 1;
  return { ...item, name: next.name, templateId: next.templateId, data: JSON.parse(JSON.stringify(next.data)) };
});
if (!replaced) throw new Error('定位夹具中没有可替换的模板测试稿');
// 新模板的稿件追加到定位夹具末尾（保持「定位全字段」稿仍在第一份）
const appended = manuscripts.filter((item) => !locator.manuscripts.some((existing) => existing.id === item.id));
locator.manuscripts.push(...appended.map((item) => ({
  id: item.id,
  name: item.name,
  templateId: item.templateId,
  createdAt: item.createdAt,
  updatedAt: item.updatedAt,
  data: JSON.parse(JSON.stringify(item.data))
})));
if (locator.manuscripts.length !== 29) throw new Error(`定位夹具应为 29 份，实际 ${locator.manuscripts.length} 份`);
writeFileSync(locatorOut, JSON.stringify(locator, null, 2) + '\n', 'utf8');

console.log(`已生成 ${manuscripts.length} 份模板测试稿 + ${specialManuscripts.length} 份特殊提示稿，并同步定位夹具 ${replaced} 份 + 追加 ${appended.length} 份`);
console.log(`短稿样稿：${samples.sidebar.fullname} / ${samples.academic.fullname} / ${samples.executive.fullname} / ${samples.skilled.fullname} / ${samples.portfolio.fullname}`);