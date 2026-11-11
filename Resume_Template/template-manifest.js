// 模板清单只负责加载文件与展示信息；分页由 js/resume-layout.js 统一处理。
window.templateRegistry = [
  {
    id: '1',
    name: '专业侧栏模板',
    description: '左侧信息栏，右侧内容区，层次分明',
    colors: { main: '#2563EB', accent: '#3B82F6', light: '#DBEAFE', dark: '#1D4ED8' },
    recommend: '专业技术岗位',

    file: 'template1.js'
  }
];

(function() {
  for (var i = 0; i < window.templateRegistry.length; i++) {
    var file = window.templateRegistry[i].file;
    if (file) {
      document.write('<script src="Resume_Template/' + file + '"><\/script>');
    }
  }
})();
