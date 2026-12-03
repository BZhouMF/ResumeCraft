# ResumeCraft 简历工作台

纯前端、无服务器的多稿件简历工作台：14 套模板、A4 实时分页预览、双向定位编辑、草稿导入导出与批量 PDF 打包。所有数据只留在本机浏览器，不联网、不需要账号。

## 功能

- **14 套模板**：专业侧栏、极简黑白灰、奶油暖棕、墨金商务、活力橙黑、杂志衬线、极夜极简、松绿清新、朱砂稳重、青瓷经典、学术履历、高管摘要、技能工种、作品集；每套都设计了续页。
- **按行业 / 求职阶段筛选**：新建与切换模板弹窗提供两行 chip（8 类行业 + 4 类求职阶段，各含「全部」，两个维度取交集），卡片标注适配行业，无结果可一键清除筛选。
- **模板能力标记**：卡片标注结构与专属能力（侧栏 / 单栏，论文编号 / 成就置顶 / 技能入侧栏 / 项目画廊），悬停可看完整能力（章节顺序、证件照形状、支持中英文、自动分页）。
- **多稿件管理**：左栏切换、重命名、复制、删除、新建，每份稿件独立保存模板与内容。
- **实时分页预览**：表单输入防抖后重排，页面 800 × 1123，长条目自动拆分续页，侧栏溢出进入「补充信息」区。
- **双向定位**：点预览里的内容块，左侧表单滚动并聚焦对应字段；聚焦左侧字段，预览跳到它所在的页。跨页续段、重复文案、侧栏补充区都有对应索引。
- **草稿可控**：默认不自动保存；开启后写入 localStorage，关闭时二次确认并清理；「保存草稿」导出整包 JSON，可换设备导入。
- **批量 PDF**：勾选稿件后一次导出 ZIP，内含「分开版本」（每页一个 PDF）与「合并版本」（每份稿件一个 PDF），A4 铺满。
- **投递显示**：按稿件单独控制照片、年龄、政治面貌是否出现在简历上，含「国际投递：全部隐藏」预设。
- **栏目顺序**：表单顶部「栏目顺序」可拖动调整 11 个板块的先后，序号实时更新，只影响当前稿件；「恢复默认」回到模板设计顺序，当前模板不显示的板块会置灰标注。
- **侧栏密度自适应**：侧栏内容偏少时（填充率低于 72%）自动把板块在整列内均匀排开、最后一块贴底，避免整条深色栏空掉一大半；内容够多或侧栏是横排 / 色带样式时完全不介入，密度固定按 100% 字号判定，不会因为调小字号而突然拉宽间距。
- **教育量化信息**：教育经历可填 GPA、专业排名与课程成绩，自动显示在专业下方的信息行和课程行；旧稿留空则不显示。
- **管理幅度**：工作经历可折叠填写团队人数、汇报对象、预算与营收范围，简历里自动合成一条管理幅度信息行；不填则完全不占版面。
- **执业资质**：医生、律师、教师等资格可按条填写资质名称、职称/级别、证书编号、发证机构、取得时间、有效期（支持长期有效）与执业范围；简历并入「证书与资质」板块，空字段自动省略，旧稿不受影响。
- **样式自定义**：预览页眉「样式」可改强调色（模板默认 + 7 个预设 + 自定义取色，自动配白字/深字）与整页字号（50%–150% 连续滑杆，1% 步进，带 A− / A+ 与一键恢复 100%，会重新分页）；每份稿件各自保存。
- **版式变体**：按模板声明的能力提供「技能显示」（单行 / 双列）、「日期格式」（2024.09 / 2024年9月）、「经历版式」（时间线），未声明的模板不显示对应选项。
- **中英双语**：界面文案与简历版式一起切换，正文保持原文。
- **移动端**：≤900px 提供稿件抽屉与全屏预览入口。

## 快速开始

直接双击 `jianli.html` 即可打开，没有构建步骤，也不需要安装依赖。

更推荐起一个本地静态服务，避免 `file://` 的同源限制：

```powershell
python -m http.server 8080
# 浏览器打开 http://localhost:8080/jianli.html
```

浏览器要求：Chrome / Edge 最新版。

> `file://` 下若头像或项目配图指向本地文件路径，canvas 会被污染，导出 PDF 时该图会被跳过（PDF 仍正常生成，并提示有几张图片未嵌入）。用本地服务打开，或把图片重新上传为内嵌 data URL 即可。

## 使用流程

1. 启动页「新建简历」，填稿件名称，按行业/求职阶段筛选后选一套模板。
2. 三栏工作区：左栏稿件列表、中间表单、右侧实时预览。
3. 需要换版式时点预览页眉的「切换模板」，只换视觉，内容不动；「样式」可改强调色、字号与当前模板支持的版式变体。
4. 「保存草稿」导出 JSON 备份；「下载 PDF」勾选稿件后打包下载。

## 目录结构

| 路径 | 说明 |
| --- | --- |
| `jianli.html` | 唯一入口，含工作区骨架与弹窗结构 |
| `js/jianliscript.js` | 业务状态机：稿件、表单、预览调度、定位、导入导出、PDF |
| `js/resume-layout.js` | 排版引擎：数据规范化、内容块生成、测量、分页、续页 |
| `js/sample-data.js` | 模板封面与测试样稿的示例内容 |
| `js/i18n.js` | 界面文案的中英映射 |
| `js/html2canvas.min.js` | PDF 截图库（含一处本项目补丁，见下文） |
| `js/jspdf.umd.min.js` | PDF 生成库 |
| `Resume_Template/template1.js` ~ `template14.js` | 14 套模板：只负责视觉与槽位 |
| `Resume_Template/template-shared.js` | 模板公共工具：`escapeHtml`、`t`、`annotateBlock` 等 |
| `Resume_Template/template-manifest.js` | 模板注册表 |
| `tests/` | 16 个无头 Chrome 端到端脚本与测试夹具 |
| `test-img/` | 测试稿与验收截图 |
| `tools/` | 批量渲染模板预览的小工具 |
| `vendor/fontawesome/` | 本地图标字体 |
| `id-photo/` | 示例证件照 |

## 数据存储

不使用后端，全部状态在浏览器里：

| 键 | 内容 |
| --- | --- |
| `resumecraft.workspace.v2` | 开启自动保存时的整包快照 |
| `resumecraft.avatar.<稿件id>` | 分离存储的头像 data URL，避免快照整体重写 |
| `resumecraft.autosave` | 自动保存开关 |
| `resumecraft.lang` | 界面/简历语言偏好（默认中文） |

导出的 JSON 是 `{ format: "resumecraft-workspace", version: 2, activeId, manuscripts }`，导入同时兼容旧版 v1 单份草稿。**导出的文件含个人信息，不要提交到公开仓库。**

## 测试

十六个入口都用本机无头 Chrome 直接跑 `file://` 页面，不需要开发服务器：

```powershell
node tests/run-layout-tests.mjs          # 排版、越界、安全、主应用冒烟
node tests/run-locator-tests.mjs         # 双向定位端到端
node tests/run-pdf-tests.mjs             # PDF 打包结构与头像
node tests/run-pdf-alignment-tests.mjs   # PDF 页图与预览纵向对齐
node tests/run-switch-tests.mjs          # 稿件切换、缓存与防抖
node tests/run-template-switch-tests.mjs # 切换模板弹窗
node tests/run-display-tests.mjs         # 投递显示开关
node tests/run-project-tests.mjs         # 项目配图与链接
node tests/run-template-capability-tests.mjs # 模板能力标记与实现一致性
node tests/run-section-order-tests.mjs   # 栏目顺序拖动换序
node tests/run-sidebar-density-tests.mjs # 侧栏密度自适应
node tests/run-style-tests.mjs           # 强调色与整页字号
node tests/run-template-variants-tests.mjs # 模板声明的版式变体
node tests/run-education-fields-tests.mjs # 教育 GPA / 排名 / 课程成绩
node tests/run-management-scope-tests.mjs # 工作经历管理幅度
node tests/run-qualification-tests.mjs   # 执业资质结构化字段
```

环境要求：Node.js 22+（脚本用内置 WebSocket 连接 Chrome DevTools），本机安装 Chrome。Chrome 不在默认路径时用环境变量 `CHROME_PATH` 指定。清理逻辑用了 Windows 的 `taskkill`，其他平台需要自行调整。

各脚本当前用例数：排版 139、定位 15、PDF 23、PDF 对齐 32、切换 10、模板切换 31、投递显示 16、项目 12、模板能力 17、栏目顺序 27、侧栏密度 18、样式 37、版式变体 23、教育字段 8、管理幅度 10、执业资质 13。

## 实现要点

- 模板只负责「长什么样」，分页由 `js/resume-layout.js` 统一决定；新增模板不需要自己判断超页。
- 模板注册表用 `industries` / `stages` 描述适配人群，展示文案在 `js/i18n.js`；筛选只切卡片显隐，不重建卡片与封面。
- 模板注册表的 `features` 是能力矩阵（结构、证件照形状、侧栏承载、项目画廊、论文编号、章节顺序），卡片徽章与 `title` 都由它派生；`features.variants` 另行声明该模板支持的版式变体（技能显示 / 日期格式 / 经历版式），排版引擎按白名单过滤用户选择；`run-template-capability-tests.mjs` 与 `run-template-variants-tests.mjs` 逐项校验声明与实际渲染一致，防止标记和实现漂移。
- 定位不依赖模板私有 DOM，靠块级 `data-resume-*` 元数据、分组页索引和字段值匹配。
- `js/html2canvas.min.js` 里有一处本地补丁：它按字体基线量出的 baseline 比浏览器实际基线大半个字号，会让导出图里的文字整体下沉；补丁按半个字号回补，使 PDF 与预览对齐（文件内有 `ResumeCraft patch` 注释）。
- PDF 目前是图片型：每页 2 倍渲染后编码为 JPEG，再铺满 A4，因此不可检索、体积偏大。

## 已知限制

- PDF 不可搜索文字；页数多时体积和生成时间会明显增加。
- 打印按钮保留但暂未开放。
- 本地文件路径的图片无法嵌入 PDF（`file://` 同源限制），需要重新上传。
- 项目配图每个项目最多 4 张，压缩后随稿件写入 localStorage，整包过大时可能触及浏览器配额。
- 项目配图只在模板 14「作品集」渲染，其余模板保留数据但不显示。
- ≤900px 的窄屏顶栏按钮较多，但功能可用。

## 许可

本仓库未声明开源许可证。个人项目，转载或二次分发前请先联系作者。
