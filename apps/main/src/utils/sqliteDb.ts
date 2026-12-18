import path from 'node:path'
import log from 'electron-log'
import { DatabaseSync } from 'node:sqlite'

let db: DatabaseSync | undefined

/**
 * 补列迁移：`CREATE TABLE IF NOT EXISTS` 对已存在的库不会新增字段，
 * 老库里缺的列在启动时用 ALTER TABLE 补上（node:sqlite 没有内置迁移）。
 */
function ensureColumn(dbInstance: DatabaseSync, table: string, column: string, type: string): void {
  const columns = dbInstance.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]

  if (!columns.some((item) => item.name === column)) {
    dbInstance.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`)
    log.info(`数据库补列：${table}.${column}`)
  }
}

export function initDB() {
  try {
    // 用统一的解析结果，而不是 app.getPath('userData')：库文件要跟 setting / auth 同目录
    const dbPath = path.join(getUserDataDir(), 'data.db')

    // 创建数据库连接（同步）
    db = new DatabaseSync(dbPath)
    log.info('数据库连接成功')

    db.exec(`CREATE TABLE IF NOT EXISTS upload_task (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      filePath TEXT NOT NULL,
      size INTEGER NOT NULL,
      chunkSize INTEGER NOT NULL,
      createdTime INTEGER NOT NULL,
      finishTime INTEGER,
      status TEXT,
      author INTEGER,
      uploadedChunk TEXT,
      fileType TEXT,
      deleted INTEGER
    )`)

    // 历史库没有 fileType，重启后任务的 fileType 会丢成 undefined，这里补齐
    ensureColumn(db, 'upload_task', 'fileType', 'TEXT')

    db.exec('CREATE INDEX IF NOT EXISTS idx_upload_task_deleted ON upload_task(deleted)')
  } catch (e: any) {
    log.info('数据库初始化失败:', e.message)
  }
}

/** 取数据库连接；`initDB` 失败时返回 undefined，调用方必须判空 */
export function getDB(): DatabaseSync | undefined {
  return db
}
