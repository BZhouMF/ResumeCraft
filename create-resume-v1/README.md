# ResumeCraft v1

纯前端、本地运行的三步式简历生成器。填写信息、选择模板、导出 PDF，全程不依赖服务器和外部网络。

## 打开方式

双击 `jianli.html`，或用浏览器打开该文件即可使用。

## 功能

- 三步流程：基本信息 → 选择模板 → 预览导出
- 7 套模板：专业侧栏、极简黑白灰、奶油暖棕、墨金商务、活力橙黑、杂志衬线、极夜极简
- 统一排版引擎：按真实 DOM 高度自动分页，长简历续页保持模板自身视觉
- 侧栏溢出处理：荣誉、证书、自我评价过长时自动进入续页“补充信息”
- 本地头像上传、PDF 导出
- Tailwind、Font Awesome、jsPDF、html2canvas 全部本地化，无外部请求

## 目录

```
create-resume-v1/
├── jianli.html              入口页面
├── js/
│   ├── jianliscript.js      表单、步骤、预览、导出
│   ├── resume-layout.js     排版引擎：规范化、分块、测量、分页
│   ├── tailwindcss.js       本地 Tailwind
│   ├── jspdf.umd.min.js     PDF 导出
│   └── html2canvas.min.js   页面截图
├── Resume_Template/
│   ├── template-manifest.js 模板注册表
│   ├── template-shared.js   模板公共工具
│   └── template1.js ~ template7.js
└── vendor/fontawesome/      图标字体
```

## 说明

- 这是应用运行所需文件的干净副本，不包含 `tests/`、`tools/`、`test-img/` 和开发记录。
- 页面固定纸张尺寸为 800 × 1123px；打印和导出使用同一份分页结果。
- 修改模板只需编辑 `Resume_Template/` 下对应文件，分页由 `js/resume-layout.js` 统一负责。
