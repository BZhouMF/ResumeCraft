# ResumeCraft 测试

六个入口都使用本机无头 Chrome，不依赖开发服务器：

```powershell
node tests/run-layout-tests.mjs
node tests/run-locator-tests.mjs
node tests/run-pdf-tests.mjs
node tests/run-pdf-alignment-tests.mjs
node tests/run-switch-tests.mjs
node tests/run-template-switch-tests.mjs
```

`run-template-switch-tests.mjs` 覆盖「在当前草稿中切换模板」（20 项）：预览页眉的显式「切换模板」按钮、左栏三点菜单、编辑区页眉模板名 chip 三个入口都能打开弹窗；弹窗与「新建稿件」同款——一排 4 张大封面卡片（10 项、3 行、不溢出、封面高度 ≥200px），10 张封面全部用内置示例内容（`js/sample-data.js`，与用户自己的简历无关，头像用 `id-photo` 证件照）真实渲染，且不出现用户填写的内容；当前模板挂「当前」标，停在当前模板时应用按钮禁用；选另一套后选中态唯一、按钮恢复可用，封面不重排、「当前」标也不跟着选中跑；应用后页眉模板名、左栏元信息、右侧预览一起换到新模板并出现 toast；取消不改动；重开弹窗时封面走缓存直接显示（0 骨架）；新建弹窗改选中不会清掉切换弹窗的选中态；对非活跃稿件换模板不会影响当前稿件的页眉；0 个 JS 异常。

`run-switch-tests.mjs` 覆盖稿件切换（10 项）：连续切换后预览内容必须对应目标稿件；点击到排版开始的延迟 <100ms（防止又走回输入防抖）；来回切 3 次只触发 1 次重排（缓存生效）；编辑姓名后预览立即更新、切走再切回仍是新内容；0 个 JS 异常。切换耗时只打 INFO（本机负载会影响绝对值，断言只看结构性指标）。

`run-pdf-tests.mjs` 覆盖 PDF 打包下载端到端（17 项），ZIP 结构约定为「分开版本=每页一个 PDF、合并版本=每份稿件只合并自己的页面」：

- 用例 1（`tests/fixtures/pdf-path-avatar.json`，头像仍是本地路径 `text.png`）：导入后在英文界面只选默认一份，点「打包下载」应落地一个 ZIP，内含 `Separate/` 与 `Merged/`，各 1 页，无失败提示、无控制台异常（验证 canvas 污染兜底）。
- 用例 2（`tests/fixtures/pdf-bundle.json`，头像为内嵌 data URL，1 份单页 + 1 份双页）：全选导出后 `Separate/` 应为 3 个各 1 页的 PDF（`<稿件>-page-N.pdf`），`Merged/` 应为 2 个（1 页与 2 页，不跨稿件），合并件文件名与分开件同源，PDF 内含图像对象（头像真正写入），且每页图片放置矩阵为 `595.28 × 841.89 @ 0,0`（铺满整张 A4，不允许偏移或居中留白）。

测试用 Node 直接读 ZIP 中央目录（应用写的是 store 模式）校验文件名与页数。**该脚本故意不传 `--allow-file-access-from-files`**：带上这个参数会关闭 canvas 污染检查，从而漏掉「本地路径图片让 `toDataURL` 抛 `SecurityError`」的回归。

`run-pdf-alignment-tests.mjs` 是「PDF 页面图与预览纵向一致」的专项回归（30 项），盯用户两次反馈的「下载后文字整体偏下 / 像靠下居中」：

- 覆盖 5 份稿 7 页：模板 1（侧栏，单/多页）、模板 6（杂志衬线，多页）、模板 9（朱砂单页，红色渐变页头）、模板 2（极简单页）。一次打包导出后逐页断言：分开版本 7 个 PDF、合并版本 5 份、页数正确、每页图片矩阵 `595.28×841.89 @0,0`。
- 每页取「第一个有文本的块的首行」和「最后一个有文本的块的末行」，用 Range 的真实文本行矩形（**不是块盒**）与 PDF 内层 JPEG 的同 x 区间最近墨迹带比较，两个方向偏差都 ≤0.0055（约 1.6mm）。
- 判定口径的坑写在脚本头部，也在这里留档：块盒带 padding，直接比块顶会凭空差 2.3–4.3 个百分点；整页行数分位数不可用（DOM 82 行 vs PDF 42 带，会造出 0.15 的假偏移）；深色侧栏与彩色页眉要用「行内横向颜色梯度」找文字边，不能用暗像素或行主色（模板 9 的渐变红头整段会被误判成一条高带而被过滤）；PDF 图右侧有约 40px 白边，只能比纵向；等 `document.fonts.ready` + 两帧 rAF 再量。

`run-layout-tests.mjs` 覆盖排版、越界、内容完整性和主应用冒烟；末尾另有一组界面语言用例（默认中文、设置内切英文、外壳/表单/预览文案即时切换、简历排版同步转英文且正文不翻译、重载保持偏好、切回中文无英文残留、旧 `resumecraft.resumeLang` 键已被清理）。英文排版本身另有 23 项用例：日期转换与中文模式基线各 1 项，10 套模板各「英文短稿」与「英文长稿」两项（板块标题无中文残留、日期无「至今」、长稿至少两页且从第 2 页起页脚为 `Page N`、内容完整、无越界）。`run-locator-tests.mjs` 是双向定位的端到端测试，共 15 项。Chrome 不在默认路径时，用环境变量 `CHROME_PATH` 指定可执行文件。

`tests/fixtures/locator-workspace.json` 是定位测试夹具，共 21 份稿件：

- 20 份模板长短稿与 `test-img/工作台测试稿/ResumeCraft-模板测试稿-20份.json` 完全一致（覆盖 10 套模板）：每套模板一份「单页 · 周明远」和一份「多页 · 周明远」，短稿取 `js/sample-data.js` 展示样稿对应版式（单栏再精简到刚好 1 页），长稿是同一人物的加厚版（4 段经历、3–4 个项目、论文/专利/软著），单栏版式去掉校园经历等以稳定 2 页；头像都是证件照内嵌 data URL。这 20 份由 `node tests/build-template-fixture.mjs` 生成，并同时写回定位夹具。
- 1 份「定位全字段 · 陈叙 · 专业侧栏」在模板 1 长稿基础上补了 2 篇论文、2 项专利、24 条荣誉和 16 条证书，渲染为 3 页；第 2 页有项目续段、校园、论文、专利、软著和补充荣誉，第 3 页有证书和自我评价。

另有 4 份行为回归夹具：

- `locator-activeid-workspace.json`：activeId 指向第 2 份稿件，验证导入 v2 整包后恢复导出时正在编辑的稿件。
- `locator-duplicates-workspace.json`：荣誉/证书含重复文本，验证右侧点击按块 id 的条目索引定位到正确的输入框。
- `pdf-path-avatar.json`：1 份头像仍指向本地文件（`text.png`）的稿件，验证 PDF 导出时 canvas 污染被兜底、仍能出图。
- `pdf-bundle.json`：1 份单页 + 1 份双页（头像为内嵌 data URL），验证「分开版本=每页一个 PDF / 合并版本=每稿自己合并」与头像真正写进 PDF。

夹具是测试基线，改动模板或数据模型后应同步更新，并保持第 2、3 页的上述定位场景。20 份模板稿与定位夹具里的同名 20 份不要手改：改完 `js/sample-data.js` 或模板清单后跑 `node tests/build-template-fixture.mjs` 重新生成即可；生成后用 `node tests/run-locator-tests.mjs` 复核，页数口径应为「短稿 1 页 / 长稿 2 页」（10 套模板都算，总 30 页 + 定位稿 3 页）。
