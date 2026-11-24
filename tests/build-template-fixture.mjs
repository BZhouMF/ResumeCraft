// 生成「模板测试稿 20 份」并同步定位夹具里的同名 20 份。
// 短稿 = js/sample-data.js 的展示样稿（按模板版式选侧栏/单栏变体，与新建/切换弹窗封面同源）；
// 长稿 = 同一个人物（周明远）的加厚版，用于覆盖多页分页、续页与补充信息。
// 头像统一用样稿里的证件照内嵌 data URL，避免 file:// 下 canvas 污染。
// 运行：node tests/build-template-fixture.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const sampleOut = join(projectRoot, 'test-img', '工作台测试稿', 'ResumeCraft-模板测试稿-20份.json');
const locatorOut = join(testsDir, 'fixtures', 'locator-workspace.json');

// 浏览器脚本用 vm 取数据，不引入 DOM（清单末尾会 document.write 加载模板文件，这里给个空壳跳过）
const sandbox = { window: {}, document: { getElementsByTagName: () => [], write: () => {} } };
vm.createContext(sandbox);
vm.runInContext(readFileSync(join(projectRoot, 'js', 'sample-data.js'), 'utf8'), sandbox);
vm.runInContext(readFileSync(join(projectRoot, 'Resume_Template', 'template-manifest.js'), 'utf8'), sandbox);
const samples = sandbox.window.ResumeSamples;
const registry = sandbox.window.templateRegistry;
const SIDEBAR_IDS = new Set(['1', '3', '4', '7', '8']);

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
  selfIntro: '喜欢把界面打磨到顺手：写组件先想清楚边界状态，做性能优化会先用 Lighthouse 和 Performance 面板定位再动手。习惯把常用封装沉淀成自己的小工具库，也愿意写文档把踩过的坑讲清楚。团队协作时优先保证代码可读和可维护，遇到方案分歧先把数据和约束摆出来再决定。'
};

function shortData(templateId) {
  // 与封面一致：侧栏版式用内容更满的一套，单栏版式用精炼的一套
  const sidebar = SIDEBAR_IDS.has(String(templateId));
  const data = JSON.parse(JSON.stringify(sidebar ? samples.sidebar : samples.single));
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
  const data = JSON.parse(JSON.stringify(LONG));
  if (!SIDEBAR_IDS.has(String(templateId))) {
    // 单栏版式没有侧栏分流，荣誉/证书/自评都占正文；收一档让长稿稳定 2 页
    data.projects = data.projects.slice(0, 3);
    // 杂志衬线（模板 6）刊头占位大，单栏长稿去掉校园经历才能稳定 2 页；侧栏长稿仍保留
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

// 时间戳沿用原夹具，避免每次生成都产生无意义 diff
const previous = new Map();
try {
  const old = JSON.parse(readFileSync(sampleOut, 'utf8'));
  for (const item of old.manuscripts || []) previous.set(item.id, item);
} catch {}

const STAMP = '2026-11-23T19:30:00+08:00';
const manuscripts = [];
for (const tmpl of registry) {
  const id = String(tmpl.id);
  for (const kind of ['short', 'long']) {
    const draftId = `test-${kind}-${id}`;
    const before = previous.get(draftId);
    manuscripts.push({
      id: draftId,
      name: `${kind === 'short' ? '单页' : '多页'} · 周明远 · ${tmpl.name}`,
      templateId: id,
      createdAt: (before && before.createdAt) || STAMP,
      updatedAt: (before && before.updatedAt) || STAMP,
      data: kind === 'short' ? shortData(id) : longData(id)
    });
  }
}

const sample = {
  format: 'resumecraft-workspace',
  version: 2,
  savedAt: '2026-11-24T12:00:00+08:00',
  activeId: 'test-short-1',
  manuscripts
};
writeFileSync(sampleOut, JSON.stringify(sample, null, 2) + '\n', 'utf8');

// 定位夹具：只替换这 20 份，保留开头的「定位全字段」稿与其余字段
const locator = JSON.parse(readFileSync(locatorOut, 'utf8'));
const byId = new Map(manuscripts.map((item) => [item.id, item]));
let replaced = 0;
locator.manuscripts = locator.manuscripts.map((item) => {
  const next = byId.get(item.id);
  if (!next) return item;
  replaced += 1;
  return { ...item, name: next.name, templateId: next.templateId, data: JSON.parse(JSON.stringify(next.data)) };
});
if (replaced !== 20) throw new Error(`定位夹具应替换 20 份，实际 ${replaced} 份`);
writeFileSync(locatorOut, JSON.stringify(locator, null, 2) + '\n', 'utf8');

console.log(`已生成 ${manuscripts.length} 份模板测试稿，并同步定位夹具 ${replaced} 份`);
console.log(`短稿样稿：${samples.sidebar.fullname}；长稿：${LONG.fullname}（经历 ${LONG.experience.length} 段 / 项目 ${LONG.projects.length} 个）`);