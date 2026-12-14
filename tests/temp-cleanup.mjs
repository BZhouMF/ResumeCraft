// 无头 Chrome 测试的临时目录清理。
//
// 背景：每个 run-*.mjs 都会 mkdtempSync 建一个 Chrome --user-data-dir（每套 13–20 MB）。
// Chrome 退出后 Windows 仍会短暂持有 profile 里的文件句柄，这时 rmSync 抛 EPERM/EBUSY，
// 过去用 `try { rmSync(...) } catch {}` 把错误吞掉，结果是每次回归都在系统临时目录里
// 留下一批删不掉的配置目录（实测两天累积 540 个 / 657 MB）。
//
// 现在的约定：临时目录一律用 trackTempDir(mkdtempSync(...)) 建。
// - 进程退出（包括提前 process.exit 的报错分支）时同步重试删除；
// - 进程被强杀时钩子不跑，所以每次启动还会顺手扫掉 3 小时前的同类残留。

import { readdirSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const STALE_MS = 3 * 60 * 60 * 1000;
// 这两个目录是有意留下的产物：失败对照图与历史日志，不参与清理。
const PRESERVED = new Set(['resume-visual-failures', 'resume-test-logs']);

const activeDirs = new Set();
let hookInstalled = false;
let swept = false;

function sleepSync(ms) {
  const shared = new Int32Array(new SharedArrayBuffer(4));
  Atomics.wait(shared, 0, 0, ms);
}

function removeWithRetry(dir, attempts, delayMs) {
  if (!dir) return true;
  for (let i = 0; i < attempts; i += 1) {
    try {
      // maxRetries/retryDelay 交给 Node 处理 Windows 的瞬时 EBUSY/EPERM。
      rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 });
      return true;
    } catch (error) {
      if (i === attempts - 1) {
        if (error && error.code !== 'ENOENT') {
          console.warn(`临时目录未能删除，可稍后手动清理：${dir}（${error.code || error.message}）`);
        }
        return false;
      }
      sleepSync(delayMs);
    }
  }
  return true;
}

export function removeTempDir(dir) {
  if (!dir) return true;
  activeDirs.delete(dir);
  return removeWithRetry(dir, 6, 150);
}

function sweepStaleTempDirs() {
  if (swept) return;
  swept = true;
  const base = tmpdir();
  let entries;
  try {
    entries = readdirSync(base, { withFileTypes: true });
  } catch {
    return;
  }
  const cutoff = Date.now() - STALE_MS;
  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('resume-')) continue;
    if (PRESERVED.has(entry.name)) continue;
    const full = join(base, entry.name);
    if (activeDirs.has(full)) continue;
    try {
      if (statSync(full).mtimeMs > cutoff) continue;
    } catch {
      continue;
    }
    removeWithRetry(full, 3, 120);
  }
}

export function trackTempDir(dir) {
  if (!dir) return dir;
  activeDirs.add(dir);
  sweepStaleTempDirs();
  if (!hookInstalled) {
    hookInstalled = true;
    // process.exit 会同步触发 exit 钩子；这里必须同步删，不能 await。
    process.on('exit', () => {
      for (const item of activeDirs) removeWithRetry(item, 6, 150);
    });
  }
  return dir;
}