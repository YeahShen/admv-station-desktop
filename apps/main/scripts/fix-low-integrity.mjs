#!/usr/bin/env node
/**
 * 处理工作区的 Low 强制完整性标签（仅 Windows 生效）。
 *
 * 背景：DSH 的 Windows 沙箱在下发工作区写权限时，会给工作区根目录加一个
 * Low mandatory label（no-write-up），子文件全部继承。Chromium / Electron 拒绝
 * 以低完整性可执行文件启动，表现为 `pnpm dev` 里 Electron 立刻退出、只留下
 * `exit code 2147483645/2147483651`，终端没有其它报错。
 *
 * 这个脚本在 dev / build 前跑一次：
 * 1. 如果 Electron 可执行文件带有 Low 标签，先尝试用 `icacls` 重置标签；
 * 2. 如果当前进程没有权限重置（常见于普通用户终端），而工作区根目录本身
 *    已是 Medium，则把 Electron 的 dist 复制到根目录下的 `.electron-dist`
 *    （新建目录会继承根目录的 Medium 标签），供 electron.vite.config.ts 通过
 *    ELECTRON_EXEC_PATH 使用。
 * 正常情况下只是一次几十毫秒的探测。
 */
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

if (process.platform !== 'win32') process.exit(0)

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const workspaceRoot = path.resolve(scriptDir, '../../..')
const electronDir = path.join(workspaceRoot, 'apps/main/node_modules/electron')
const electronDist = path.join(electronDir, 'dist')
const electronExe = path.join(electronDist, 'electron.exe')
const fallbackDist = path.join(workspaceRoot, '.electron-dist')
const fallbackExe = path.join(fallbackDist, 'electron.exe')

if (!existsSync(electronExe)) process.exit(0)

function icacls(args) {
  return execFileSync('icacls', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
}

function hasLowLabel(target) {
  try {
    // 中文系统上标签名可能是本地化的，SID 形式一并匹配。
    return /Low Mandatory Level|S-1-16-4096/i.test(icacls([target]))
  } catch {
    return false
  }
}

function removeFallback() {
  if (!existsSync(fallbackDist)) return
  try {
    rmSync(fallbackDist, { recursive: true, force: true })
  } catch {
    // 清理旧副本失败不影响启动
  }
}

function tryResetLabel(target) {
  try {
    icacls([target, '/setintegritylevel', '(OI)(CI)Medium'])
  } catch {
    // 普通用户终端通常没有修改完整性标签的权限，继续走复制兜底
  }
}

// 工作区根目录本身带 Low 标签时先尝试重置；否则新建的目录会继续继承 Low。
if (hasLowLabel(workspaceRoot)) {
  console.warn('[fix-low-integrity] 工作区根目录带 Low 完整性标签，尝试重置为 Medium…')
  tryResetLabel(workspaceRoot)
}

if (!hasLowLabel(electronExe)) {
  // Electron 可执行文件标签正常，清理之前生成的兜底副本。
  removeFallback()
  process.exit(0)
}

console.warn(
  '[fix-low-integrity] Electron 可执行文件带 Low 完整性标签（DSH 沙箱遗留），Chromium 拒绝启动，尝试修复…'
)
tryResetLabel(electronExe)

if (!hasLowLabel(electronExe)) {
  removeFallback()
  console.warn('[fix-low-integrity] 已重置为 Medium。')
  process.exit(0)
}

if (hasLowLabel(workspaceRoot)) {
  console.warn(
    '[fix-low-integrity] 无法重置工作区根目录的 Low 标签，且无权限重置 Electron，无法创建 Medium 副本；请以管理员身份在终端执行：icacls "<工作区>" /setintegritylevel "(OI)(CI)Medium" /T'
  )
  process.exit(0)
}

const electronVersion = JSON.parse(
  readFileSync(path.join(electronDir, 'package.json'), 'utf8')
).version
const fallbackVersionFile = path.join(fallbackDist, 'version')
const fallbackUpToDate =
  existsSync(fallbackExe) &&
  existsSync(fallbackVersionFile) &&
  readFileSync(fallbackVersionFile, 'utf8').trim() === electronVersion &&
  !hasLowLabel(fallbackExe)

if (!fallbackUpToDate) {
  console.warn('[fix-low-integrity] 正在创建 Medium 完整性副本 .electron-dist …')
  try {
    removeFallback()
    cpSync(electronDist, fallbackDist, { recursive: true })
  } catch (error) {
    console.warn(`[fix-low-integrity] 创建副本失败（继续执行）：${error.message}`)
    process.exit(0)
  }
}

if (hasLowLabel(fallbackExe)) {
  console.warn('[fix-low-integrity] 副本仍带 Low 标签，请以管理员身份重置工作区完整性标签。')
} else {
  console.warn(
    `[fix-low-integrity] 已使用 Medium 完整性副本：${path.relative(process.cwd(), fallbackExe)}`
  )
}
