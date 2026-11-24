# ResumeCraft 测试

两个入口都使用本机无头 Chrome，不依赖开发服务器：

```powershell
node tests/run-layout-tests.mjs
node tests/run-locator-tests.mjs
```

`run-layout-tests.mjs` 覆盖排版、越界、内容完整性和主应用冒烟；末尾另有一组界面语言用例（默认中文、设置内切英文、外壳/表单/预览文案即时切换、重载保持偏好、切回中文无英文残留）。`run-locator-tests.mjs` 是双向定位的端到端测试，共 15 项。Chrome 不在默认路径时，用环境变量 `CHROME_PATH` 指定可执行文件。

`tests/fixtures/locator-workspace.json` 是定位测试夹具，共 21 份稿件：

- 20 份模板长短稿与 `test-img/工作台测试稿/ResumeCraft-模板测试稿-20份.json` 完全一致（覆盖 10 套模板）：模板 1–7 为原始测试稿；模板 8（松绿清新，侧栏版式）克隆模板 3 数据，模板 9/10（朱砂稳重、青瓷经典，单栏版式）克隆模板 2 数据。
- 1 份「定位全字段 · 陈叙 · 专业侧栏」在模板 1 长稿基础上补了 2 篇论文、2 项专利、24 条荣誉和 16 条证书，渲染为 3 页；第 2 页有项目续段、校园、论文、专利、软著和补充荣誉，第 3 页有证书和自我评价。

另有 2 份行为回归夹具：

- `locator-activeid-workspace.json`：activeId 指向第 2 份稿件，验证导入 v2 整包后恢复导出时正在编辑的稿件。
- `locator-duplicates-workspace.json`：荣誉/证书含重复文本，验证右侧点击按块 id 的条目索引定位到正确的输入框。

夹具是测试基线，改动模板或数据模型后应同步更新，并保持第 2、3 页的上述定位场景。
