// 模板清单只负责加载文件与展示信息；分页由 js/resume-layout.js 统一处理。
window.templateRegistry = [
  {
    id: '1',
    name: '专业侧栏模板',
    description: '左侧信息栏，右侧内容区，层次分明',
    colors: { main: '#2563EB', accent: '#3B82F6', light: '#DBEAFE', dark: '#1D4ED8' },
    recommend: '专业技术岗位',

    file: 'template1.js'
  },
  {
    id: '2',
    name: '极简黑白灰',
    description: '单栏大留白，只用黑白灰层次，克制耐看',
    colors: { main: '#4B5563', accent: '#6B7280', light: '#F3F4F6', dark: '#111827' },
    recommend: '通用、传统行业',

    file: 'template2.js'
  },
  {
    id: '3',
    name: '奶油暖棕',
    description: '奶油纸底、圆角描边侧栏与胶囊标题，温柔耐看',
    colors: { main: '#6F4E37', accent: '#B08968', light: '#F6EFE7', dark: '#3E2C20' },
    recommend: '通用、行政、教育',

    file: 'template3.js'
  },
  {
    id: '4',
    name: '墨金商务',
    description: '深蓝侧栏、图标章节与金色时间线，沉稳高级',
    colors: { main: '#14213D', accent: '#C8A24B', light: '#FAF6EC', dark: '#0C1729' },
    recommend: '金融、管理、咨询',

    file: 'template4.js'
  },
  {
    id: '5',
    name: '活力橙黑',
    description: '炭黑色带包裹版面，橙色图标章节，明快干练',
    colors: { main: '#F97316', accent: '#FBBF24', light: '#FFF7ED', dark: '#2B3440' },
    recommend: '互联网、运营、市场',

    file: 'template5.js'
  },
  {
    id: '6',
    name: '杂志衬线',
    description: '米白纸感、居中刊头与双线分隔，文艺优雅',
    colors: { main: '#9A3412', accent: '#7C5C3E', light: '#F5EFE4', dark: '#2B2118' },
    recommend: '学术、编辑、文化',

    file: 'template6.js'
  },
  {
    id: '7',
    name: '极夜极简',
    description: '纯炭黑灰阶层次，细线分隔，安静高级',
    colors: { main: '#A1A1AA', accent: '#E4E4E7', light: '#26262A', dark: '#121214' },
    recommend: '设计、技术（偏好深色）',

    file: 'template7.js'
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
