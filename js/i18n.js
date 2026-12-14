// ResumeCraft 界面语言（默认中文，可切英文）
// 两套机制：
//   1) 静态文案：按「中文原文 → 英文」精确匹配，遍历文本节点与 placeholder/title/aria-label/alt 替换；
//      切换回中文时用节点原文缓存还原。改 HTML 里的中文文案时记得同步这里的键。
//   2) 动态文案：JS 生成的内容统一走 t('key', {var})，两语言都写在 PHRASES 里，避免中文散落在逻辑里。
// 只影响界面文案，不影响简历正文（简历内容与模板排版仍按用户填写/模板自身语言）。
(function () {
  'use strict';

  var LANG_KEY = 'resumecraft.lang';
  var SUPPORTED = ['zh', 'en'];
  var lang = 'zh';

  var STATIC_EN = {
    // 失败反馈
    '重试': 'Retry',
    '复制诊断信息': 'Copy diagnostics',
    '重试失败项': 'Retry failed',
    // 启动页
    '本地工作台 · 无服务器': 'Local workspace · No server',
    '界面语言': 'Interface language',
    '切换后立即生效，界面文案与简历排版（板块标题、字段标签、日期格式）一并切换；正文仍是你填写的原文。':
      'Applies immediately — interface copy and the résumé layout (section titles, field labels, date formats) all switch together; your own body text stays as written.',
    '把经历写成作品': 'Turn experience into a portfolio',
    '一份简历，': 'One résumé, ',
    '可以有很多种说法。': 'many ways to tell it.',
    '为不同岗位准备不同稿件，共用同一套真实经历。左侧管理稿件，中间专注填写，右侧实时看到排版与分页。':
      'Keep a separate manuscript for each role, all sharing one set of real experience. Manage manuscripts on the left, write in the middle, and watch pagination update live on the right.',
    '14 套版式': '14 templates',
    '多稿件管理': 'Multiple manuscripts',
    '实时分页': 'Live pagination',
    '开始': 'Start',
    '新建简历': 'New résumé',
    '填写稿件名称，选择一套版式，从空白开始': 'Name the manuscript, pick a template, start from blank',
    '导入草稿': 'Import draft',
    '读取之前导出的 JSON，恢复全部稿件与版式': 'Load an exported JSON and restore every manuscript and template',
    'ResumeCraft · 纯前端简历工作台': 'ResumeCraft · front-end résumé workspace',
    '草稿格式 v2 · 支持多稿件、头像与全部动态经历': 'Draft format v2 · multiple manuscripts, photo and all dynamic entries',

    // 工作区外壳
    '本地工作区': 'Local workspace',
    '打开稿件列表': 'Open manuscript list',
    '打开预览': 'Open preview',
    '导入草稿 JSON': 'Import draft JSON',
    '导入': 'Import',
    '把全部稿件保存为一个 JSON 文件': 'Save every manuscript as one JSON file',
    '保存草稿': 'Save draft',
    '打印功能暂未开放': 'Printing is not available yet',
    '打印': 'Print',
    '暂未开放': 'Not yet',
    '下载 PDF': 'Download PDF',
    '稿件': 'Manuscripts',
    '新建稿件': 'New manuscript',
    '搜索稿件': 'Search manuscripts',
    '搜索稿件名称、姓名或模板': 'Search by manuscript name, person, or template',
    '清除搜索': 'Clear search',
    '排序稿件': 'Sort manuscripts',
    '默认顺序': 'Default order',
    '最近修改': 'Last modified',
    '按名称': 'Name',
    '升序': 'Ascending',
    '降序': 'Descending',
    '切换排序方向': 'Toggle sort direction',
    '置顶稿件': 'Pin manuscript',
    '取消置顶': 'Unpin',
    '已置顶': 'Pinned',
    '设置': 'Settings',
    '未命名稿件': 'Untitled manuscript',
    '版式': 'Template',
    '仅本次会话': 'This session only',
    '编辑历史': 'Edit history',
    '撤销': 'Undo',
    '重做': 'Redo',
    '撤销 (Ctrl+Z)': 'Undo (Ctrl+Z)',
    '重做 (Ctrl+Shift+Z)': 'Redo (Ctrl+Shift+Z)',
    '字数统计': 'Text stats',
    '统计正文与描述，不含日期、联系方式、编号与图片': 'Counts body text and descriptions; excludes dates, contact details, numbers and images',
    '偏长提示': 'Over suggested length',
    '暂无偏长字段': 'No fields over the suggested length',
    '建议值仅作提示，不影响保存与导出。': 'Suggested limits are advisory only; saving and export are unaffected.',
    '岗位对照': 'Job match',
    '粘贴 JD，检查关键词覆盖': 'Paste a JD to check keyword coverage',
    '按岗位描述提取关键词，只提示缺失项，不自动改写简历': 'Pulls keywords from the job description; only flags gaps, never rewrites your résumé',
    '打开': 'Open',
    '岗位描述（JD）': 'Job description (JD)',
    '粘贴岗位描述，例如：负责……熟悉……': 'Paste a job description, e.g. responsibilities… requirements…',
    '分析匹配': 'Analyze match',

    // 表单：基本信息
    '基本信息': 'Basics',
    '头像': 'Photo',
    '点击上传头像': 'Click to upload',
    '头像预览': 'Photo preview',
    '支持JPG、PNG格式，建议尺寸1:1': 'JPG or PNG · square works best',
    '姓名': 'Name',
    '请输入您的姓名': 'Your full name',
    '年龄': 'Age',
    '请输入您的年龄': 'Your age',
    '年龄需在16-65岁之间': 'Age must be between 16 and 65',
    '政治面貌': 'Political affiliation',
    '如岗位有要求再填写（如中共党员、共青团员、群众等）': 'Only if the posting asks for it',
    '体制内信息（可选）': 'Civil service details (optional)',
    '籍贯': 'Native place',
    '出生年月': 'Date of birth',
    '民族': 'Ethnicity',
    '如：四川成都': 'e.g. Sichuan, Chengdu',
    '如：1998.05': 'e.g. 1998.05',
    '如：汉族': 'e.g. Han',
    '仅报考体制内岗位时填写，留空不会显示在简历中。': 'Fill in only for civil-service roles; leave blank to omit it from the résumé.',
    '推荐人（可选）': 'References (optional)',
    '国企、事业单位或需要背调的岗位可按需添加；默认不输出空板块，可在「投递显示」中整块隐藏。':
      'Add references for state-owned employers, public institutions or background checks; empty sections stay hidden and the whole block can be turned off under “Show on résumé”.',
    '添加推荐人': 'Add reference',
    '自定义栏目（可选）': 'Custom sections (optional)',
    '用于行业特殊信息，例如「教学成果」「行业资质」；填写标题和多行内容，显示在所有标准栏目之后。留空不会输出。':
      'Use this for industry-specific information such as teaching outputs or licenses. Add a title and multi-line content; it appears after all standard sections. Empty sections are omitted.',
    '添加自定义栏目': 'Add custom section',
    '栏目标题': 'Section title',
    '例如：行业资质 / 教学成果': 'e.g. Industry licenses / Teaching outputs',
    '栏目内容': 'Section content',
    '例如：注册安全工程师（2023）': 'e.g. Registered Safety Engineer (2023)',
    '每行一条，支持换行；每条显示为独立段落。': 'One item per line; line breaks become separate paragraphs.',
    '单位': 'Organization',
    '与本人关系': 'Relationship',
    '电话': 'Phone',
    '邮箱': 'Email',
    '备注': 'Note',
    '备注（可选）': 'Note (optional)',
    '例如：张伟': 'e.g. Zhang Wei',
    '例如：技术总监': 'e.g. Engineering Director',
    '例如：某某科技有限公司': 'e.g. Acme Technology',
    '例如：前直属上级': 'e.g. Former manager',
    '例如：13800000000': 'e.g. 13800000000',
    '例如：referee@example.com': 'e.g. referee@example.com',
    '例如：工作日晚上方便电话联系': 'e.g. Weekday evenings are best for a call',
    '联系电话': 'Phone',
    '请输入您的联系电话': 'Your phone number',
    '请输入有效的电话号码': 'Enter a valid phone number',
    '电子邮箱': 'Email',
    '请输入您的电子邮箱': 'Your email address',
    '请输入有效的电子邮箱': 'Enter a valid email address',
    '求职意向': 'Target role',
    '请输入您的求职意向，例如：前端开发工程师': 'e.g. Frontend Engineer',
    '请输入求职意向': 'Enter your target role',
    '求职期望（可选）': 'Job preferences (optional)',
    '期望城市': 'Preferred city',
    '期望薪资': 'Expected salary',
    '到岗时间': 'Availability',
    '如：成都': 'e.g. Chengdu',
    '如：15-20K / 面议': 'e.g. 15-20K / negotiable',
    '如：一个月内': 'e.g. within one month',
    '留空不会显示在简历中。': 'Leave blank to omit it from the résumé.',
    '地址': 'Location',
    '请输入您的居住地址': 'Your city or address',
    '个人网站/作品集': 'Website / portfolio',
    '例如：https://yourportfolio.com': 'e.g. https://yourportfolio.com',
    '学术主页': 'Academic homepage',
    '例如：https://scholar.google.com/citations?user=...': 'e.g. https://scholar.google.com/citations?user=...',
    '请输入有效的网址': 'Enter a valid URL',
    '投递显示': 'Show on résumé',
    '全部显示': 'All shown',
    '照片': 'Photo',
    '调整': 'Adjust',
    '个人信息': 'Personal info',
    '籍贯/出生/民族': 'Native place / birth / ethnicity',
    '推荐人': 'References',
    '可选板块': 'Optional sections',
    '只影响这份简历，内容仍保留': 'Only affects this résumé; content stays saved',
    '执业资质': 'Professional licenses',
    '学术成果': 'Academic output',
    '荣誉奖项': 'Honors',
    '照片、年龄与板块可隐藏；单条经历用工具条「隐藏」按钮隐藏':
      'Photo, age and sections can be hidden; hide a single entry with the “Hide” button in its toolbar',
    '国际投递：隐藏个人信息': 'International: hide personal info',
    '外企或海外申请通常不附照片、年龄、政治面貌；国内岗位可按需保留。':
      'International employers usually expect no photo, age or political affiliation; keep them when a local posting asks.',
    '栏目顺序': 'Section order',
    '拖动调整简历上的板块先后，仅影响这份稿件':
      'Drag to reorder sections on the résumé — this manuscript only',
    '拖动手柄上下移动；置灰的板块当前模板不显示。点「恢复默认」回到模板设计顺序。':
      'Drag a handle up or down. Greyed sections are not shown by this template. Choose “Reset” to restore the template order.',
    '恢复默认': 'Reset',
    '样式': 'Style',
    '字体': 'Fonts',
    '主标题': 'Name title',
    '条目标题': 'Entry title',
    '副标题': 'Subtitle',
    '正文': 'Body',
    '姓名': 'Name',
    '教育经历、工作经历等板块标题': 'Education, experience and other section headings',
    '公司、学校、项目名': 'Company, school or project names',
    '求职意向、职位、专业、日期': 'Target role, job title, major, dates',
    '描述、列表、联系方式、标签': 'Descriptions, lists, contact details, tags',
    '按层级选择字体，默认全部跟随模板；修改会保留可撤销记录。':
      'Choose a font for each layer. All layers follow the template by default, and changes can be undone.',
    '关闭字体设置': 'Close font settings',
    '强调色': 'Accent color',
    '字号': 'Text size',
    '版式': 'Layout',
    '页面目标': 'Page target',
    '自定义': 'Custom',
    '模板默认': 'Template default',

    // 表单：教育 / 经历 / 项目 / 校园
    '教育经历': 'Education',
    '点击本卡片右下角「添加经历」创建第一条；学习形式、双学位、辅修、GPA 等均可选。': 'Use the add button at the bottom right of this card to create the first entry; study mode, double degree, minor and GPA are all optional.',
    '开始年月': 'Start',
    '例如：2018-09': 'e.g. 2018-09',
    '请输入有效的开始年月（格式：YYYY-MM）': 'Enter a valid start date (YYYY-MM)',
    '结束年月': 'End',
    '例如：2022-06，在读请填至今': 'e.g. 2022-06, or “present”',
    '请输入有效的结束年月且不早于开始年月': 'End must be valid and not earlier than start',
    '学校名称': 'School',
    '请输入学校名称': 'Enter the school name',
    '专业': 'Major',
    '请输入专业名称': 'Enter the major',
    '学习形式': 'Study mode',
    '统招': 'Full-time',
    '自考': 'Self-taught',
    '在职': 'Part-time',
    '双学位专业': 'Double degree',
    '辅修专业': 'Minor',
    '例如：金融学（可选）': 'e.g. Finance (optional)',
    '例如：英语（可选）': 'e.g. English (optional)',
    '主修课程': 'Coursework',
    '请输入主修课程，用逗号分隔': 'Key courses, comma-separated',
    '排名': 'Rank',
    '例如：3.8/4.0': 'e.g. 3.8/4.0',
    '例如：5/120 或 前10%': 'e.g. 5/120 or top 10%',
    '课程成绩': 'Course grades',
    '例如：数据结构 95、算法 92，用逗号分隔': 'e.g. Data Structures 95, Algorithms 92',
    '管理幅度（可选）': 'Management scope (optional)',
    '团队人数': 'Team size',
    '例如：20 人': 'e.g. 20 people',
    '汇报对象': 'Reports to',
    '例如：CTO': 'e.g. CTO',
    '预算范围': 'Budget',
    '例如：500 万': 'e.g. 5M',
    '营收范围': 'Revenue',
    '例如：1.2 亿': 'e.g. 120M',
    '删除': 'Remove',
    '添加经历': 'Add entry',
    '应届模式': 'Entry-level mode',
    '没有实习？开启后把重点放到项目、校园和技能': 'No internship? Focus on projects, campus and skills',
    '没有实习，也能写出有说服力的简历': 'No internship? You can still build a convincing résumé',
    '把课程项目、竞赛、社团/志愿和自学成果写进对应板块；实习经历可以留空。': 'Put coursework, competitions, societies, volunteering and self-taught work in the matching sections; experience can stay empty.',
    '写一个课程项目': 'Add a coursework project',
    '补充校园经历': 'Add campus experience',
    '补充专业技能': 'Add skills',
    '还没有实习经历？': 'No internship yet?',
    '可以先留空，去写上面的课程项目；项目能展示你解决过什么问题。': 'Leave it blank for now and add a coursework project above; projects show what you can solve.',
    '去写项目': 'Add a project',
    '我是应届生 / 暂无实习，开启应届模式': 'I am a new grad / have no internship — start in entry-level mode',
    '实习/工作经历': 'Experience',
    '点击本卡片右下角「添加经历」创建第一条，再填写公司、职位与工作内容；可以继续添加多条。': 'Use the add button at the bottom right of this card to create the first entry, then fill in company, role and work; add more entries as needed.',
    '公司/机构名称': 'Company / organization',
    '请输入公司/机构名称': 'Enter the company or organization',
    '职位': 'Role',
    '请输入职位名称': 'Enter the job title',
    '工作描述': 'Description',
    '请描述您的工作职责和成就，使用具体数据和案例': 'Responsibilities and results — back them with numbers and examples',
    '项目经历': 'Projects',
    '点击右下角「添加项目」创建条目，再填写项目内容、职责与成果；配图和链接可选。': 'Use “Add project” at the bottom right to create an entry, then describe the project, your role and results; images and links are optional.',
    '项目名称': 'Project',
    '请输入项目名称': 'Enter the project name',
    '角色与职责': 'Role',
    '请输入您在项目中担任的角色': 'Your role on the project',
    '例如：2022-03': 'e.g. 2022-03',
    '例如：2022-06，进行中请填至今': 'e.g. 2022-06, or “present”',
    '项目描述与成果': 'Description & results',
    '请描述项目内容、您的贡献和成果': 'What you built, what you owned, what it achieved',
    '项目配图': 'Project images',
    '最多 4 张 · 自动压缩': 'Up to 4 · auto-compressed',
    '添加配图': 'Add images',
    '项目链接': 'Project links',
    '相关链接（可选）': 'Links (optional)',
    '项目主页、仓库或作品页': 'Live site, repo, or portfolio page',
    '添加链接': 'Add link',
    '链接名称（可选）': 'Link label (optional)',
    '添加项目': 'Add project',
    '校园经历': 'Campus',
    '点击右下角「添加校园经历」创建条目；学生工作、社团、志愿服务、教学经历都可以填。': 'Use “Add campus entry” at the bottom right to create an entry; student work, societies, volunteering and teaching all fit here.',
    '科研基金与会议': 'Research funding & conferences',
    '点击右下角「添加科研基金」或「添加学术会议」创建条目；基金填名称、资助机构和角色，会议填名称、主办方和报告角色。科研项目与教学经历分别填在「项目经历」「校园经历」。':
      'Use “Add research grant” or “Add academic conference” at the bottom right to create an entry; for a grant, fill in the name, funder and role; for a conference, fill in the name, host and presentation role. Research projects and teaching go under Projects and Campus.',
    '添加科研基金': 'Add research grant',
    '添加学术会议': 'Add academic conference',
    '科研基金': 'Research grant',
    '学术会议': 'Academic conference',
    '类型': 'Type',
    '名称': 'Name',
    '基金名称或会议名称': 'Grant or conference name',
    '角色/身份': 'Role',
    '例如：主持人、参与人 / 口头报告、海报': 'e.g. PI, co-investigator / oral, poster',
    '机构/主办方': 'Institution / host',
    '例如：国家自然科学基金委员会 / MICCAI': 'e.g. NSFC / MICCAI',
    '说明': 'Details',
    '请描述基金情况、会议报告或相关成果': 'Describe the grant, conference presentation or related output',
    '活动名称': 'Activity',
    '请输入活动名称': 'Enter the activity name',
    '担任职务': 'Position held',
    '请输入您担任的职务': 'The position you held',
    '活动描述与成果': 'Description & results',
    '请描述活动内容、您的贡献和成果': 'What the activity was and how you contributed',
    '添加校园经历': 'Add campus entry',

    // 表单：论文 / 专利 / 著作权
    '论文 / 专利 / 著作权': 'Papers / patents / copyrights',
    '分别点击「添加论文」「添加专利」「添加著作权」创建条目；可添加多条，空内容不会出现在简历上。': 'Use “Add paper”, “Add patent” and “Add copyright” to create entries; add as many as needed. Empty entries are hidden.',
    '论文': 'Papers',
    '论文标题': 'Paper title',
    '请输入论文标题': 'Enter the paper title',
    '发表期刊 / 会议': 'Journal / conference',
    '请输入期刊或会议名称': 'Journal or conference name',
    '发表时间': 'Published',
    '作者排序': 'Authorship',
    '例如：第1作者、通讯作者': 'e.g. first author, corresponding author',
    '检索类型': 'Indexed in',
    '请选择': 'Select',
    '核心': 'Core (CN)',
    '其他': 'Other',
    'DOI 链接': 'DOI link',
    '引用格式': 'Citation',
    '引用格式，例如：Zhang Y, et al. Nature, 2024, 625: 1-8': 'Citation, e.g. Zhang Y, et al. Nature, 2024, 625: 1-8',
    '期刊分区': 'Journal quartile',
    '例如：中科院1区 / JCR Q1': 'e.g. CAS Q1 / JCR Q1',
    '影响因子': 'Impact factor',
    '例如：8.6': 'e.g. 8.6',
    '通讯作者': 'Corresponding author',
    '添加论文': 'Add paper',
    '专利': 'Patents',
    '专利名称': 'Patent title',
    '请输入专利名称': 'Enter the patent title',
    '专利号': 'Patent no.',
    '例如：CN2023XXXXXX.X': 'e.g. CN2023XXXXXX.X',
    '授权时间': 'Granted',
    '例如：2023-06': 'e.g. 2023-06',
    '专利类型': 'Patent type',
    '发明': 'Invention',
    '实用新型': 'Utility model',
    '外观设计': 'Design',
    '法律状态': 'Legal status',
    '授权': 'Granted',
    '实质审查': 'Under examination',
    '发明人排序': 'Inventor order',
    '例如：第1发明人': 'e.g. first inventor',
    '添加专利': 'Add patent',
    '著作权': 'Copyrights',
    '软件名称': 'Software',
    '请输入软件名称': 'Enter the software name',
    '登记号': 'Reg. no.',
    '例如：2023SRXXXXXX': 'e.g. 2023SRXXXXXX',
    '添加著作权': 'Add copyright',

    // 表单：技能 / 证书 / 自评
    '技能与证书': 'Skills & certificates',
    '点击「添加专业技能」「添加荣誉证书」「添加技能证书」逐条添加；技能和证书右侧「详情」可补充分类、熟练度或发证机构、编号、年份，空行不会输出。': 'Use “Add skill”, “Add honor” and “Add certificate” to add rows; open “Details” beside a skill or certificate to add a category, proficiency, issuer, number or year. Empty rows are not rendered.',
    '专业技能': 'Skills',
    '例如：JavaScript': 'e.g. JavaScript',
    '添加专业技能': 'Add skill',
    '技能详情': 'Skill details',
    '证书详情': 'Certificate details',
    '详情': 'Details',
    '分类，例如：前端': 'Category, e.g. Frontend',
    '分类': 'Category',
    '熟练度': 'Proficiency',
    '不标注': 'Not specified',
    '精通': 'Expert',
    '熟练': 'Proficient',
    '掌握': 'Familiar',
    '了解': 'Basic',
    '荣誉证书': 'Honors',
    '例如：国家奖学金（2021年）': 'e.g. National Scholarship (2021)',
    '添加荣誉证书': 'Add honor',
    '技能证书': 'Certificates',
    '例如：大学英语六级（CET-6）': 'e.g. CET-6',
    '添加技能证书': 'Add certificate',
    '发证机构，例如：教育部考试中心': 'Issuing authority, e.g. Ministry of Education',
    '证书编号（可选）': 'Certificate no. (optional)',
    '证书编号（选填）': 'Certificate no. (optional)',
    '发证年份': 'Year issued',
    '编号': 'No.',
    '年份（可选）': 'Year (optional)',
    '语言能力': 'Languages',
    '点击「添加语言」逐条添加；没有语言能力可以留空，不会输出空板块。': 'Use “Add language” to add rows; leave it blank if not applicable — empty entries are not rendered.',
    '添加语言': 'Add language',
    '语言': 'Language',
    '例如：英语': 'e.g. English',
    '水平 / 等级': 'Level',
    '例如：CET-6 / 流利': 'e.g. CET-6 / Fluent',
    '证书 / 分数': 'Certificate / score',
    '例如：580 / IELTS 7.0': 'e.g. 580 / IELTS 7.0',
    '执业资质（可选）': 'Professional licenses (optional)',
    '点击右下角「添加执业资质」创建条目；医生、律师、教师等执业资格填写后并入简历的证书板块。': 'Use “Add license” at the bottom right to create an entry; licenses for medicine, law, teaching, etc. are shown with certificates.',
    '添加执业资质': 'Add license',
    '资质名称': 'License name',
    '例如：医师执业证书': 'e.g. Medical Practitioner License',
    '职称/级别': 'Title / level',
    '例如：主治医师': 'e.g. Attending Physician',
    '证书编号': 'License number',
    '例如：1101XXXXXXXXXX': 'e.g. 1101XXXXXXXXXX',
    '发证机构': 'Issuing authority',
    '例如：成都市卫生健康委员会': 'e.g. Chengdu Health Commission',
    '取得时间': 'Issued',
    '例如：2021-07': 'e.g. 2021-07',
    '有效期至': 'Valid until',
    '例如：2026-07': 'e.g. 2026-07',
    '长期有效': 'No expiry',
    '执业范围': 'Scope of practice',
    '例如：内科专业 / 全科医学': 'e.g. Internal medicine / General practice',
    '自我评价': 'Summary',
    '请简要介绍自己的优势、职业规划等': 'Briefly: your strengths and where you want to go',
    '转行支持（可选）': 'Career transition (optional)',
    '跨行业求职时补充可迁移技能、培训经历与职业空窗说明；没有内容可以留空，不会输出空板块。': 'For a career change, add transferable skills, training and a career-break note; leave blank if not applicable — empty sections are not rendered.',
    '可迁移技能': 'Transferable skills',
    '写能带到新岗位的能力，例如沟通协作、数据分析、项目推进；与上面的专业技能分开显示。': 'List strengths that carry over to a new role, such as communication, data analysis or project delivery; shown separately from professional skills.',
    '例如：跨团队沟通': 'e.g. Cross-team communication',
    '添加可迁移技能': 'Add transferable skill',
    '培训经历': 'Training',
    '点击右下角「添加培训经历」创建条目；可填写培训名称、机构、时间与内容。': 'Use “Add training” at the bottom right to create an entry with name, provider, dates and details.',
    '添加培训经历': 'Add training',
    '培训名称': 'Training name',
    '例如：数据分析实战训练营': 'e.g. Data analytics bootcamp',
    '机构 / 平台': 'Provider / platform',
    '例如：Coursera / 某培训中心': 'e.g. Coursera / a training center',
    '例如：2024-03': 'e.g. 2024-03',
    '例如：2024-06': 'e.g. 2024-06',
    '培训内容（可选）': 'Training details (optional)',
    '例如：完成 6 个真实数据集分析，结业项目获评优秀': 'e.g. Completed 6 real-world dataset projects; capstone rated excellent',
    '职业空窗说明（可选）': 'Career break (optional)',
    '简短说明空窗原因与这段时间做了什么，避免招聘方猜测；没有空窗可以留空。': 'Briefly explain the gap and what you did during it; leave blank if not applicable.',
    '例如：2024 年因家庭原因休息半年，期间完成数据分析培训并持续做开源项目': 'e.g. Took six months off in 2024 for family reasons, completed data analytics training and kept contributing to open source',
    '转行补充': 'Career transition',

    // 预览区
    'Live preview': 'Preview',
    '实时预览': 'Live preview',
    '预览缩放': 'Preview zoom',
    '缩小预览': 'Zoom out',
    '恢复为适应窗口': 'Fit to window',
    '放大预览': 'Zoom in',
    '上一页': 'Previous page',
    '下一页': 'Next page',
    '选择页码': 'Choose page',

    // 新建稿件
    '新建一份简历稿件': 'New manuscript',
    '先给稿件起个名字，再挑一套版式。模板封面使用示例内容展示真实效果，创建后表单保持空白。':
      'Name it first, then pick a template. Covers use sample content; the form starts empty.',
    '关闭': 'Close',
    '稿件名称': 'Manuscript name',
    '例如：后端开发 · 成都': 'e.g. Backend · Chengdu',
    '请填写稿件名称': 'Enter a manuscript name',
    '选择版式': 'Choose a template',
    '封面为示例内容，仅用于比较风格；所有模板均支持照片、中英文与自动分页': 'Covers use sample content, for style comparison only; all templates support photos, Chinese/English and automatic pagination',
    '套可用': 'available',
    '没有符合筛选条件的模板': 'No templates match these filters',
    '清除筛选': 'Clear filters',
    '同一份稿件可在左侧随时复制成多个版本': 'Duplicate a manuscript into variants from the left panel at any time',
    '取消': 'Cancel',
    '创建并开始填写': 'Create & start',

    // 设置
    '本机设置': 'Local settings',
    '所有设置只影响这台电脑，不会上传。': 'These settings apply to this computer only and are never uploaded.',
    '本机自动保存': 'Local autosave',
    '开启后，稿件内容会保存在浏览器中；重新打开时自动恢复，仍有“保存草稿”按钮可导出 JSON。':
      'When on, manuscripts are stored in this browser and restored when you come back. “Save draft” still exports JSON.',
    '自动保存状态': 'Autosave status',
    '已关闭': 'Off',
    '当前稿件': 'Manuscripts',
    '完成': 'Done',
    '键盘快捷键': 'Keyboard shortcuts',
    '点「修改」后按下新的组合键，至少需要 Ctrl 或 Alt；浏览器保留的 Ctrl+N、Ctrl+T、Ctrl+W 无法拦截。':
      'Click “Change”, then press the new combination. It must include Ctrl or Alt; Ctrl+N, Ctrl+T and Ctrl+W are reserved by the browser and cannot be captured.',
    '快捷键只保存在这台电脑': 'Shortcuts are stored on this computer only',
    '按 Ctrl+/ 随时打开；组合键可在左下角「设置」里修改。':
      'Press Ctrl+/ any time; change combinations under Settings at the bottom left.',

    // 导入
    '确认文件内容，再选择如何放入当前工作区。': 'Check the file, then choose how to add it to this workspace.',
    '已读取 0 份稿件': 'Read 0 manuscripts',
    '覆盖当前全部稿件': 'Replace all manuscripts',
    '导入文件成为唯一内容，适合换设备后完整恢复。':
      'The imported file becomes the only content — best for restoring on another device.',
    '追加到现有列表': 'Append to the list',
    '保留当前稿件，把导入内容按顺序加到后面。': 'Keeps the current manuscripts and adds the imported ones after them.',
    '导入并打开': 'Import & open',

    // 导出
    '选择要导出的稿件。每次下载会打包成一个 ZIP，内含分开版本与合并版本。':
      'Choose the manuscripts to export. Each download is packed into one ZIP holding a separate set and a merged set.',
    '全选': 'Select all',
    '已选 0 份': '0 selected',
    'ZIP 内含两个文件夹：「分开版本」每页一个 PDF；「合并版本」每份稿件只合自己的页面（不跨稿件合并）。当前导出为图片型 PDF，排版与右侧预览一致。头像若指向本地文件（如 text.png），导出时无法嵌入，请在该稿件重新上传一次头像。':
      'The ZIP holds two folders: “Separate” with one PDF per page, and “Merged” where each manuscript merges only its own pages. Exports are image-based PDFs laid out exactly like the preview. An avatar pointing to a local file (e.g. text.png) cannot be embedded — re-upload it in that manuscript.',
    '打包下载': 'Download ZIP',

    // 确认 / 重命名 / 菜单
    '确认操作': 'Confirm',
    '确认删除': 'Delete',
    '重命名稿件': 'Rename manuscript',
    '只改左栏显示的名字，不影响简历内容和模板。': 'Changes only the name shown in the left rail, not the résumé content or template.',
    '保存': 'Save',
    '重命名': 'Rename',
    '复制稿件': 'Duplicate',
    '删除稿件': 'Delete',
    '切换模板': 'Switch template',
    '只换版式，不改内容：姓名、经历、技能等填好的内容全部保留，换模板后按新版式重新分页。':
      'Layout only — everything you filled in (name, experience, skills) is kept and re-paginated in the new template.',
    '内容与页数会按新模板重新排版': 'Content is re-flowed and paginated for the new template',
    '使用此模板': 'Use this template',
    '选择年月': 'Choose month',
    '选择年份': 'Choose year',
    '年份': 'Year',
    '月份': 'Month',
    '年': 'Year',
    '月': 'Month',
    '清空': 'Clear',
    '确定': 'Done',
    '查看': 'Review',
    '至今': 'Present',
    '拖动排序': 'Drag to reorder',
    '上移': 'Move up',
    '下移': 'Move down',
    '点击选择年月（可留空）': 'Click to choose a month (optional)',
    '点击选择年份（可留空）': 'Click to choose a year (optional)',
    '日期均可不填；点击输入框选择年月，结束时间可选「至今」。':
      'All dates are optional. Click a date field to choose a month; choose Present for an end date that is ongoing.'
  };

  var PHRASES = {
    'app.title': { zh: 'ResumeCraft - 简历工作台', en: 'ResumeCraft - Résumé workspace' },
    'lang.zh': { zh: '中文', en: '中文' },
    'lang.en': { zh: 'EN', en: 'English' },

    'time.justNow': { zh: '刚刚', en: 'just now' },
    'meta.pages': { zh: ' · {n} 页', en: ' · {n} p' },

    'editor.untitled': { zh: '未命名稿件', en: 'Untitled manuscript' },
    'editor.template': { zh: '版式', en: 'Template' },
    'template.none': { zh: '未选择版式', en: 'No template' },

    'save.saving': { zh: '正在保存…', en: 'Saving…' },
    'save.sessionOnly': { zh: '仅本次会话', en: 'This session only' },
    'save.autosave': { zh: '本机自动保存', en: 'Autosave on this computer' },
    'save.savedAt': { zh: '已保存 · {time}', en: 'Saved · {time}' },
    'save.restored': { zh: '已恢复本机草稿', en: 'Local draft restored' },
    'save.failed': { zh: '自动保存失败', en: 'Autosave failed' },
    'save.quota': { zh: '本机保存空间不足，请下载草稿 JSON 备份', en: 'Local storage is full — export a JSON backup' },
    'save.unavailable': { zh: '当前浏览器无法使用本机保存', en: 'This browser cannot store drafts locally' },
    'save.on': { zh: '已开启本机自动保存', en: 'Local autosave is on' },
    'save.off': { zh: '已关闭本机自动保存', en: 'Local autosave is off' },
    'save.offTitle': { zh: '关闭本机自动保存？', en: 'Turn off local autosave?' },
    'save.offMessage': {
      zh: '关闭后刷新页面就不再保留当前稿件，已写入这台电脑的草稿也会清除。建议先下载草稿 JSON。',
      en: 'After turning it off, refreshing the page no longer keeps the current manuscripts, and drafts already saved on this computer are cleared. Export a JSON backup first.'
    },
    'save.offOk': { zh: '关闭并清除', en: 'Turn off & clear' },

    'settings.statusOn': { zh: '已开启', en: 'On' },
    'settings.statusOff': { zh: '已关闭', en: 'Off' },
    'settings.autosaveOn': { zh: '本机自动保存 · 已开启', en: 'Autosave on · this PC' },
    'settings.autosaveOff': { zh: '本地自动保存已关闭', en: 'Local autosave off' },
    'settings.count': { zh: '{n} 份', en: '{n} saved' },

    'display.allShown': { zh: '全部显示', en: 'All shown' },
    'display.hiddenCount': { zh: '已隐藏 {n} 项', en: '{n} hidden' },
    'management.summaryTeam': { zh: '团队 {value}', en: 'Team {value}' },
    'management.summaryReports': { zh: '汇报 {value}', en: 'Reports to {value}' },
    'management.summaryBudget': { zh: '预算 {value}', en: 'Budget {value}' },
    'management.summaryRevenue': { zh: '营收 {value}', en: 'Revenue {value}' },

    'style.templateDefault': { zh: '模板默认', en: 'Template default' },
    'style.fontHint': { zh: '调整字号会重新分页 · 当前 {n} 页', en: 'Text size reflows pages · {n} now' },
    'style.scaleAria': { zh: '字号 {n}%', en: 'Text size {n}%' },
    'style.decrease': { zh: '减小字号', en: 'Decrease text size' },
    'style.increase': { zh: '增大字号', en: 'Increase text size' },
    'style.reset': { zh: '恢复 100%', en: 'Reset to 100%' },
    'font.role.name': { zh: '主标题', en: 'Name title' },
    'font.role.heading': { zh: '栏目标题', en: 'Section headings' },
    'font.role.entry': { zh: '条目标题', en: 'Entry titles' },
    'font.role.subtitle': { zh: '副标题', en: 'Subtitles' },
    'font.role.body': { zh: '正文', en: 'Body text' },
    'font.preset.template': { zh: '跟随模板', en: 'Template default' },
    'font.preset.sans': { zh: '现代无衬线', en: 'Modern sans' },
    'font.preset.serif': { zh: '人文衬线', en: 'Humanist serif' },
    'font.preset.hei': { zh: '黑体', en: 'Hei (sans)' },
    'font.preset.song': { zh: '宋体', en: 'Song (serif)' },
    'font.preset.kai': { zh: '楷体', en: 'Kai (brush)' },
    'font.preset.fangsong': { zh: '仿宋', en: 'FangSong' },
    'font.preset.mono': { zh: '等宽', en: 'Monospace' },
    'font.reset': { zh: '恢复默认', en: 'Reset fonts' },
    'font.resetHint': { zh: '把所有层级恢复为跟随模板', en: 'Reset every layer to the template default' },
    'pagePlan.auto': { zh: '自动分页', en: 'Auto' },
    'pagePlan.warn': { zh: '一页·提示', en: '1 page · hint' },
    'pagePlan.fit': { zh: '一页·压缩', en: '1 page · fit' },
    'pagePlan.autoState': { zh: '自动', en: 'Auto' },
    'pagePlan.targetState': { zh: '{n} / {target} 页', en: '{n} / {target} p' },
    'pagePlan.autoHint': { zh: '按内容自动分页，不限制页数。', en: 'Automatic pagination, no page limit.' },
    'pagePlan.within': { zh: '当前 1 页，符合目标。', en: '1 page — on target.' },
    'pagePlan.over': { zh: '当前 {n} 页，超过目标 1 页；可尝试压缩或删减内容。', en: '{n} pages — over the 1-page target. Try fitting or trim content.' },
    'pagePlan.fitOk': { zh: '已压缩到 {scale}%，当前 1 页。', en: 'Fitted to {scale}% — 1 page.' },
    'pagePlan.fitOver': { zh: '已压缩到 {scale}%，当前仍 {n} 页；可重新压缩或删减内容。', en: 'Fitted to {scale}% — still {n} pages. Try again or trim content.' },
    'pagePlan.fitting': { zh: '正在尝试压缩…', en: 'Trying to fit…' },
    'pagePlan.fitAlready': { zh: '当前已是 1 页，无需压缩。', en: 'Already one page — no fitting needed.' },
    'pagePlan.fitSuccess': { zh: '已压缩到 {scale}%，当前 1 页。', en: 'Fitted to {scale}% — now one page.' },
    'pagePlan.fitFailed': { zh: '最低 {min}% 仍需多页，建议删减内容。', en: 'Still multiple pages at {min}% — trim content instead.' },
    'pagePlan.fitError': { zh: '压缩失败，请稍后重试。', en: 'Could not fit pages — try again.' },
    'pagePlan.fitStale': { zh: '内容或稿件已变化，请重新压缩。', en: 'Content or manuscript changed — fit again.' },
    'pagePlan.badgeTitle': { zh: '当前 {n} 页，目标 {target} 页', en: '{n} pages, target {target}' },
    'pagePlan.badgeText': { zh: '{n} / {target} 页', en: '{n} / {target} p' },
    'variant.default': { zh: '模板默认', en: 'Template default' },
    'variant.skill': { zh: '技能显示', en: 'Skills' },
    'variant.inline': { zh: '单行', en: 'Inline' },
    'variant.columns': { zh: '双列', en: 'Two columns' },
    'variant.date': { zh: '日期格式', en: 'Date format' },
    'variant.dateMonth': { zh: '2024年9月', en: 'Sep 2024' },
    'variant.experience': { zh: '经历版式', en: 'Experience' },
    'variant.timeline': { zh: '时间线', en: 'Timeline' },
    'variant.none': { zh: '当前模板没有可切换的版式', en: 'No layout options for this template' },

    'section.education': { zh: '教育背景', en: 'Education' },
    'section.skills': { zh: '技能特长', en: 'Skills' },
    'section.languages': { zh: '语言能力', en: 'Languages' },
    'section.transition': { zh: '转行补充', en: 'Career transition' },
    'section.experience': { zh: '实习/工作经历', en: 'Experience' },
    'section.projects': { zh: '项目经历', en: 'Projects' },
    'section.research': { zh: '科研基金与会议', en: 'Research funding & conferences' },
    'section.campus': { zh: '校园经历', en: 'Campus' },
    'section.papers': { zh: '论文发表', en: 'Publications' },
    'section.patents': { zh: '专利', en: 'Patents' },
    'section.copyrights': { zh: '软件著作权', en: 'Copyrights' },
    'section.honors': { zh: '荣誉奖项', en: 'Honors' },
    'section.certificates': { zh: '证书与资质', en: 'Certificates & Licenses' },
    'section.selfIntro': { zh: '自我评价', en: 'Summary' },
    'section.referees': { zh: '推荐人', en: 'References' },
    'entryMode.toggleTitle': { zh: '没有实习？开启后把重点放到项目、校园和技能', en: 'No internship? Focus on projects, campus and skills' },
    'entryMode.standardHelp': { zh: '点击本卡片右下角「添加经历」创建第一条，再填写公司、职位与工作内容；可以继续添加多条。', en: 'Use the add button at the bottom right of this card to create the first entry, then fill in company, role and work; add more entries as needed.' },
    'entryMode.help': { zh: '没有实习可以留空；先写课程项目、校园经历和技能，也能体现能力。', en: 'No internship? Leave it blank and start with coursework, campus work and skills — they still show what you can do.' },
    'entryMode.count': { zh: '已有：项目 {projects} · 校园 {campus} · 技能 {skills}', en: 'Have: {projects} projects · {campus} campus · {skills} skills' },
    'entryMode.on': { zh: '已开启应届模式：先写项目、校园和技能', en: 'Entry-level mode on: start with projects, campus and skills' },
    'entryMode.off': { zh: '已关闭应届模式', en: 'Entry-level mode off' },
    'order.default': { zh: '默认顺序', en: 'Template order' },
    'order.custom': { zh: '已自定义', en: 'Custom order' },
    'order.notRendered': { zh: '该模板不显示', en: 'Hidden here' },
    'entry.moved': { zh: '已移到第 {n} 位', en: 'Moved to position {n}' },
    'history.undone': { zh: '已撤销', en: 'Undone' },
    'history.redone': { zh: '已重做', en: 'Redone' },

    'rail.empty': {
      zh: '还没有稿件<br>点击右上角 + 新建',
      en: 'No manuscripts yet<br>Use + in the top right to create one'
    },
    'rail.actions': { zh: '稿件操作', en: 'Manuscript actions' },
    'rail.noResults': { zh: '没有匹配的稿件', en: 'No matching manuscripts' },
    'rail.clearSearch': { zh: '清除搜索', en: 'Clear search' },
    'rail.sortTitle': { zh: '排序稿件', en: 'Sort manuscripts' },
    'rail.sortManual': { zh: '默认顺序', en: 'Default order' },
    'rail.sortUpdated': { zh: '最近修改', en: 'Last modified' },
    'rail.sortName': { zh: '按名称', en: 'Name' },
    'rail.sortAsc': { zh: '升序', en: 'Ascending' },
    'rail.sortDesc': { zh: '降序', en: 'Descending' },
    'rail.sortDirection': { zh: '切换排序方向', en: 'Toggle sort direction' },
    'a11y.removeSkill': { zh: '删除技能', en: 'Remove skill' },
    'a11y.removeHonor': { zh: '删除荣誉', en: 'Remove honor' },
    'a11y.removeCertificate': { zh: '删除证书', en: 'Remove certificate' },
    'stats.title': { zh: '字数统计', en: 'Text stats' },
    'stats.chars': { zh: '{n} 字', en: '{n} chars' },
    'stats.charOne': { zh: '{n} 字', en: '{n} char' },
    'stats.unit': { zh: '字', en: 'chars' },
    'stats.total': { zh: '总字数', en: 'Total' },
    'stats.note': { zh: '统计正文与描述，不含日期、联系方式、编号与图片', en: 'Counts body text and descriptions; excludes dates, contact details, numbers and images' },
    'stats.over': { zh: '{n} 字，建议不超过 {limit} 字', en: '{n} chars — suggested limit {limit}' },
    'stats.overCount': { zh: '{n} 处偏长', en: '{n} over suggested length' },
    'stats.warningTitle': { zh: '偏长提示', en: 'Over suggested length' },
    'stats.none': { zh: '暂无偏长字段', en: 'No fields over the suggested length' },
    'stats.advisory': { zh: '建议值仅作提示，不影响保存与导出。', en: 'Suggested limits are advisory only; saving and export are unaffected.' },
    'stats.close': { zh: '关闭', en: 'Close' },
    'stats.section.basic': { zh: '基本信息', en: 'Basics' },
    'stats.section.educationExperience': { zh: '教育与经历', en: 'Education & experience' },
    'stats.section.projectsCampus': { zh: '项目与校园', en: 'Projects & campus' },
    'stats.section.researchAcademic': { zh: '科研与学术', en: 'Research & academic' },
    'stats.section.skillsSummary': { zh: '技能与自评', en: 'Skills & summary' },
    'stats.field.experience': { zh: '工作描述', en: 'Work description' },
    'stats.field.project': { zh: '项目描述', en: 'Project description' },
    'stats.field.campus': { zh: '校园经历描述', en: 'Campus description' },
    'stats.field.research': { zh: '科研说明', en: 'Research description' },
    'stats.field.courses': { zh: '主修课程', en: 'Courses' },
    'stats.field.courseGrades': { zh: '课程成绩', en: 'Course grades' },
    'stats.field.selfIntro': { zh: '自我评价', en: 'Summary' },
    'stats.quantifyTitle': { zh: '成果量化', en: 'Quantified results' },
    'stats.quantifySummary': { zh: '{done} / {total} 条描述含数字', en: '{done}/{total} with numbers' },
    'stats.quantifyCount': { zh: '{n} 条待量化', en: '{n} need numbers' },
    'stats.quantifyNote': { zh: '数字、比例、规模或时长都算量化；仅提示。', en: 'Numbers, percentages, scale or duration count; advisory only.' },
    'stats.quantifyItem': { zh: '待补充量化', en: 'Needs numbers' },
    'stats.quantifyAll': { zh: '所有描述都含数字或规模。', en: 'Every description includes a number or scale.' },
    'stats.quantifyEmpty': { zh: '暂无经历或项目描述可检查。', en: 'No experience or project descriptions to check yet.' },
    'stats.quantifyHint': { zh: '量化提示：可补「耗时降低 40%」「服务 10 万用户」「交付 3 个项目」', en: 'Quantify it: e.g. “40% faster”, “100k users”, “delivered 3 projects”' },
    'guide.trigger': { zh: '写作引导', en: 'Writing guide' },
    'guide.triggerTitle': { zh: '查看示例、句式和建议长度', en: 'See an example, patterns and suggested length' },
    'guide.subtitle': { zh: '示例 · 句式 · 建议长度', en: 'Example · patterns · length' },
    'guide.exampleLabel': { zh: '示例', en: 'Example' },
    'guide.patternsLabel': { zh: '可套用句式', en: 'Patterns to adapt' },
    'guide.length': { zh: '建议 {min}–{max} 字', en: 'Suggested {min}–{max} characters' },
    'guide.limit': { zh: '上限 {limit} 字，仅提示', en: 'Limit {limit}; advisory only' },
    'guide.note': { zh: '示例不会自动写入，请按真实经历改写。', en: 'Examples are not auto-filled; adapt them to your experience.' },
    'guide.title.experience': { zh: '工作描述', en: 'Work description' },
    'guide.tip.experience': { zh: '按「做了什么 → 怎么做 → 结果」写，把数字放在结果里。', en: 'Write what you did, how you did it, and the result — put the number in the result.' },
    'guide.example.experience': { zh: '负责订单服务重构，使用缓存与异步队列，把接口 P95 从 800ms 降到 180ms，支撑日均 10 万单。', en: 'Rebuilt the order service with caching and async queues, cutting API P95 from 800 ms to 180 ms and supporting 100k orders a day.' },
    'guide.pattern.experience.1': { zh: '负责【业务/模块】，使用【技术/方法】，将【指标】从【A】优化到【B】。', en: 'Owned [scope], used [method/tool], and moved [metric] from [A] to [B].' },
    'guide.pattern.experience.2': { zh: '主导【项目/流程】，协调【对象】，交付【结果/规模】。', en: 'Led [project/process], coordinated [people], and delivered [result/scale].' },
    'guide.title.projects': { zh: '项目描述', en: 'Project description' },
    'guide.tip.projects': { zh: '先写问题和你的角色，再写方案与上线后的变化。', en: 'Start with the problem and your role, then the solution and what changed after launch.' },
    'guide.example.projects': { zh: '为解决报表加载慢的问题，主导前端分片渲染与接口缓存，首屏时间从 6s 降到 1.8s，覆盖 3 个业务线。', en: 'To fix slow report loading, led split rendering and API caching, cutting first paint from 6 s to 1.8 s across three business lines.' },
    'guide.pattern.projects.1': { zh: '为解决【问题】，设计/实现【方案】，上线后【结果】。', en: 'To solve [problem], designed/implemented [solution]; after launch, [result].' },
    'guide.pattern.projects.2': { zh: '在【项目】中负责【模块】，使用【技术】，支撑【规模】。', en: 'Owned [module] in [project], used [tech], and supported [scale].' },
    'guide.title.campus': { zh: '校园经历', en: 'Campus experience' },
    'guide.tip.campus': { zh: '写清组织规模、你的动作和覆盖人数，不必写成流水账。', en: 'Show the team size, what you did and how many people you reached — skip the diary version.' },
    'guide.example.campus': { zh: '组织 12 人志愿者团队完成迎新活动，协调场地与物料，服务 800 余名新生。', en: 'Organized a 12-person volunteer team for orientation, coordinating venue and materials for 800+ new students.' },
    'guide.pattern.campus.1': { zh: '组织/参与【活动】，负责【职责】，覆盖/服务【人数】。', en: 'Organized/joined [activity], owned [responsibility], and reached [number] people.' },
    'guide.pattern.campus.2': { zh: '协调【资源/人员】，完成【结果】，获得【反馈】。', en: 'Coordinated [resources/people], delivered [result], and earned [feedback].' },
    'guide.title.research': { zh: '科研说明', en: 'Research description' },
    'guide.tip.research': { zh: '写课题、方法、样本/实验和产出，基金与会议可各用一条。', en: 'Cover the topic, method, samples/experiments and output; use one entry per grant or conference.' },
    'guide.example.research': { zh: '围绕低成本传感器数据融合，设计轻量校准方法，完成 3 组实验，形成 1 篇会议论文。', en: 'Worked on low-cost sensor fusion, designed a lightweight calibration method, ran three experiments and produced one conference paper.' },
    'guide.pattern.research.1': { zh: '围绕【课题】，采用【方法】，完成【实验/样本】，形成【论文/专利/报告】。', en: 'Studied [topic], applied [method], completed [experiments/samples], and produced [paper/patent/report].' },
    'guide.pattern.research.2': { zh: '参与【基金/项目】，负责【任务】，产出【结果】。', en: 'Joined [grant/project], owned [task], and delivered [result].' },
    'guide.title.selfIntro': { zh: '自我评价', en: 'Summary' },
    'guide.tip.selfIntro': { zh: '用「方向 + 代表成果 + 求职意向」三段，别重复经历全文。', en: 'Use three beats: direction, a representative result, and what you want next; do not repeat every bullet.' },
    'guide.example.selfIntro': { zh: '3 年后端开发经验，擅长 Python 与高并发服务；主导过日均 10 万单的订单系统重构，希望继续做平台稳定性方向。', en: 'Backend engineer with 3 years of experience in Python and high-concurrency services; led a 100k-orders-a-day order system rebuild; looking to focus on platform reliability.' },
    'guide.pattern.selfIntro.1': { zh: '【年限/方向】经验，擅长【技能】；代表成果【结果】；希望【求职方向】。', en: '[Years/field] experience; strong in [skills]; representative result [result]; seeking [direction].' },
    'guide.pattern.selfIntro.2': { zh: '我关注【领域】，做过【项目】，能【能力】。', en: 'I focus on [field], built [project], and can [capability].' },
    'jd.summaryEmpty': { zh: '粘贴 JD，检查关键词覆盖', en: 'Paste a JD to check keyword coverage' },
    'jd.summaryPending': { zh: 'JD 已填写，点击分析匹配', en: 'JD added — analyze to see gaps' },
    'jd.summaryGap': { zh: '已覆盖 {covered} / {total}，{missing} 个待补充', en: '{covered} of {total} covered · {missing} to add' },
    'jd.summaryAll': { zh: '已覆盖全部 {total} 个关键词', en: 'All {total} keywords covered' },
    'jd.summaryNone': { zh: '暂未识别到明确关键词', en: 'No clear keywords found yet' },
    'jd.open': { zh: '打开', en: 'Open' },
    'jd.close': { zh: '收起', en: 'Close' },
    'jd.analyze': { zh: '分析匹配', en: 'Analyze match' },
    'jd.clear': { zh: '清空', en: 'Clear' },
    'jd.inputLabel': { zh: '岗位描述（JD）', en: 'Job description (JD)' },
    'jd.placeholder': { zh: '粘贴岗位描述，例如：负责……熟悉……', en: 'Paste a job description, e.g. responsibilities… requirements…' },
    'jd.sessionNote': { zh: '随稿保存', en: 'Saved with draft' },
    'jd.tooShort': { zh: 'JD 太短，至少粘贴一段岗位职责或要求。', en: 'Paste a fuller job description — at least a few responsibilities or requirements.' },
    'jd.noKeywords': { zh: '没有识别到明确关键词。试试补充技能、工具或方法名称。', en: 'No clear keywords found. Try adding skills, tools, or methods.' },
    'jd.score': { zh: '关键词覆盖', en: 'Keyword coverage' },
    'jd.coveredOf': { zh: '已覆盖 {covered} / {total}', en: '{covered} of {total} covered' },
    'jd.covered': { zh: '已覆盖', en: 'Covered' },
    'jd.missing': { zh: '建议补充', en: 'To add' },
    'jd.count': { zh: '{n} 个', en: '{n}' },
    'jd.emptyCovered': { zh: '还没有覆盖关键词', en: 'No keywords covered yet' },
    'jd.emptyMissing': { zh: '没有明显缺口', en: 'No obvious gaps' },
    'jd.clickHint': { zh: '点击「建议补充」里的词，跳到可补充的位置。', en: 'Click a word under “To add” to jump to where it can be added.' },
    'jd.foot': { zh: '按关键词字面匹配，仅作提示；同义词和上下文仍需自己判断。', en: 'Keyword matching is literal and advisory; check synonyms and context yourself.' },
    'jd.keywordAuto': { zh: '自动识别 · {n} 个关键词', en: 'Auto · {n} keywords' },
    'jd.keywordCustom': { zh: '已手动调整 · {n} 个关键词', en: 'Edited · {n} keywords' },
    'jd.keywordEdit': { zh: '编辑关键词', en: 'Edit keywords' },
    'jd.keywordDone': { zh: '完成', en: 'Done' },
    'jd.keywordReset': { zh: '恢复自动识别', en: 'Reset to auto' },
    'jd.keywordAddPlaceholder': { zh: '添加关键词，例如：LangChain', en: 'Add a keyword, e.g. LangChain' },
    'jd.keywordAdd': { zh: '添加', en: 'Add' },
    'jd.keywordHint': { zh: '删除误识别词，或补充 JD 中没有但想对照的词。', en: 'Remove wrong terms or add your own keywords.' },
    'jd.keywordEmpty': { zh: '还没有关键词，添加一个开始对照。', en: 'No keywords yet. Add one to start.' },
    'jd.keywordRemove': { zh: '删除关键词「{label}」', en: 'Remove “{label}”' },
    'jd.target.skills': { zh: '技能', en: 'Skills' },
    'jd.target.experience': { zh: '经历', en: 'Experience' },
    'jd.target.projects': { zh: '项目', en: 'Projects' },
    'jd.target.education': { zh: '教育', en: 'Education' },
    'jd.target.selfIntro': { zh: '自我评价', en: 'Summary' },
    'jd.targetHint': { zh: '可补充到「{target}」', en: 'Can be added under “{target}”' },
    'rail.pin': { zh: '置顶稿件', en: 'Pin manuscript' },
    'rail.unpin': { zh: '取消置顶', en: 'Unpin' },
    'rail.pinned': { zh: '已置顶', en: 'Pinned' },
    'toast.pinned': { zh: '已置顶「{name}」', en: 'Pinned “{name}”' },
    'toast.unpinned': { zh: '已取消置顶「{name}」', en: 'Unpinned “{name}”' },

    'toast.copied': { zh: '已复制为「{name}」', en: 'Duplicated as “{name}”' },
    'confirm.deleteTitle': { zh: '删除这份稿件？', en: 'Delete this manuscript?' },
    'confirm.deleteMessage': {
      zh: '「{name}」及其全部填写内容会被删除，此操作无法撤销。',
      en: '“{name}” and everything filled in will be deleted. This cannot be undone.'
    },
    'confirm.deleteOk': { zh: '删除稿件', en: 'Delete manuscript' },
    'toast.deleted': { zh: '稿件已删除', en: 'Manuscript deleted' },

    'name.required': { zh: '请填写稿件名称', en: 'Enter a manuscript name' },
    'name.tooLong': { zh: '稿件名称不能超过 40 个字符', en: 'Keep the name under 40 characters' },
    'name.duplicate': { zh: '已有同名稿件，请换一个名称', en: 'Another manuscript already uses that name' },
    'toast.renamed': { zh: '已重命名为「{name}」', en: 'Renamed to “{name}”' },
    'toast.templateChanged': {
      zh: '「{name}」已套用「{template}」，内容保持不变',
      en: '“{name}” now uses “{template}”, content unchanged'
    },
    'template.current': { zh: '当前', en: 'Current' },
    'template.switch': { zh: '切换模板', en: 'Switch template' },
    'template.apply': { zh: '使用此模板', en: 'Use this template' },
    'template.inUse': { zh: '当前模板', en: 'Already in use' },
    'template.onlyOne': { zh: '只有一套模板，暂时无法切换', en: 'Only one template is available' },
    'template.filterIndustry': { zh: '行业', en: 'Industry' },
    'template.filterStage': { zh: '求职阶段', en: 'Job stage' },
    'template.filterAll': { zh: '全部', en: 'All' },
    'template.fitTitle': { zh: '适合：{industries}；求职阶段：{stages}', en: 'Best for: {industries} · Job stage: {stages}' },
    'template.capabilityTitle': {
      zh: '结构：{structure}；章节顺序：{order}；证件照：{photo}；支持中英文；自动分页（内容超长自动续页）',
      en: 'Layout: {structure} · Section order: {order} · Photo: {photo} · Chinese & English · Auto pagination'
    },

    // 键盘快捷键（E11）：动作名、修改状态与提示
    'shortcut.save': { zh: '保存草稿', en: 'Save draft' },
    'shortcut.import': { zh: '导入草稿', en: 'Import draft' },
    'shortcut.download': { zh: '下载 PDF', en: 'Download PDF' },
    'shortcut.create': { zh: '新建稿件', en: 'New manuscript' },
    'shortcut.template': { zh: '切换模板', en: 'Switch template' },
    'shortcut.help': { zh: '快捷键说明', en: 'Shortcut help' },
    'shortcut.esc': { zh: '关闭弹窗 / 浮层', en: 'Close dialogs & popovers' },
    'shortcut.fixed': { zh: '固定', en: 'Fixed' },
    'shortcut.change': { zh: '修改', en: 'Change' },
    'shortcut.cancel': { zh: '取消', en: 'Cancel' },
    'shortcut.recording': { zh: '按下新的组合键…', en: 'Press the new shortcut…' },
    'shortcut.recordHint': { zh: 'Esc 取消', en: 'Esc to cancel' },
    'shortcut.conflict': { zh: '组合键 {combo} 已被「{name}」使用', en: '{combo} is already used by “{name}”' },
    'shortcut.invalid': { zh: '请使用字母、数字或 F1–F12，并至少包含 Ctrl 或 Alt', en: 'Use a letter, digit or F1–F12, with Ctrl or Alt held' },
    'shortcut.reserved': { zh: '浏览器保留了 {combo}，网页无法拦截', en: '{combo} is reserved by the browser and cannot be captured' },
    'shortcut.saved': { zh: '快捷键已改为 {combo}', en: 'Shortcut set to {combo}' },
    'shortcut.reset': { zh: '快捷键已恢复默认', en: 'Shortcuts restored to defaults' },
    'shortcut.defaultHint': { zh: '默认 {combo}', en: 'Default {combo}' },
    'shortcut.settingsHint': { zh: '可在左下角「设置」里修改', en: 'Change them under Settings at the bottom left' },

    'welcome.noteAutosave': {
      zh: '本机自动保存已开启。启动时会先检查这台电脑上的稿件；也可以随时导出 JSON 或导入备份。',
      en: 'Local autosave is on. On startup this computer’s manuscripts load first; you can still export JSON or import a backup any time.'
    },
    'welcome.noteSession': {
      zh: '内容只保存在当前页面。开启本机自动保存后可跨刷新恢复，也可以随时导出 JSON 到电脑。',
      en: 'Content lives in this page only. Turn on local autosave to keep it across refreshes, or export JSON to your computer.'
    },

    'create.noTemplates': { zh: '暂无可用模板', en: 'No templates available' },
    'create.coverFailed': { zh: '封面生成失败', en: 'Cover failed to render' },
    'create.selectTemplate': { zh: '请选择一个版式', en: 'Choose a template' },
    'create.available': { zh: '{n} 套可用', en: '{n} available' },
    'toast.created': { zh: '已创建「{name}」', en: 'Created “{name}”' },

    'import.fallbackName': { zh: '导入的简历', en: 'Imported résumé' },
    'import.restoredName': { zh: '恢复的简历', en: 'Restored résumé' },
    'import.invalidJson': { zh: '文件不是有效的 JSON', en: 'That file is not valid JSON' },
    'import.notObject': { zh: '草稿不是对象', en: 'The draft is not an object' },
    'import.noManuscripts': { zh: '草稿中没有可识别的稿件', en: 'No recognizable manuscripts in this draft' },
    'import.noValid': { zh: '草稿中没有有效的简历数据', en: 'No valid résumé data in this draft' },
    'import.summary': { zh: '已读取 {n} 份稿件', en: 'Read {n} manuscript(s)' },
    'import.failed': { zh: '导入失败：{message}', en: 'Import failed: {message}' },
    'import.readFailed': { zh: '草稿读取失败，请重试', en: 'Could not read the draft — try again' },
    'toast.imported': { zh: '已导入 {n} 份稿件{suffix}', en: 'Imported {n} manuscript(s){suffix}' },
    'toast.importedPathAvatar': {
      zh: '已导入 {n} 份稿件，其中 {m} 份头像指向本地文件，导出 PDF 时无法嵌入，请在各稿件重新上传一次头像',
      en: 'Imported {n} manuscript(s); {m} of them use a local-file avatar that cannot be embedded in PDF — re-upload those avatars'
    },
    'toast.importedFutureSchema': {
      zh: '已导入 {n} 份稿件；其中 {m} 份由更高版本创建，部分新字段可能无法识别，建议使用最新版本打开',
      en: 'Imported {n} manuscript(s); {m} came from a newer version, so some new fields may not be recognized — open them in the latest version'
    },
    'import.appendSuffix': { zh: '，追加到现有列表', en: ', appended to the list' },

    'export.none': { zh: '还没有可保存的稿件', en: 'No manuscripts to save yet' },
    'export.fileAll': { zh: 'ResumeCraft-全部稿件-', en: 'ResumeCraft-all-manuscripts-' },
    'toast.exported': { zh: '已导出 {n} 份稿件', en: 'Exported {n} manuscript(s)' },

    'download.empty': { zh: '还没有稿件', en: 'No manuscripts yet' },
    'download.selected': { zh: '已选 {n} 份', en: '{n} selected' },
    'download.selectAll': { zh: '全选', en: 'Select all' },
    'download.unselectAll': { zh: '取消全选', en: 'Clear selection' },
    'download.noManuscripts': { zh: '还没有可下载的稿件', en: 'No manuscripts to download yet' },
    'download.fileSafeName': { zh: '简历', en: 'resume' },
    'download.noPages': { zh: '没有可导出的页面', en: 'No pages to export' },
    'download.noPagesFor': { zh: '《{name}》没有可导出的页面', en: '“{name}” has no pages to export' },
    'download.selectAtLeastOne': { zh: '请至少选择一份稿件', en: 'Select at least one manuscript' },
    'download.pdfMissing': { zh: 'PDF 组件未加载，请刷新页面重试', en: 'PDF library not loaded — refresh the page' },
    'download.preparing': { zh: '正在准备排版…', en: 'Preparing layout…' },
    'download.generatingStep': { zh: '正在生成《{name}》（{index}/{total}）…', en: 'Generating “{name}” ({index}/{total})…' },
    'download.done': { zh: '已生成 PDF', en: 'PDF ready' },
    'download.failed': { zh: 'PDF 生成失败，请重试', en: 'PDF export failed — try again' },
    'download.allFailed': { zh: '全部稿件导出失败', en: 'All manuscripts failed to export' },
    'download.partialStatus': { zh: '已打包 {ok} 份，{failed} 份失败', en: '{ok} packaged, {failed} failed' },
    'download.partialToast': { zh: 'ZIP 已生成：{pages} 页，{failed} 份稿件失败', en: 'ZIP ready: {pages} pages, {failed} manuscript(s) failed' },
    'download.resultPartial': { zh: '部分稿件导出失败', en: 'Some manuscripts failed' },
    'download.resultFailed': { zh: '导出失败', en: 'Export failed' },
    'download.resultSummary': { zh: '成功 {ok} 份 · 失败 {failed} 份', en: '{ok} succeeded · {failed} failed' },
    'download.failurePage': { zh: '《{name}》第 {page} 页：{message}', en: '“{name}” page {page}: {message}' },
    'download.failureNoPage': { zh: '《{name}》：{message}', en: '“{name}”: {message}' },
    'download.retryFailed': { zh: '重试失败项', en: 'Retry failed' },
    'download.errorUnknown': { zh: '未知错误', en: 'Unknown error' },
    'download.unknownItem': { zh: '导出流程', en: 'Export' },
    'download.tainted': { zh: '有图片无法读取，导致无法生成 PDF', en: 'Some images cannot be read, so PDF export failed' },
    'download.skippedImages': { zh: 'PDF 已生成，但有 {n} 张本地图片（如头像）无法嵌入，请重新上传后再导出', en: 'PDF ready — {n} local image(s) such as avatars could not be embedded; re-upload them to include' },
    'download.packing': { zh: '正在打包 ZIP…', en: 'Packing ZIP…' },
    'download.zipFile': { zh: 'ResumeCraft-稿件包-', en: 'ResumeCraft-bundle-' },
    'download.folderSeparate': { zh: '分开版本', en: 'Separate' },
    'download.folderMerged': { zh: '合并版本', en: 'Merged' },
    'download.zipToast': { zh: '已打包下载：分开 {pages} 页 + 合并 {manuscripts} 份', en: 'ZIP ready: {pages} single pages + {manuscripts} per-manuscript PDFs' },
    'download.pageFile': { zh: '{name}-第{n}页', en: '{name}-page-{n}' },

    'preview.pageBadge': { zh: '{n} 页', en: '{n} p' },
    'preview.pagePrefix': { zh: '第', en: 'Page' },
    'preview.pageSuffix': { zh: '页', en: '' },
    'preview.rendering': { zh: '排版中…', en: 'Paginating…' },
    'preview.failed': { zh: '排版失败', en: 'Layout failed' },
    'preview.failedBody': { zh: '排版失败，请检查内容后重试。', en: 'Layout failed — check the content and try again.' },
    'preview.failedToast': { zh: '简历排版失败，请检查内容', en: 'Résumé layout failed — check the content' },
    'preview.errorReason': { zh: '原因：{message}', en: 'Reason: {message}' },
    'preview.errorHintKeep': { zh: '上一次成功预览已保留；可修正内容后重试。', en: 'The last successful preview is kept — fix the content and retry.' },
    'preview.errorHintEmpty': { zh: '当前没有可显示的预览；可修正内容后重试。', en: 'No preview is available — fix the content and retry.' },
    'preview.retry': { zh: '重试', en: 'Retry' },
    'preview.copyDiagnostics': { zh: '复制诊断信息', en: 'Copy diagnostics' },
    'preview.diagnosticsCopied': { zh: '诊断信息已复制', en: 'Diagnostics copied' },
    'preview.diagnosticsCopyFailed': { zh: '复制失败，请手动复制错误信息', en: 'Copy failed — copy the error message manually' },
    'preview.unknownError': { zh: '未知错误', en: 'Unknown error' },
    'preview.zoomFitTitle': { zh: '当前为适应窗口，页面已完整显示', en: 'Fit to window — the page is fully visible' },
    'preview.zoomResetTitle': { zh: '点击恢复适应窗口', en: 'Click to fit the window' },
    'preview.zoomAria': { zh: '{percent}%，{state}', en: '{percent}%, {state}' },
    'preview.zoomStateFit': { zh: '当前为适应窗口', en: 'fit to window' },
    'preview.zoomStateReset': { zh: '点击恢复适应窗口', en: 'click to fit the window' },

    'confirm.defaultTitle': { zh: '确认操作', en: 'Confirm' },
    'confirm.defaultOk': { zh: '确认', en: 'Confirm' },

    'toast.imageOnly': { zh: '请选择图片文件', en: 'Choose an image file' },
    'toast.projectImageLimit': { zh: '每个项目最多 {n} 张配图', en: 'Up to {n} images per project' },
    'toast.projectImageTooLarge': { zh: '配图超过 20MB，请先压缩', en: 'That image is over 20MB — compress it first' },
    'toast.projectImageReadFailed': { zh: '配图读取失败，请换一张', en: 'Could not read that image — try another' },
    'toast.projectImageProcessFailed': { zh: '配图处理失败，请换一张', en: 'Could not process that image — try another' },
    'toast.avatarProcessFailed': { zh: '头像处理失败，请换一张图', en: 'Could not process that photo — try another image' },
    'toast.avatarUnreadable': { zh: '头像图片无法读取', en: 'That image could not be read' },
    'toast.avatarLoadFailed': { zh: '头像读取失败', en: 'Could not read the image' },
    'form.projectImageAlt': { zh: '项目配图', en: 'Project image' },
    'form.removeProjectImage': { zh: '移除配图', en: 'Remove image' },
    'form.removeProjectLink': { zh: '移除链接', en: 'Remove link' },
    'form.projectLinkLabelPlaceholder': { zh: '链接名称（可选）', en: 'Link label (optional)' },
    'form.entryLinkLabel': { zh: '链接名称', en: 'Link label' },
    'form.entryLinkUrl': { zh: '链接地址', en: 'Link URL' },
    'form.removeEntryLink': { zh: '移除链接', en: 'Remove link' },
    'form.entryLinksEmpty': { zh: '未添加', en: 'None' },
    'form.entryLinksCount': { zh: '已填 {count} 条', en: '{count} added' },
    'form.deleteEntry': { zh: '确定要删除这条记录吗？', en: 'Remove this entry?' },
    'form.entryHide': { zh: '隐藏此条（不投递）', en: 'Hide this entry (not submitted)' },
    'form.entryShow': { zh: '取消隐藏此条', en: 'Unhide this entry' },
    'form.entryHideAction': { zh: '隐藏', en: 'Hide' },
    'form.entryShowAction': { zh: '取消隐藏', en: 'Unhide' },
    'form.entryHiddenBadge': { zh: '不投递', en: 'Not submitted' },
    'toast.entryHidden': { zh: '已隐藏「{name}」，预览与导出不再包含此条', en: 'Hidden “{name}” — preview and export will leave it out' },
    'toast.entryShown': { zh: '已取消隐藏「{name}」', en: '“{name}” is visible again' },
    'toast.entryHiddenLocate': { zh: '该条目已隐藏，取消隐藏后才能在预览中定位', en: 'This entry is hidden — unhide it to locate it in the preview' },
    'date.title': { zh: '选择年月', en: 'Choose month' },
    'date.yearTitle': { zh: '选择年份', en: 'Choose year' },
    'date.placeholder': { zh: '点击选择年月（可留空）', en: 'Click to choose a month (optional)' },
    'date.yearPlaceholder': { zh: '点击选择年份（可留空）', en: 'Click to choose a year (optional)' },
    'date.present': { zh: '至今', en: 'Present' },
    'validation.summary': { zh: '有 {n} 处日期或重复条目待确认', en: '{n} date or duplicate item(s) to review' },
    'validation.rangeOrder': { zh: '结束时间早于开始时间', en: 'End date is earlier than start date' },
    'validation.overlap': { zh: '与第 {n} 条时间重叠，请确认是否并行', en: 'Overlaps with item {n} — confirm this is intentional' },
    'validation.duplicate': { zh: '与第 {n} 条内容重复', en: 'Looks like a duplicate of item {n}' }
  };

  var TEMPLATE_EN = {
    '1': 'Professional Sidebar',
    '2': 'Minimal Mono',
    '3': 'Cream Caramel',
    '4': 'Ink & Gold',
    '5': 'Vivid Orange',
    '6': 'Serif Magazine',
    '7': 'Midnight Minimal',
    '8': 'Pine Fresh',
    '9': 'Vermilion',
    '10': 'Celadon Classic',
    '11': 'Academic CV',
    '12': 'Executive Brief',
    '13': 'Skilled Trades',
    '14': 'Portfolio'
  };

  // 模板选择用的结构化标签文案；键与 template-manifest.js 的 industries / stages 一一对应
  var TEMPLATE_META = {
    industry: {
      general: { zh: '通用', en: 'General' },
      tech: { zh: '互联网技术', en: 'Tech' },
      finance: { zh: '金融商务', en: 'Finance' },
      public: { zh: '国企行政', en: 'Public sector' },
      academic: { zh: '教育学术', en: 'Education' },
      medical: { zh: '医疗护理', en: 'Healthcare' },
      creative: { zh: '设计内容', en: 'Creative' },
      skilled: { zh: '制造技能', en: 'Skilled trades' }
    },
    stage: {
      campus: { zh: '校招应届', en: 'Campus' },
      experienced: { zh: '社招资深', en: 'Experienced' },
      management: { zh: '管理高管', en: 'Management' },
      academic: { zh: '学术申请', en: 'Academic' }
    },
    // 能力矩阵的展示文案：structure / photo / order 用于 title，capability 用于卡片徽章
    capability: {
      sidebar: { zh: '侧栏', en: 'Sidebar' },
      single: { zh: '单栏', en: 'Single column' },
      gallery: { zh: '项目画廊', en: 'Project gallery' },
      numbering: { zh: '论文编号', en: 'Numbered refs' },
      achievement: { zh: '成就置顶', en: 'Highlights first' },
      sidebarSkills: { zh: '技能入侧栏', en: 'Skills in sidebar' },
      sidebarEducation: { zh: '教育入侧栏', en: 'Education in sidebar' }
    },
    photo: {
      circle: { zh: '圆形', en: 'Round' },
      square: { zh: '方形', en: 'Square' },
      rounded: { zh: '圆角', en: 'Rounded' }
    },
    order: {
      standard: { zh: '标准', en: 'Standard' },
      academic: { zh: '教育优先', en: 'Education first' },
      achievement: { zh: '成就置顶', en: 'Highlights first' },
      experience: { zh: '经历优先', en: 'Experience first' },
      project: { zh: '项目优先', en: 'Projects first' }
    }
  };

  var TEXT_ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var SKIP_ATTR = 'data-i18n-skip';
  var origTexts = new Map();
  var origAttrs = new Map();

  function readLang() {
    try {
      var value = localStorage.getItem(LANG_KEY);
      if (SUPPORTED.indexOf(value) !== -1) return value;
    } catch (error) { /* 隐私模式下不可用，按默认中文 */ }
    return 'zh';
  }

  function writeLang(value) {
    try { localStorage.setItem(LANG_KEY, value); } catch (error) { /* 忽略写入失败 */ }
  }

  function interpolate(template, vars) {
    if (!vars) return template;
    return template.replace(/\{(\w+)\}/g, function (match, key) {
      return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match;
    });
  }

  function t(key, vars) {
    var entry = PHRASES[key];
    if (!entry) return key;
    // 英文词条可能是有意的空字符串（如页码后缀），只在缺词条时才回退中文
    var template = entry[lang] === undefined ? entry.zh : entry[lang];
    return interpolate(template, vars);
  }

  function tr(value) {
    var key = String(value == null ? '' : value).trim();
    if (!key) return value;
    if (lang !== 'en') return value;
    var en = STATIC_EN[key];
    return en === undefined ? value : en;
  }

  function templateName(id, fallback) {
    var key = String(id);
    if (lang === 'en' && TEMPLATE_EN[key]) return TEMPLATE_EN[key];
    return fallback || t('template.none');
  }

  function templateMeta(kind, key) {
    var group = TEMPLATE_META[kind];
    var entry = group && group[String(key)];
    if (!entry) return '';
    return entry[lang] === undefined ? entry.zh : entry[lang];
  }

  function translateText(node) {
    var value = node.nodeValue;
    var key = value.trim();
    if (!key) return;
    if (lang === 'en') {
      var en = STATIC_EN[key];
      if (en === undefined) return;
      if (!origTexts.has(node)) origTexts.set(node, value);
      node.nodeValue = value.replace(key, en);
    } else if (origTexts.has(node)) {
      node.nodeValue = origTexts.get(node);
      origTexts.delete(node);
    }
  }

  function translateAttrs(el) {
    var record = origAttrs.get(el);
    for (var i = 0; i < TEXT_ATTRS.length; i += 1) {
      var attr = TEXT_ATTRS[i];
      if (!el.hasAttribute || !el.hasAttribute(attr)) continue;
      var value = el.getAttribute(attr);
      var key = String(value || '').trim();
      if (!key) continue;
      if (lang === 'en') {
        var en = STATIC_EN[key];
        if (en === undefined) continue;
        if (!record) {
          record = {};
          origAttrs.set(el, record);
        }
        if (!Object.prototype.hasOwnProperty.call(record, attr)) record[attr] = value;
        el.setAttribute(attr, value.replace(key, en));
      } else if (record && Object.prototype.hasOwnProperty.call(record, attr)) {
        el.setAttribute(attr, record[attr]);
        delete record[attr];
      }
    }
    if (record && !Object.keys(record).length) origAttrs.delete(el);
  }

  // 遍历子树替换静态文案；root 可以是 document.body，也可以是新建的表单条目片段
  function localize(root) {
    var start = root || document.body;
    if (!start) return;
    var stack = [start];
    while (stack.length) {
      var node = stack.pop();
      if (node.nodeType === 3) {
        translateText(node);
        continue;
      }
      if (node.nodeType !== 1) continue;
      var tag = node.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE') continue;
      if (node.hasAttribute(SKIP_ATTR)) continue;
      translateAttrs(node);
      for (var i = node.childNodes.length - 1; i >= 0; i -= 1) stack.push(node.childNodes[i]);
    }
  }

  // 切换语言：先换静态文案；动态文案由调用方在 change 回调里刷新
  function setLang(next) {
    var value = SUPPORTED.indexOf(next) !== -1 ? next : 'zh';
    if (value === lang) return lang;
    lang = value;
    writeLang(lang);
    if (document.documentElement) document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('app.title');
    localize(document.body);
    return lang;
  }

  var listeners = [];

  function onChange(handler) {
    if (typeof handler === 'function') listeners.push(handler);
  }

  function notify() {
    for (var i = 0; i < listeners.length; i += 1) {
      try { listeners[i](lang); } catch (error) { console.error('界面语言回调失败:', error); }
    }
  }

  function init() {
    lang = readLang();
    if (document.documentElement) document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
    document.title = t('app.title');
    localize(document.body);
  }

  window.ResumeI18n = {
    init: init,
    getLang: function () { return lang; },
    setLang: setLang,
    notify: notify,
    onChange: onChange,
    t: t,
    tr: tr,
    templateName: templateName,
    templateMeta: templateMeta,
    localize: localize
  };
})();
