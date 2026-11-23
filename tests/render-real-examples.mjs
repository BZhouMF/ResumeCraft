// 临时脚本：两套真人感简历数据 × 7 套模板，输出单页与多页效果图（用完即删）
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const testsDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(testsDir, '..');
const singleDir = join(projectRoot, 'test-img', '单页');
const multiDir = join(projectRoot, 'test-img', '多页');
mkdirSync(singleDir, { recursive: true });
mkdirSync(multiDir, { recursive: true });

// 单页：应届毕业生，内容克制真实
const singlePage = {
  fullname: '林晚秋', age: '24', politicalStatus: '共青团员',
  phone: '13908170022', email: 'linwanqiu@163.com',
  jobIntention: 'Python 后端开发工程师', address: '成都市温江区',
  website: 'https://github.com/linwanqiu', avatar: '../text.png',
  education: [{ start: '2022-09', end: '2026-06', school: '成都信息工程大学', major: '软件工程（本科）', courses: '数据结构、操作系统、数据库系统、计算机网络、软件工程导论' }],
  experience: [{ start: '2025-06', end: '2025-10', company: '成都云杉科技', position: '后端开发实习生', description: '参与商家后台的接口开发，用 FastAPI 完成订单导出和对账两个模块，编写了 40 多个单元测试。把对账脚本从逐条查询改成批量处理，单次运行时间从 12 分钟降到 2 分钟以内。整理了一份接口文档，实习结束前把两个模块完整交接了出去。' }],
  projects: [{ name: '校园二手书交易小程序后端', start: '2025-03', end: '2025-06', role: '独立开发', description: '课程设计项目，PostgreSQL 存储，实现了发布、搜索、留言和交易评价功能，接口按资源划分并配了简单的权限校验，部署在学校服务器上供同专业同学使用。' }],
  campus: [], papers: [], patents: [], copyrights: [],
  skills: 'Python, FastAPI, Django, PostgreSQL, MySQL, Redis, Docker, Git, Linux',
  honors: '校优秀学生奖学金（2024）\n全国大学生数学建模竞赛 省级三等奖（2024）',
  certificates: '大学英语六级（CET-6）\n全国计算机二级（Python）\n软件设计师（软考中级，2025）',
  selfIntro: '习惯先跑通再优化，提交代码前会自己过一遍边界情况；遇到不确定的接口行为，会先写个小脚本验证再改代码。'
};

// 多页：7 年经验后端工程师，经历充实
const multiPage = {
  fullname: '陈叙', age: '29', politicalStatus: '群众',
  phone: '13801097655', email: 'chenxu.dev@gmail.com',
  jobIntention: '高级后端工程师 / 平台方向', address: '杭州市余杭区',
  website: 'https://github.com/chenxu-dev', avatar: '../text.png',
  education: [{ start: '2015-09', end: '2019-06', school: '浙江工业大学', major: '计算机科学与技术（本科）', courses: '数据结构、操作系统、编译原理、数据库系统、分布式计算' }],
  experience: [
    { start: '2023-04', end: '至今', company: '杭州白泽网络科技', position: '高级后端工程师 · 交易平台组', description: '负责订单与结算核心链路，日均订单量约 1800 万。主导结算服务的分库分表改造，按商户维度拆分 8 个分片，灰度迁移历时六周，切换当晚无故障。推动订单状态机重构，把散落在 7 个服务里的状态判断收敛到统一模块，新人上手周期明显缩短。建立大促容量评估流程，连续两年双 11 期间核心接口 P99 稳定在 80ms 以内。带 4 人小组，负责方案评审、值班排期和新人培养。兼任组内接口规范评审人，整理了一份常见踩坑清单在部门内分享。' },
    { start: '2020-07', end: '2023-03', company: '上海鹤鸣信息技术', position: '后端工程师 · 风控平台', description: '参与实时风控引擎的规则执行模块开发，支持运营同事自助配置规则，上线后规则调整从发版改为配置下发，平均生效时间从两天缩到五分钟。负责名单服务的数据同步链路，用 Binlog 订阅替代定时全量拉取，同步延迟从分钟级降到秒级。编写了覆盖主要规则类型的回归测试集，接管模块后线上缺陷数逐季下降。' },
    { start: '2019-03', end: '2020-06', company: '南京青禾软件', position: '初级后端工程师', description: '维护企业客户管理系统的合同和回款模块，完成需求开发 30 余项。把回款逾期提醒从人工导出改为定时任务加站内信推送，减少了财务同事的重复劳动。实习转正后独立负责过一个子系统的版本发布，养成了写变更清单和回滚预案的习惯。' },
    { start: '2024-03', end: '至今', company: '开源社区 · Flowmesh 项目', position: '维护者（业余时间）', description: '一个轻量的服务流量观测工具，支持按服务维度查看调用延迟分布。主要负责 issue 分流和社区 PR review，累计合并 40 余个补丁，独立发布过 3 个小版本，也给新贡献者写过两篇上手文档。' }
  ],
  projects: [
    { name: '订单查询链路性能优化', start: '2023-09', end: '2024-01', role: '后端负责人', description: '大促期间订单详情页多次出现响应抖动，排查后定位到热点商户的详情查询打满数据库。改造为本地缓存加 Redis 二级缓存，缓存失效通过 binlog 消息驱动，避免脏数据长时间停留。同步治理了 20 余条慢查询，重写了两张核心表的联合索引。优化后详情接口 P99 从约 900ms 降到 120ms，数据库 CPU 峰值下降约三成半，后续两个大促未再出现同类告警。' },
    { name: '统一网关限流与灰度平台', start: '2024-03', end: '2024-09', role: '项目主要负责人', description: '将各业务线自建的限流逻辑收敛到统一平台，支持按接口、商户和调用方三个维度配置。灰度发布模块按商户白名单逐步放量，配套提供命中率与拦截明细报表。上线后接入了 14 个核心服务，大促期间的临时限流调整不再需要值班同学改配置重启。项目交付时补了完整的接入文档和两场组内培训，新服务平均接入时间控制在半天以内。' },
    { name: '结算对账自动化', start: '2021-04', end: '2021-10', role: '核心开发', description: '与支付渠道账单自动核对，差异单按金额和类型分级处理，普通差异自动补单。对账完成时间从每天上午 11 点提前到 7 点半，人工处理差异单量下降约八成。期间补齐了渠道账单延迟、重复推送等十几种边界场景的处理逻辑，并形成排查手册留给值班同事。' },
    { name: '内部日志检索与告警平台', start: '2022-02', end: '2022-08', role: '核心开发', description: '把分散在多台机器的业务日志接入统一检索，支持按订单号和商户号串联查询。告警规则支持按错误码和频率组合配置，误报率明显降低。上线后排查线上问题的平均定位时间从半小时缩到十分钟左右。平台后续推广到另外四个业务组，成为组内排障的默认入口。' }
  ],
  campus: [], papers: [], patents: [],
  copyrights: [
    { name: '白泽结算对账系统 V2.0', number: '2024SR0987654', date: '2024-08' },
    { name: '商户自助接入平台 V1.0', number: '2025SR0123456', date: '2025-03' }
  ],
  skills: 'Java, Spring Boot, MySQL, Redis, Kafka, RocketMQ, Docker, Kubernetes, Python, Grafana',
  honors: '公司年度优秀员工（2024）\n交易平台组技术攻坚奖（2023）\n年度优秀导师（2022）',
  certificates: 'PMP 项目管理专业人士（2023）\n系统架构设计师（软考高级，2022）',
  selfIntro: '偏好先把链路和失败路径想清楚再动手，线上问题坚持复盘并落到工具或流程上。希望下一份工作继续在交易或平台方向深挖，带小组把系统做稳。'
};

const chromePath = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileDir = mkdtempSync(join(tmpdir(), 'resume-real-'));
const port = 10000 + Math.floor(Math.random() * 50000);
const chrome = spawn(chromePath, ['--headless=new','--disable-gpu','--no-sandbox','--allow-file-access-from-files',`--remote-debugging-port=${port}`,`--user-data-dir=${profileDir}`,'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(path) { for (let i=0;i<80;i++){ try{const r=await fetch(`http://127.0.0.1:${port}${path}`); if(r.ok) return r.json();}catch{} await sleep(100);} throw new Error('CDP not started'); }
const templates = [['1','专业侧栏模板'],['2','极简黑白灰'],['3','奶油暖棕'],['4','墨金商务'],['5','活力橙黑'],['6','杂志衬线'],['7','极夜极简']];
try {
  const targets = await getJson('/json');
  const t = targets.find((x) => x.type === 'page');
  const socket = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((res, rej) => { socket.addEventListener('open', res, { once: true }); socket.addEventListener('error', rej, { once: true }); });
  let id = 0; const pending = new Map();
  socket.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (!m.id) return; const cb = pending.get(m.id); if (!cb) return; pending.delete(m.id); m.error ? cb.reject(m.error) : cb.resolve(m.result); });
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { resolve: res, reject: rej }); socket.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 900, height: 1250, deviceScaleFactor: 2, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(join(testsDir, 'preview-render.html')).href });
  for (let i=0;i<100;i++){ await sleep(100); const r = await send('Runtime.evaluate',{expression:'Boolean(window.__ready && window.ResumeLayout)',returnByValue:true}); if(r.result.value) break; }

  const jobs = [[singlePage, singleDir, '单页', 1], [multiPage, multiDir, '多页', 99]];
  for (const [data, outDir, label, maxPages] of jobs) {
    for (const [tid, name] of templates) {
      const rendered = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `window.__render(${JSON.stringify(data)}, '${tid}')` });
      if (rendered.exceptionDetails) throw new Error(`模板 ${tid} 渲染失败: ` + JSON.stringify(rendered.exceptionDetails));
      const info = rendered.result.value;
      console.log(`INFO ${label} 模板${tid}(${name}): ${info.pages} 页, 警告 ${info.warnings.length}`);
      const capture = Math.min(info.pages, maxPages);
      for (let p = 0; p < capture; p++) {
        const shown = await send('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `window.__showPage(${p})` });
        const rect = shown.result.value;
        const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 } });
        const suffix = info.pages === 1 ? '' : `-第${p + 1}页`;
        const file = join(outDir, `${tid}-${name}${suffix}.png`);
        writeFileSync(file, Buffer.from(shot.data, 'base64'));
        console.log(`SAVED ${file}`);
      }
    }
  }
  socket.close();
} catch (e) { console.error(e.message); process.exitCode = 1; }
finally { spawnSync('taskkill', ['/PID', String(chrome.pid), '/T', '/F'], { stdio: 'ignore' }); await sleep(200); try { rmSync(profileDir, { recursive: true, force: true }); } catch {} }
