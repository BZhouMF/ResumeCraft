// 新建稿件时的模板示例内容：只用于模板封面试穿，不会写入用户表单。
// 侧栏版式用内容更满的一套，单栏版式用精炼的一套，保证每张封面都接近真实成品。
window.ResumeSamples = {
  sidebar: {
    fullname: '林晚秋',
    age: '24',
    politicalStatus: '共青团员',
    phone: '13908170022',
    email: 'linwanqiu@163.com',
    jobIntention: 'Python 后端开发工程师',
    address: '成都市温江区',
    website: 'https://github.com/linwanqiu',
    avatar: 'text.png',
    education: [
      {
        start: '2022-09',
        end: '2026-06',
        school: '成都信息工程大学',
        major: '软件工程（本科）',
        courses: '数据结构、操作系统、数据库系统、计算机网络、软件工程导论'
      }
    ],
    experience: [
      {
        start: '2025-06',
        end: '2025-10',
        company: '成都云杉科技',
        position: '后端开发实习生',
        description: '参与商家后台的接口开发，用 FastAPI 完成订单导出和对账两个模块，编写了 40 多个单元测试。把对账脚本从逐条查询改成批量处理，单次运行时间从 12 分钟降到 2 分钟以内。整理了一份接口文档，实习结束前把两个模块完整交接了出去。'
      },
      {
        start: '2024-07',
        end: '2024-09',
        company: '成都锐思数据',
        position: '后端开发实习生',
        description: '在数据组负责看板后端的三个统计接口和导出功能，用 Flask + MySQL 实现。把每天手工执行的统计 SQL 改成定时任务，早上九点前自动生成日报。补了参数校验和失败重试，导出一度超时的问题没有再出现。'
      }
    ],
    projects: [
      {
        name: '校园二手书交易小程序后端',
        start: '2025-03',
        end: '2025-06',
        role: '独立开发',
        description: '课程设计项目，PostgreSQL 存储，实现了发布、搜索、留言和交易评价功能，接口按资源划分并配了简单的权限校验，部署在学校服务器上供同专业同学使用。'
      },
      {
        name: '校园空教室查询接口',
        start: '2024-10',
        end: '2025-01',
        role: '个人项目',
        description: '从教务公开课表整理课程安排，按教学楼和时间段计算空闲教室，提供查询接口和简单网页。用 Redis 缓存当天结果，热门时段查询约 30ms 返回。'
      },
      {
        name: '实验室设备借用管理系统',
        start: '2024-03',
        end: '2024-05',
        role: '课程项目 · 后端负责',
        description: '三人小组完成，负责设备台账、借用申请和归还提醒三个模块。用 Spring Boot + MySQL，按角色区分管理员和普通学生权限，答辩时被选为班级示范项目。'
      }
    ],
    campus: [
      {
        name: '校计算机协会 技术部干事',
        start: '2023-09',
        end: '2024-06',
        role: '技术部干事',
        description: '维护协会的课程资料分享页，组织过两次新生编程入门分享，累计参加约 60 人。'
      }
    ],
    papers: [],
    patents: [],
    copyrights: [
      {
        name: '校园二手书交易小程序 V1.0',
        number: '2025SR0456789',
        date: '2025-07'
      }
    ],
    skills: 'Python, FastAPI, Django, Flask, PostgreSQL, MySQL, Redis, Docker, Git, Linux',
    honors: '校优秀学生奖学金（2024）\n全国大学生数学建模竞赛 省级三等奖（2024）',
    certificates: '大学英语六级（CET-6）\n全国计算机二级（Python）\n软件设计师（软考中级，2025）',
    selfIntro: '习惯先跑通再优化，提交代码前会自己过一遍边界情况；遇到不确定的接口行为，会先写个小脚本验证再改代码。平时会把自己踩过的坑记成短笔记，方便以后查。'
  },
  single: {
    fullname: '林晚秋',
    age: '24',
    politicalStatus: '共青团员',
    phone: '13908170022',
    email: 'linwanqiu@163.com',
    jobIntention: 'Python 后端开发工程师',
    address: '成都市温江区',
    website: 'https://github.com/linwanqiu',
    avatar: 'text.png',
    education: [
      {
        start: '2022-09',
        end: '2026-06',
        school: '成都信息工程大学',
        major: '软件工程（本科）',
        courses: '数据结构、操作系统、数据库系统、计算机网络、软件工程导论'
      }
    ],
    experience: [
      {
        start: '2025-06',
        end: '2025-10',
        company: '成都云杉科技',
        position: '后端开发实习生',
        description: '参与商家后台的接口开发，用 FastAPI 完成订单导出和对账两个模块，编写了 40 多个单元测试。把对账脚本从逐条查询改成批量处理，单次运行时间从 12 分钟降到 2 分钟以内。整理了一份接口文档，实习结束前把两个模块完整交接了出去。'
      }
    ],
    projects: [
      {
        name: '校园二手书交易小程序后端',
        start: '2025-03',
        end: '2025-06',
        role: '独立开发',
        description: '课程设计项目，PostgreSQL 存储，实现了发布、搜索、留言和交易评价功能，接口按资源划分并配了简单的权限校验，部署在学校服务器上供同专业同学使用。'
      }
    ],
    campus: [],
    papers: [],
    patents: [],
    copyrights: [],
    skills: 'Python, FastAPI, Django, PostgreSQL, MySQL, Redis, Docker, Git, Linux',
    honors: '校优秀学生奖学金（2024）\n全国大学生数学建模竞赛 省级三等奖（2024）',
    certificates: '大学英语六级（CET-6）\n全国计算机二级（Python）\n软件设计师（软考中级，2025）',
    selfIntro: '习惯先跑通再优化，提交代码前会自己过一遍边界情况；遇到不确定的接口行为，会先写个小脚本验证再改代码。'
  }
};
