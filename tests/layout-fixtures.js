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
      fullname: '顾清川',
      age: '31',
      politicalStatus: '群众',
      phone: '13700137000',
      email: 'qingchuan.gu@example.com',
      jobIntention: '后端平台工程师 / 技术负责人',
      address: '上海市浦东新区',
      website: 'https://portfolio.example.com/works/backend-platform-and-data-infrastructure',
      education: [
        {
          start: '2012-09',
          end: '2016-06',
          school: '东南理工大学',
          major: '计算机科学与技术',
          courses: '数据结构、操作系统、计算机网络、数据库系统、软件工程、分布式计算'
        },
        {
          start: '2016-09',
          end: '2019-06',
          school: '海州大学',
          major: '软件工程',
          courses: '服务架构、数据工程、性能工程、系统建模、工程管理'
        }
      ],
      experience: [
        {
          start: '2022-04',
          end: '至今',
          company: '云衡科技',
          position: '高级后端工程师 / 平台方向技术负责人',
          description: [
            '负责统一业务平台的服务治理和稳定性建设，平台覆盖订单、结算、权限、审计和运营分析五个业务域，为十余条产品线提供基础能力。带领 6 人小组完成服务边界梳理、接口治理、容量规划和关键链路改造。',
            '主导权限与审计模块重构，将原先分散在各业务服务中的授权判断收敛到统一策略层。针对高频查询设计本地缓存与 Redis 二级缓存，并通过批量授权和异步审计写入降低数据库压力。改造后权限接口平均响应时间从 260ms 下降到 95ms，审计数据延迟从分钟级缩短到 10 秒以内。',
            '推动发布流程标准化，建立静态检查、单元测试、接口契约测试和关键路径冒烟测试组成的发布门禁。每次变更新增自动差异报告和异常回放入口，生产问题可以按请求号、业务单号和发布时间快速定位。连续两个季度核心服务发布失败率保持在 3% 以下，平均恢复时间从 45 分钟降至 12 分钟。',
            '负责容量治理和成本优化，通过指标采集、慢查询分析和队列积压告警定位资源热点。将批量任务拆分为可恢复的分片作业，限制单次扫描规模并增加断点续跑能力。月结任务耗时由 5 小时缩短到 75 分钟，数据库峰值负载下降约 35%。',
            '参与团队工程能力建设，维护架构决策记录、故障处理手册和新人训练任务。每季度组织数据库切换、缓存故障和消息积压演练，推动值班记录转为可检索知识库，新成员可以在完成训练后独立承担常规值班。'
          ].join('\n\n')
        },
        {
          start: '2019-07',
          end: '2022-03',
          company: '星川数据',
          position: '后端开发工程师',
          description: [
            '负责实时结算和数据对账服务，服务电商与本地生活业务，日均处理订单事件约 300 万条。使用 Java、Spring Boot、Kafka 和 PostgreSQL 完成事件消费、状态机推进、差异识别和补偿任务。',
            '重新设计对账任务的分片与幂等机制，将商户、日期和业务类型组合为稳定分片键，失败任务可以按分片重试而无需全量扫描。针对跨天边界和时区问题补充状态快照，减少结算口径不一致。上线后人工补单量下降 70%，日终对账完成时间提前约 90 分钟。',
            '建立结算链路指标体系和告警规则，覆盖事件延迟、重复消费、状态停留时间和金额差异。与业务团队共同定义异常分级和处理预案，高风险差异会在 5 分钟内通知到值班人员，常规问题进入次日处理队列。',
            '参与数据库拆分和数据迁移，负责双写校验、灰度切流、回滚脚本和数据一致性核验。迁移覆盖 8 个核心表、约 4 亿条历史数据，整个过程分为三轮灰度，最终在没有影响线上结算的情况下完成任务。'
          ].join('\n\n')
        },
        {
          start: '2016-07',
          end: '2019-06',
          company: '远帆软件',
          position: '初级后端工程师',
          description: [
            '参与企业供应链管理系统开发，负责采购申请、审批流、库存预警和报表导出模块。使用 Spring MVC、MyBatis 和 MySQL 实现业务接口，并配合前端完成权限菜单与数据范围控制。',
            '将重复度较高的审批节点和条件表达式抽象为配置模型，使新增审批规则从修改代码调整为配置发布。梳理 20 余个历史接口的输入输出和异常码，补齐参数校验、事务边界和操作日志。',
            '负责慢查询治理，通过执行计划分析、索引调整和分页策略优化，使库存查询和大批量导出接口的响应时间稳定在可接受范围。编写部署手册和常见问题说明，协助测试团队建立核心流程回归清单。'
          ].join('\n\n')
        }
      ],
      projects: [
        {
          name: '多租户权限与审计平台',
          start: '2023-02',
          end: '2025-10',
          role: '技术负责人',
          description: [
            '平台面向集团内部产品线，统一处理租户隔离、角色继承、数据范围授权和操作审计。设计策略模型时将资源、动作、条件和环境属性分离，业务服务通过 SDK 或网关两种方式接入，避免重复实现权限判断。',
            '迁移阶段保留旧接口双读能力，逐步将历史角色和授权关系映射到新模型。开发差异扫描工具，对每个租户比较新旧判断结果，确认无差异后再切换流量。迁移覆盖 26 个应用和 40 万条授权关系。',
            '性能优化方面，引入责任链缓存、批量查询和热点策略预热，减少单次授权过程中的数据库往返。对高风险操作记录完整上下文，审计日志采用分区表和异步归档，既满足查询要求，也控制主库增长速度。',
            '项目上线后，权限配置错误率下降约 60%，新增业务接入时间从两周缩短到三天。后续将策略测试、灰度发布和回滚流程整理为平台标准能力，为其他基础服务提供参考。'
          ].join('\n\n')
        },
        {
          name: '实时结算与对账系统',
          start: '2020-05',
          end: '2022-03',
          role: '核心开发',
          description: [
            '系统负责接收订单与支付事件，完成实时结算、日终对账、差异识别和自动补偿。采用事件驱动架构，通过 Kafka 解耦业务生产方与结算消费方，状态数据保存在 PostgreSQL，热点任务使用 Redis 协调分片。',
            '重点处理重复消息、乱序事件、跨天边界和部分失败。每个业务事件携带稳定幂等键，状态流转必须满足明确的前置条件，补偿任务使用独立队列并限制并发，避免故障恢复时再次放大数据库压力。',
            '建立金额守恒、漏单、重复单和状态停留时间等指标，按业务线、支付渠道和商户维度提供监控面板。对高风险差异建立 5 分钟告警，对低风险差异自动进入次日核对流程。'
          ].join('\n\n')
        },
        {
          name: '内部开发者平台与发布流水线',
          start: '2024-06',
          end: '2025-03',
          role: '项目负责人',
          description: [
            '为团队提供统一项目模板、环境申请、数据库变更、发布审批和回滚入口。项目模板内置日志、指标、健康检查、配置规范和基础测试，减少新服务初始化时重复搭建的工作。',
            '将发布流程拆分为构建、制品扫描、测试环境验证、灰度发布和生产观察五个阶段，每个阶段产生结构化结果并关联代码提交。支持按服务和版本查询发布记录，也可以从异常告警直接跳转到相关变更。',
            '平台上线后，新服务初始化时间由两天缩短到半天，数据库变更遗漏和配置错误明显减少。后续补充值班交接和故障复盘模板，使发布记录、告警和复盘文档可以相互关联。'
          ].join('\n\n')
        },
        {
          name: '数据质量巡检与异常追踪',
          start: '2021-08',
          end: '2022-01',
          role: '后端负责人',
          description: [
            '面向数据仓库和业务数据库建立质量规则，支持空值率、唯一性、枚举范围、波动区间和跨表一致性检查。任务可以按分钟、小时或天调度，检查结果统一写入质量事件表。',
            '异常事件包含规则、数据范围、首次发现时间、影响对象和处理记录，支持从告警直接查看问题样本。通过规则分组和重复事件合并减少告警噪音，并将修复结果反馈为后续规则调整依据。'
          ].join('\n\n')
        },
        {
          name: '统一消息与事件通知平台',
          start: '2023-08',
          end: '2024-05',
          role: '后端负责人',
          description: [
            '将短信、邮件、站内信和即时消息渠道收敛为统一通知服务，业务方通过模板编号、接收人和上下文参数发起通知。平台负责模板渲染、渠道选择、发送限流、失败重试和最终状态回传，减少各业务重复对接不同供应商。',
            '设计消息幂等和优先级模型，将验证码、交易结果和运营触达分到不同队列，避免营销流量影响关键通知。对供应商超时、限频和内容审核失败建立可配置的重试策略，长时间失败后自动切换备用渠道并记录切换原因。',
            '提供通知记录查询、模板灰度、发送量监控和渠道质量报表。项目上线后，新业务接入通知能力的平均时间由三天缩短到半天，重复发送和漏发问题显著减少，关键通知的到达率提升到 99.6%。',
            '在项目后期补充容灾演练，模拟消息积压、模板服务异常和主供应商不可用场景。通过暂停低优先级流量、切换备用渠道和自动补发保证核心交易通知不受影响。'
          ].join('\n\n')
        },
        {
          name: '工程指标与告警治理',
          start: '2022-06',
          end: '2023-01',
          role: '核心开发',
          description: [
            '梳理核心服务的请求量、错误率、响应时间、资源使用率和业务成功率指标，统一指标命名、标签和采集方式。将应用日志中的请求号与调用链、发布记录和业务单号关联，缩短问题定位时的信息查找时间。',
            '重新设计告警分级与聚合规则，高风险故障立即通知，可自愈的短时波动进入观察队列，重复告警按服务和错误类型合并。为每个核心告警补充处理手册、负责人和升级路径，减少值班过程中的不确定操作。',
            '治理完成后，生产告警数量下降约 45%，有效告警处理时间缩短一半以上。团队可以在同一个面板中看到问题影响范围、最近变更和推荐处理步骤，也可以从告警直接回放相关请求。'
          ].join('\n\n')
        }
      ],
      campus: [
        {
          name: '研究生工程实践与开源社区',
          start: '2016-09',
          end: '2019-05',
          role: '技术分享组织者',
          description: '组织服务治理和数据库性能主题分享，维护内部示例代码与排错手册，参与校园开源项目的基础设施建设。'
        }
      ],
      papers: [
        {
          title: '面向突发流量的任务分片与弹性调度方法',
          journal: '计算机应用研究',
          date: '2021-09',
          authorOrder: '第 1 作者',
          indexType: '核心',
          doi: 'https://doi.org/10.1000/example-platform-scheduling'
        }
      ],
      patents: [
        {
          name: '一种基于分片快照的任务恢复方法',
          number: 'CN2023XXXXXXX.X',
          date: '2024-06',
          type: '发明',
          status: '授权',
          inventorOrder: '第 1 发明人'
        }
      ],
      copyrights: [
        {
          name: '统一权限与审计服务平台',
          number: '2024SRXXXXXXX',
          date: '2024-11'
        }
      ],
      skills: 'Java, Spring Boot, Python, FastAPI, PostgreSQL, MySQL, Redis, Kafka, Docker, Kubernetes, Prometheus, OpenTelemetry, Linux, Git',
      honors: '集团年度技术贡献奖\n平台稳定性专项一等奖\n优秀项目负责人\n季度工程效率改进奖\n内部技术分享优秀讲师\n优秀毕业研究生',
      certificates: '软件设计师\nPMP 项目管理专业人士\nCET-6\n云计算平台运维工程师\n信息安全管理体系基础培训',
      selfIntro: [
        '具备从业务分析、系统设计到上线运营的完整后端工程经验，长期负责高并发交易、权限审计和数据平台类系统。习惯先明确边界和失败路径，再通过小步灰度、可观测性和回滚机制控制变更风险。',
        '在团队协作中重视文档、测试和知识传递，能够把复杂问题拆解为可执行的工程任务，并推动跨团队达成一致。面对不确定需求时，会先通过原型、数据分析和灰度方案缩小风险，再安排完整实现，避免一次性投入过多后才发现方向偏差。',
        '长期保持技术复盘习惯，会记录关键决策的背景、替代方案和后续观察指标。希望在新的业务环境中继续负责平台建设、稳定性和工程效率，承担更完整的技术规划与团队协作职责，并持续把复杂系统变简单、把事情做完整。'
      ].join('\n\n')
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
    },

    // 英文简历夹具：正文英文（含长单词与长网址），日期用 2022-09 / 至今 这类中文输入，
    // 用于验证 options.lang='en' 时板块标题、字段标签、日期与页脚全部转为英文且不越界。
    english: {
      fullname: 'Alex Chen',
      age: '29',
      politicalStatus: '',
      phone: '+86 138 0013 8000',
      email: 'alex.chen@example.com',
      jobIntention: 'Senior Backend Engineer · Platform & Reliability',
      address: 'Chengdu, China',
      website: 'https://example.com/portfolio/backend-platform-observability-and-distributed-systems',
      education: [
        {
          start: '2014-09',
          end: '2018-06',
          school: 'Southwest University of Science and Technology',
          major: 'Software Engineering',
          courses: 'Data Structures, Operating Systems, Distributed Systems, Database Internals'
        },
        {
          start: '2018-09',
          end: '2021-06',
          school: 'Zhejiang University',
          major: 'Computer Science',
          courses: 'Service Governance, Stream Processing, Storage Engines'
        }
      ],
      experience: [
        {
          start: '2024-07',
          end: '至今',
          company: 'Cloudspruce Data',
          position: 'Senior Backend Engineer',
          description: [
            'Owned the data-permission service used by more than twenty business modules, replacing per-team authorization logic with a single policy engine and an auditable decision trail.',
            'Designed cache invalidation and graceful degradation strategies, cutting the P95 latency of authorization checks from 420 ms to 180 ms while keeping correctness under partial outages.',
            'Drove automated regression coverage for the critical path, reducing the release verification window from two hours to twenty-five minutes.'
          ].join('\n')
        },
        {
          start: '2021-07',
          end: '2024-06',
          company: 'Farhill Networks',
          position: 'Backend Engineer',
          description: [
            'Built an event-driven settlement pipeline processing tens of millions of transactions per day, with idempotent retries, backpressure handling and end-to-end reconciliation reports.',
            'Introduced observability dashboards correlating traces, deployment records and business identifiers, shortening incident triage from minutes to seconds in most cases.',
            'Mentored two junior engineers and wrote the internal guide for on-call handover, failure review and post-incident follow-up.'
          ].join('\n')
        }
      ],
      projects: [
        {
          name: 'Unified Notification and Event Delivery Platform',
          start: '2023-08',
          end: '2024-05',
          role: 'Technical lead',
          description: [
            'Consolidated SMS, email, in-app and instant-messaging channels behind one delivery service with templating, channel selection, rate limiting and delivery receipts.',
            'Separated verification codes, transaction results and marketing traffic into independent queues so that promotional bursts could never delay critical notifications.',
            'Added configurable retry policies for provider timeouts and content-review rejections, with automatic failover to a backup channel and a recorded reason for every switch.'
          ].join('\n')
        },
        {
          name: 'Release Platform and Progressive Delivery',
          start: '2022-01',
          end: '2022-12',
          role: 'Backend owner',
          description: [
            'Split the release flow into build, artifact scanning, staging verification, canary rollout and production observation, with structured results linked back to each commit.',
            'Cut new-service bootstrap time from two days to half a day and made configuration drift and migration omissions visible before deployment.'
          ].join('\n')
        }
      ],
      campus: [
        {
          name: 'Graduate Engineering Practice and Open Source Community',
          start: '2019-09',
          end: '2021-05',
          role: 'Organizer',
          description: 'Ran monthly sessions on service governance and database performance, maintained sample repositories and troubleshooting notes.'
        }
      ],
      papers: [
        {
          title: 'Elastic Sharding and Scheduling for Burst-Traffic Workloads',
          journal: 'Journal of Applied Computing',
          date: '2021-09',
          authorOrder: 'First author',
          indexType: 'Core',
          doi: 'https://doi.org/10.1000/example-elastic-sharding'
        }
      ],
      patents: [
        {
          name: 'Task Recovery Method Based on Sharded Snapshots',
          number: 'CN2023XXXXXXX.X',
          date: '2024-06',
          type: 'Invention',
          status: 'Granted',
          inventorOrder: 'First inventor'
        }
      ],
      copyrights: [
        {
          name: 'Unified Permission and Audit Platform',
          number: '2024SRXXXXXXX',
          date: '2024-11'
        }
      ],
      skills: 'Java, Spring Boot, Python, PostgreSQL, Redis, Kafka, Kubernetes, Prometheus, OpenTelemetry, Linux',
      honors: 'Annual Technical Contribution Award\nPlatform Stability First Prize\nOutstanding Project Owner\nEngineering Efficiency Improvement Award',
      certificates: 'Software Designer\nPMP\nCET-6\nCloud Platform Operations Engineer',
      selfIntro: 'Backend engineer with end-to-end experience from requirement analysis and system design to production operations, focused on high-concurrency transaction, permission and data platforms. Prefers to clarify boundaries and failure paths first, then control change risk through small canary rollouts, observability and rollback plans.'
    }
  };
})();
