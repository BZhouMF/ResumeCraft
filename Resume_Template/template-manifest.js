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
    name: '青绿清新',
    description: '青绿渐变页眉与圆角卡片，亲和有活力',
    colors: { main: '#0D9488', accent: '#10B981', light: '#ECFDF5', dark: '#134E4A' },
    recommend: '互联网、产品、运营',

    file: 'template3.js'
  },
  {
    id: '4',
    name: '墨金商务',
    description: '海军蓝侧栏配金线点缀，沉稳有格调',
    colors: { main: '#14213D', accent: '#C8A24B', light: '#FAF6EC', dark: '#0C1729' },
    recommend: '金融、管理、咨询',

    file: 'template4.js'
  },
  {
    id: '5',
    name: '撞色创意',
    description: '深墨页眉、橙紫撞色与编号章节，个性突出',
    colors: { main: '#F97316', accent: '#7C3AED', light: '#FFF3EA', dark: '#1E293B' },
    recommend: '设计、市场、新媒体',

    file: 'template5.js'
  },
  {
    id: '6',
    name: '杂志衬线',
    description: '米白纸感与衬线字体，罗马编号章节，文艺优雅',
    colors: { main: '#9A3412', accent: '#7C5C3E', light: '#F5EFE4', dark: '#2B2118' },
    recommend: '学术、编辑、文化',

    file: 'template6.js'
  },
  {
    id: '7',
    name: '深色暗夜',
    description: '深色页底、右侧信息栏与霓虹蓝点缀，科技氛围',
    colors: { main: '#38BDF8', accent: '#818CF8', light: '#1E293B', dark: '#0B1120' },
    recommend: '技术、设计（偏好深色）',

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
