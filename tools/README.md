# 简历预览工具

一个数据驱动的批量预览工具：读取 JSON 简历，用项目正式的排版引擎渲染，输出每套模板的整页 PNG。以后换内容、换模板组合、换输出目录，都改 JSON 配置，不用改脚本。

## 快速开始

在项目根目录执行：

```powershell
node tools/render-previews.mjs                  # 渲染配置里的全部任务
node tools/render-previews.mjs --list           # 查看任务
node tools/render-previews.mjs --job 单页示例    # 只渲染一个任务
node tools/render-previews.mjs --job 多页示例 --templates 2,5,6
```

自定义一份简历、不经过配置：

```powershell
node tools/render-previews.mjs --data tests/examples/single-page.json --out test-img/单页 --max-pages 1
```

依赖：Node 22+（使用内置 WebSocket）、本机安装 Chrome。Chrome 路径可用 `--chrome` 或环境变量 `CHROME_PATH` 指定。

## 数据文件

`tests/examples/` 下是两份示例数据。字段与表单一致：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `fullname` | 字符串 | 姓名 |
| `age` / `politicalStatus` | 字符串 | 年龄、政治面貌 |
| `phone` / `email` / `address` / `website` | 字符串 | 联系方式 |
| `jobIntention` | 字符串 | 求职意向 |
| `avatar` | 字符串 | 头像路径，相对项目根目录，也可写完整 URL |
| `education` | 数组 | `start` `end` `school` `major` `courses` |
| `experience` | 数组 | `start` `end` `company` `position` `description` |
| `projects` | 数组 | `name` `start` `end` `role` `description` |
| `campus` | 数组 | `name` `start` `end` `role` `description` |
| `papers` | 数组 | `title` `journal` `date` `authorOrder` `indexType` `doi` |
| `patents` | 数组 | `name` `number` `date` `type` `status` `inventorOrder` |
| `copyrights` | 数组 | `name` `number` `date` |
| `skills` | 字符串 | 技能标签，逗号分隔 |
| `honors` / `certificates` | 字符串 | 多条用 `\n` 分行 |
| `selfIntro` | 字符串 | 自我评价 |

文本里的换行用 `\n`，长描述由排版引擎自动分页，不需要手动控制。

## 任务配置

`tools/preview.config.json`：

```json
{
  "jobs": [
    {
      "name": "单页示例·侧栏版",
      "data": "tests/examples/single-page-sidebar.json",
      "out": "test-img/单页",
      "templates": ["1", "3", "4", "7"],
      "maxPages": 1
    },
    {
      "name": "单页示例·单栏版",
      "data": "tests/examples/single-page.json",
      "out": "test-img/单页",
      "templates": ["2", "5", "6"],
      "maxPages": 1
    },
    {
      "name": "多页示例",
      "data": "tests/examples/multi-page.json",
      "out": "test-img/多页",
      "maxPages": "all"
    }
  ]
}
```

- `data`、`out` 均相对项目根目录。
- `maxPages` 为数字或 `"all"`；单页示例固定为 1。
- 可选 `templates`，如 `["1", "3", "7"]`，只渲染其中几套。
- 单页示例分两套数据：侧栏模板主栏空间大，用内容更足的 `single-page-sidebar.json`；单栏模板荣誉、证书、自评占主栏，用 `single-page.json`。同一份数据无法同时填满两种布局且都保持 1 页。

## 输出规则

- 文件名：`模板编号-模板名称.png`；超过 1 页时为 `模板编号-模板名称-第N页.png`。
- 默认会删除输出目录里同模板的旧 PNG（例如以前 2 页、现在 1 页时不会留下多余的第 2 页），`--no-clean` 可关闭。
- 排版警告会打印在日志里；`--fail-on-warning` 可让存在警告时返回非 0 退出码。
- 全部模板共用一份数据时页数可能不同：单栏模板（2/5/6）把荣誉、证书、自评放主栏，侧栏模板（1/3/4/7）放侧栏。单页示例因此拆成两套数据，各自填满且保持 1 页。
