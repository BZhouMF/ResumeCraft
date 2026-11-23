// 兼容入口：实现与数据已迁移到 tools/render-previews.mjs 和 tests/examples/。
// 新流程请直接运行 `node tools/render-previews.mjs`，本文件只保留旧命令入口。
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const tool = fileURLToPath(new URL('../tools/render-previews.mjs', import.meta.url));
const result = spawnSync(process.execPath, [tool, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
