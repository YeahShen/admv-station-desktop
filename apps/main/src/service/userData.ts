import { app } from 'electron'
import log from 'electron-log'
import fs from 'node:fs'
import path from 'node:path'

/**
 * 数据目录（userData）解析与落位。
 *
 * Electron 默认拿 package.json 的 `name` 当目录名，而这个包名是
 * `@admv-station/main-process`，安装后就变成 `%APPDATA%\@admv-station\main-process`。
 * 这里统一改成「产品名」目录（`AMY_APP_NAME`，构建期注入成 `APP_NAME`），
 * 并允许部署时用环境变量 `AMY_USER_DATA_DIR` 整目录覆盖。
 *
 * 为什么覆盖项走 process.env 而不是构建期注入：
 * 同一个安装包可能装到多台机器，数据放哪个盘只有运行时才知道；构建期注入只能
 * 改默认值（改 AMY_APP_NAME 就行），改不了某台机器的绝对路径。
 *
 * 目录必须在这里算清楚，不能只依赖 app.setPath 的时序：electron-store 在
 * import 时就把 `app.getPath('userData')` 存成了 defaultCwd，而 auth / identity
 * 两个 store 是模块加载时就 new 出来的。所以各 store 一律显式传
 * `cwd: getUserDataDir()`，谁先加载都不会落错地方。
 */

/** 运行时可覆盖的数据目录；相对路径按 %APPDATA% 解析，避免依赖不可控的启动目录 */
const USER_DATA_DIR_ENV = 'AMY_USER_DATA_DIR'

/** 旧版本把包名直接写进了 userData，升级时把这份数据搬过来，避免丢登录态与上传记录 */
const LEGACY_DIR_SEGMENTS = ['@admv-station', 'main-process']

let resolvedDir: string | null = null
let migratedFrom: string | null = null
let migrationError: string | null = null

/** 默认目录：`%APPDATA%\<产品名>` */
function defaultUserDataDir() {
  return path.join(app.getPath('appData'), APP_NAME)
}

/** 环境变量覆盖（相对路径相对 %APPDATA%） */
function overrideUserDataDir(): string | null {
  const raw = process.env[USER_DATA_DIR_ENV]?.trim()

  if (!raw) return null

  return path.isAbsolute(raw) ? raw : path.join(app.getPath('appData'), raw)
}

/**
 * 把旧版本的数据目录整个搬到新目录（只在目标不存在时做一次）。
 * 失败不阻断启动：数据还在旧目录，日志里留路径让用户自己拷。
 */
function migrateLegacyUserData(targetDir: string) {
  if (fs.existsSync(targetDir)) return

  const legacyDir = path.join(app.getPath('appData'), ...LEGACY_DIR_SEGMENTS)

  if (!fs.existsSync(legacyDir)) return

  try {
    fs.renameSync(legacyDir, targetDir)
    migratedFrom = legacyDir
  } catch (error) {
    migrationError = error instanceof Error ? error.message : String(error)
  }
}

/**
 * 解析数据目录。首次调用时创建目录、迁移旧数据，之后走缓存。
 *
 * 注意这是**有副作用**的：调用点都在 store 构造参数里，必须早于 electron-store
 * 读取文件（conf 是构造时就 read 的），所以不能拆成「先解析、再初始化」两步。
 */
export function getUserDataDir(): string {
  if (resolvedDir) return resolvedDir

  const override = overrideUserDataDir()
  const preferred = override ?? defaultUserDataDir()

  // 迁移必须在创建目标目录之前：migrateLegacyUserData 以「目标还不存在」为前提，
  // 先 mkdir 的话它永远会早退，旧数据就再也搬不过来了
  if (!override) migrateLegacyUserData(preferred)

  try {
    fs.mkdirSync(preferred, { recursive: true })
    resolvedDir = preferred
  } catch (error) {
    // 配错的盘符 / 没权限的目录不该让应用起不来：退回默认目录，日志里留原因
    const fallback = defaultUserDataDir()

    log.error(`[paths] 数据目录不可用（${preferred}），回退到 ${fallback}：`, error)

    fs.mkdirSync(fallback, { recursive: true })
    resolvedDir = fallback
  }

  return resolvedDir
}

/**
 * 把 Electron 自己的路径也挪到数据目录下。
 *
 * `app.setPath('userData')` 只改 Electron 的默认目录，Chromium 的 cookies / cache
 * 走 `sessionData`，electron-log 走 `logs`，三个都要显式设；并且必须在 ready 之前，
 * 否则缓存已经落到旧位置。单实例锁也按 userData 算，所以要在取锁之前调用。
 */
export function applyUserDataDir(): void {
  const dir = getUserDataDir()
  const logsDir = path.join(dir, 'logs')

  // app.setPath 要求目标目录已存在，否则直接抛
  fs.mkdirSync(logsDir, { recursive: true })

  app.setName(APP_NAME)
  app.setPath('userData', dir)
  app.setPath('sessionData', dir)
  app.setPath('logs', logsDir)

  const source = process.env[USER_DATA_DIR_ENV]?.trim() ? `（来自 ${USER_DATA_DIR_ENV}）` : ''

  log.info(`[paths] 数据目录：${dir}${source}`)

  if (migratedFrom) {
    log.info(`[paths] 已把旧版本数据从 ${migratedFrom} 迁移过来`)
  }

  if (migrationError) {
    log.warn(`[paths] 旧数据目录迁移失败（${migrationError}），旧数据仍保留在原路径`)
  }
}
