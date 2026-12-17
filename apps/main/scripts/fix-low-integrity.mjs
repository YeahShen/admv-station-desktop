#!/usr/bin/env node
/**
 * 把工作区的 Low 强制完整性标签重置为 Medium（仅 Windows 生效）。
 *
 * 背景：DSH 的 Windows 沙箱在下发工作区写权限时，会给工作区根目录加一个
 * Low mandatory label（no-write-up），子文件全部继承。Chromium / Electron 拒绝
 * 以低完整性可执行文件启动，表现为 `pnpm dev` 里 Electron 立刻退出、只留下
 * `exit code 2147483651`（0x80000003），终端没有其它报错。
 *
 * 这个脚本在 dev / build 前跑一次：只有检测到 Low 标签才执行 `icacls` 重置，
 * 正常情况下只是一次几十毫秒的探测；重置失败不阻断构建，只打印警告。
 *
 * 注意两点：
 * 1. 只重置根目录的标签不够——`(OI)(CI)` 继承标志只对之后新建的文件生效，
 *    沙箱时期已经写盘的 node_modules 等文件仍保留 Low，必须用 /t 递归重置。
 * 2. 沙箱还给根目录留了一条 `Everyone:(CI)(DENY)(S,DC)` 的 deny ACE，
 *    它会阻止对子目录修改安全描述符（icacls 报 Access is denied），
 *    所以递归重置前先移除这条 deny。
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') process.exit(0);

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(scriptDir, '../../..');
const electronExe = path.join(workspaceRoot, 'apps/main/node_modules/electron/dist/electron.exe');

function icacls(args) {
  return execFileSync('icacls', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
}

function hasLowLabel(target) {
  try {
    // 中文系统上标签名可能是本地化的，SID 形式一并匹配。
    return /Low Mandatory Level|S-1-16-4096/i.test(icacls([target]));
  } catch {
    return false;
  }
}

const probe = existsSync(electronExe) ? electronExe : workspaceRoot;
if (!hasLowLabel(probe)) process.exit(0);

console.warn(
  '[fix-low-integrity] 工作区带 Low 完整性标签（DSH 沙箱遗留），Electron 会启动失败，正在重置…',
);

// 1) 移除沙箱遗留的 deny ACE（Everyone:(CI)(DENY)(S,DC)），
//    否则下面 /t 递归重置时所有子目录都会报 Access is denied。
try {
  icacls([workspaceRoot, '/remove:d', '*S-1-1-0']);
  console.warn('[fix-low-integrity] 已移除沙箱遗留的 deny ACE。');
} catch (error) {
  console.warn(`[fix-low-integrity] 移除 deny ACE 失败（继续执行）：${error.message}`);
}

// 2) 递归重置整棵工作区树的标签（含已存在的文件）。
//    /t 递归、/c 出错继续、/q 只输出错误。
try {
  icacls([workspaceRoot, '/setintegritylevel', '(OI)(CI)Medium', '/t', '/c', '/q']);
  console.warn('[fix-low-integrity] 已重置为 Medium。');
} catch (error) {
  console.warn(`[fix-low-integrity] 重置失败（继续执行）：${error.message}`);
}
