(function() {
  window.ResumeFixtures = {
    short: {
      fullname: '林小满',
      age: '22',
      phone: '13800138000',
      email: 'xiaoman.lin@example.com',
      jobIntention: '前端开发工程师',
      address: '成都',
      website: 'https://example.com/xiaoman',
      education: [
        {
          start: '2022-09',
          end: '2026-06',
          school: '西南科技大学',
          major: '软件工程',
          courses: '数据结构、计算机网络、Web 开发'
        }
      ],
      experience: [
        {
          start: '2025-07',
          end: '2025-10',
          company: '星河科技',
          position: '前端开发实习生',
          description: '参与企业后台重构，负责表格、筛选和权限页面。\n将重复表单封装为配置组件，使同类页面开发时间缩短约 40%。'
        }
      ],
      projects: [
        {
          name: '校园二手交易平台',
          start: '2025-03',
          end: '2025-06',
          role: '独立开发',
          description: '使用 Vue 3 和 Flask 完成商品发布、搜索、收藏与站内消息。'
        }
      ],
      skills: 'JavaScript, Vue 3, HTML, CSS, Git',
      honors: '校级优秀学生',
      certificates: 'CET-6',
      selfIntro: '关注交互细节，习惯用测试和性能数据验证前端改动。'
    },

    medium: {
      fullname: '周远',
      age: '27',
      phone: '13900139000',
      email: 'yuan.zhou@example.com',
      jobIntention: 'Python 后端开发工程师',
      address: '杭州',
      website: 'https://github.com/example',
      education: [
        {
          start: '2017-09',
          end: '2021-06',
          school: '浙江大学',
          major: '计算机科学与技术',
          courses: '数据结构、操作系统、数据库、分布式系统'
        },
        {
          start: '2021-09',
          end: '2024-06',
          school: '浙江大学',
          major: '软件工程',
          courses: '软件架构、服务治理、数据工程'
        }
      ],
      experience: [
        {
          start: '2024-07',
          end: '至今',
          company: '云杉数据',
          position: '后端开发工程师',
          description: '负责数据权限服务，为 20 多个业务模块提供统一授权能力。\n设计缓存失效和降级策略，接口 P95 从 420ms 降到 180ms。\n推动核心链路接入自动化测试，上线回归时间由 2 小时缩短到 25 分钟。'
        },
        {
          start: '2023-03',
          end: '2024-06',
          company: '远山网络',
          position: '后端开发实习生',
          description: '开发订单对账任务，处理日峰值 80 万条记录。\n增加失败重试与幂等校验，将人工补单量降低 70%。'
        },
        {
          start: '2022-06',
          end: '2022-09',
          company: '明湖软件',
          position: '开发实习生',
          description: '维护 Flask 管理后台，完成报表导出和日志检索模块。'
        }
      ],
      projects: [
        {
          name: '多租户权限中心',
          start: '2025-01',
          end: '2025-08',
          role: '后端负责人',
          description: '基于 FastAPI、PostgreSQL 和 Redis 设计租户隔离、角色继承与审计日志。\n通过批量查询和缓存合并，将权限校验耗时降低 55%。'
        },
        {
          name: '实时数据质量平台',
          start: '2024-09',
          end: '2024-12',
          role: '核心开发',
          description: '使用 Kafka 和 Flink 构建数据质量规则，支持分钟级告警和问题追溯。'
        },
        {
          name: '自动化接口巡检系统',
          start: '2024-02',
          end: '2024-05',
          role: '独立开发',
          description: '支持多环境配置、断言模板和失败通知，覆盖核心 API 共 160 个。'
        }
      ],
      campus: [
        {
          name: '程序设计竞赛队',
          start: '2018-09',
          end: '2020-06',
          role: '队长',
          description: '组织每周训练与模拟赛，团队获得省级一等奖。'
        }
      ],
      papers: [
        {
          title: '面向高并发场景的服务降级策略研究',
          journal: '计算机工程与应用',
          date: '2023-10',
          authorOrder: '第 1 作者',
          indexType: '核心',
          doi: 'https://doi.org/10.1000/example'
        }
      ],
      patents: [
        {
          name: '一种多租户数据权限校验方法',
          number: 'CN2025XXXXXX.X',
          date: '2025-06',
          type: '发明',
          status: '实审',
          inventorOrder: '第 1 发明人'
        }
      ],
      copyrights: [
        {
          name: '数据质量巡检系统',
          number: '2025SRXXXXXXX',
          date: '2025-01'
        }
      ],
      skills: 'Python, FastAPI, Flask, PostgreSQL, Redis, Kafka, Flink, Docker, Kubernetes, pytest',
      honors: '研究生国家奖学金\n优秀毕业研究生\n企业年度技术突破奖',
      certificates: 'CET-6\n软件设计师',
      selfIntro: '具备复杂业务建模和性能优化经验，重视可观测性、自动化测试和团队协作。'
    },

    longDescription: {
      fullname: '陈墨',
      age: '29',
      phone: '13700137000',
      email: 'mo.chen@example.com',
      jobIntention: '平台架构师',
      address: '上海市浦东新区',
      website: 'https://example.com/very/long/project/path/that/must/wrap/instead/of/overflowing',
      education: [
        {
          start: '2014-09',
          end: '2018-06',
          school: '某理工大学',
          major: '计算机科学与技术',
          courses: '数据结构、操作系统、计算机网络、数据库系统、编译原理、分布式计算'
        }
      ],
      experience: [
        {
          start: '2021-02',
          end: '至今',
          company: '跨区域业务平台研发中心',
          position: '高级平台工程师 / 技术负责人',
          description: [
            '负责统一业务平台从单体架构向服务化架构迁移。平台覆盖订单、结算、权限、审计和运营分析五个业务域，服务 300 余名内部用户，并支撑多个区域团队在同一套权限与审计体系下协作。',
            '第一阶段完成边界梳理和调用链盘点，整理出 180 个接口、36 个定时任务和 14 个数据交换流程。针对高频查询、重复权限判断和批量同步分别设计缓存、合并查询与异步补偿方案，迁移期间保持旧接口兼容。',
            '第二阶段建立发布门禁，包括静态检查、单元测试、契约测试和关键路径冒烟测试。每次发布自动生成差异报告，生产异常支持按请求号和业务单号回放。迁移完成后，发布失败率从 12% 降至 3%，平均恢复时间从 45 分钟缩短到 8 分钟。',
            '第三阶段完善容量治理。通过指标采集、慢查询分析和队列积压告警定位资源热点，将批量任务拆分为可恢复的分片作业，并限制单次扫描的数据规模。月结任务耗时从 5 小时缩短到 70 分钟，失败重跑不再需要从零开始。',
            '同时负责技术文档和值班机制。将故障处理过程整理为可检索手册，推动每季度演练一次数据库切换、缓存故障和消息积压场景。新成员可以在阅读文档和完成演练后独立承担常规值班工作。'
          ].join('\n\n')
        }
      ],
      projects: [
        {
          name: '超长项目描述：跨设备媒体共享与播放系统',
          start: '2024-01',
          end: '2026-03',
          role: '独立开发与维护',
          description: Array.from({ length: 18 }, function(_, index) {
            return '第 ' + (index + 1) + ' 阶段：完成需求拆分、接口设计、数据建模、异常恢复和性能验证。该阶段同时记录了关键决策、测试结果、回滚方案和后续优化项，确保系统在长周期迭代中仍然可以追踪和理解。';
          }).join('\n')
        },
        {
          name: '无自然分隔超长标识符测试',
          start: '2026-01',
          end: '2026-02',
          role: '测试夹具',
          description: 'LONG_TOKEN_' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.repeat(16)
        }
      ],
      skills: Array.from({ length: 36 }, function(_, index) {
        return '技能-' + String(index + 1).padStart(2, '0') + '：Python / FastAPI / PostgreSQL / Redis / 可观测性';
      }).join(', '),
      honors: Array.from({ length: 36 }, function(_, index) {
        return '第 ' + (index + 1) + ' 项荣誉：用于验证侧栏溢出内容会进入补充信息页';
      }).join('\n'),
      certificates: Array.from({ length: 24 }, function(_, index) {
        return '第 ' + (index + 1) + ' 项证书：用于验证超长侧栏内容不会消失';
      }).join('\n'),
      selfIntro: '这是一段刻意写长的自我评价，用于观察正文在跨页时的可读性。内容包含连续中文、英文术语、链接和较长技术栈，排版引擎需要在保持语义完整的前提下自动分页，不能让任何一段文字被固定高度裁切。'.repeat(10) + '【自我评价结束】'
    },

    empty: {
      fullname: '空白测试',
      age: '',
      phone: '13600136000',
      email: '',
      jobIntention: '',
      address: '',
      website: '',
      education: [{ start: '', end: '', school: '', major: '', courses: '' }],
      experience: [{ start: '', end: '', company: '', position: '', description: '' }],
      projects: [{ start: '', end: '', name: '', role: '', description: '' }],
      campus: [],
      papers: [],
      patents: [],
      copyrights: [],
      skills: '',
      honors: '',
      certificates: '',
      selfIntro: ''
    }
  };
})();
