// 模板清单只负责加载文件与展示信息（配色取自各模板文件自身，避免双处维护）；分页由 js/resume-layout.js 统一处理。
// industries / stages 是模板选择的筛选键，展示文案集中在 js/i18n.js 的 TEMPLATE_META；新增模板时两个数组都不能为空。
window.templateRegistry = [
  {
    id: '1',
    name: '专业侧栏模板',
    description: '左侧信息栏，右侧内容区，层次分明',
    industries: ['tech'],
    stages: ['experienced'],

    file: 'template1.js'
  },
  {
    id: '2',
    name: '极简黑白灰',
    description: '单栏大留白，只用黑白灰层次，克制耐看',
    industries: ['general'],
    stages: ['campus', 'experienced'],

    file: 'template2.js'
  },
  {
    id: '3',
    name: '奶油暖棕',
    description: '奶油纸底、圆角描边侧栏与胶囊标题，温柔耐看',
    industries: ['general', 'public', 'academic'],
    stages: ['campus', 'experienced'],

    file: 'template3.js'
  },
  {
    id: '4',
    name: '墨金商务',
    description: '深蓝侧栏、图标章节与金色时间线，沉稳高级',
    industries: ['finance'],
    stages: ['campus', 'experienced', 'management'],

    file: 'template4.js'
  },
  {
    id: '5',
    name: '活力橙黑',
    description: '炭黑色带包裹版面，橙色图标章节，明快干练',
    industries: ['tech'],
    stages: ['campus', 'experienced'],

    file: 'template5.js'
  },
  {
    id: '6',
    name: '杂志衬线',
    description: '米白纸感、居中刊头与双线分隔，文艺优雅',
    industries: ['academic', 'creative'],
    stages: ['experienced', 'academic'],

    file: 'template6.js'
  },
  {
    id: '7',
    name: '极夜极简',
    description: '纯炭黑灰阶层次，细线分隔，安静高级',
    industries: ['tech', 'creative'],
    stages: ['experienced'],

    file: 'template7.js'
  },
  {
    id: '8',
    name: '松绿清新',
    description: '浅绿茶绿侧栏与图标方块章节，清爽自然',
    industries: ['academic', 'medical'],
    stages: ['campus'],

    file: 'template8.js'
  },
  {
    id: '9',
    name: '朱砂稳重',
    description: '深红色带页眉与红色章节条，正式大气',
    industries: ['public'],
    stages: ['campus', 'experienced'],

    file: 'template9.js'
  },
  {
    id: '10',
    name: '青瓷经典',
    description: '青蓝圆形图标章节与细线分隔，HR 经典单栏',
    industries: ['general'],
    stages: ['campus', 'experienced'],

    file: 'template10.js'
  },
  {
    id: '11',
    name: '学术履历',
    description: '单栏衬线、论文编号与信息密度，适合学术 CV 与研究岗',
    industries: ['academic'],
    stages: ['academic'],

    file: 'template11.js'
  },
  {
    id: '12',
    name: '高管摘要',
    description: '墨绿金侧栏与置顶核心成就，正文突出管理业绩与时间线',
    industries: ['general', 'finance'],
    stages: ['management'],

    file: 'template12.js'
  },
  {
    id: '13',
    name: '技能工种',
    description: '深色证书侧栏与橙色工作经历时间线，适合技工、护理与操作岗',
    industries: ['medical', 'skilled'],
    stages: ['experienced'],

    file: 'template13.js'
  },
  {
    id: '14',
    name: '作品集',
    description: '暖纸底、珊瑚编号与项目配图，适合设计、品牌与内容岗位',
    industries: ['creative'],
    stages: ['campus', 'experienced'],

    file: 'template14.js'
  }
];

(function() {
  // 基于清单自身位置推导模板目录，保证从根页面或 tests/ 子目录加载时路径都正确
  var scripts = document.getElementsByTagName('script');
  var ownSrc = scripts.length ? scripts[scripts.length - 1].src : '';
  var base = ownSrc ? ownSrc.replace(/[^/]*$/, '') : 'Resume_Template/';

  // 公共工具先行加载，模板文件共享转义与链接安全处理
  document.write('<script src="' + base + 'template-shared.js"><\/script>');
  for (var i = 0; i < window.templateRegistry.length; i++) {
    var file = window.templateRegistry[i].file;
    if (file) {
      document.write('<script src="' + base + file + '"><\/script>');
    }
  }
})();
