// ============================================================
// 简历模板注册表（manifest）
//
// 添加新模板的方法：
//   1. 在 Resume_Template/ 下创建 templateN.js，定义渲染函数
//   2. 在本文件中添加一个模板条目
//
// 无需修改任何其他代码。
// ============================================================
window.templateRegistry = [
  {
    id: '1',
    name: '专业侧栏模板',
    description: '左侧信息栏，右侧内容区，层次分明',
    colors: { main: '#2563EB', accent: '#3B82F6', light: '#DBEAFE', dark: '#1D4ED8' },
    recommend: '专业技术岗位',

    // 模板 JS 文件名（相对于 Resume_Template/）
    file: 'template1.js',

    // true  = 支持逐项分页（需要实现完整的分页 API）
    // false = 只需 renderFull 函数
    supportsPagination: true,

    // ==== 渲染函数名（对应 window 上定义的函数） ====

    // 基础渲染（所有模板必须提供）
    renderFull: 'generateTemplate1',

    // 分页 API（仅 supportsPagination = true 时需要）
    getItems:             'generateTemplate1Items',
    getSidebar:           'generateTemplate1Sidebar',
    getPage:              'generateTemplate1Page',
    getContinuation:      'generateContinuationPage',
    getMeasurerPage1:     'template1MeasurerPage1',
    getMeasurerContinuation: 'template1MeasurerContinuation'
  }
];

// ========== 自动加载所有模板的 JS 文件 ==========
// 每个模板条目中的 file 字段指向对应的 .js 文件，
// 这里自动注入 <script> 标签，无需在 HTML 中手动添加。
(function() {
  for (var i = 0; i < window.templateRegistry.length; i++) {
    var file = window.templateRegistry[i].file;
    if (file) {
      document.write('<script src="Resume_Template/' + file + '"><\/script>');
    }
  }
})();
