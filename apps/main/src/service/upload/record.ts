import { isUploadStatus, type UploadTaskOptions } from '@admv-station/shared-types';
import { UPLOAD_CHUNK_SIZE } from '../../utils/constants';
import { getDB } from '../../utils/sqlite-db';

type UpdatableTaskOptions = Pick<
  UploadTaskOptions,
  | 'title'
  | 'filePath'
  | 'size'
  | 'createdTime'
  | 'finishTime'
  | 'status'
  | 'creator'
  | 'uploadedChunk'
  | 'fileType'
>;

/**
 * 领域字段到数据库列的映射。
 * 表里的 `author` / `chunkSize` 是历史库结构：`creator` 写入 `author`，
 * `chunkSize` 不再是任务字段，统一按当前分片大小常量落库。
 * patch 的 key 虽来自内部调用，仍只允许这里列出的字段，避免被拼进 SQL。
 */
const FIELD_TO_COLUMN = {
  title: 'title',
  filePath: 'filePath',
  size: 'size',
  createdTime: 'createdTime',
  finishTime: 'finishTime',
  status: 'status',
  creator: 'author',
  uploadedChunk: 'uploadedChunk',
  fileType: 'fileType',
} satisfies Record<keyof UpdatableTaskOptions, string>;

// uploadedChunk 落库统一格式：number[] → 逗号分隔字符串（与读取侧 split(',') 契约一致）
function serializeUploadedChunk(uploadedChunk: string | readonly number[]): string {
  return typeof uploadedChunk === 'string' ? uploadedChunk : uploadedChunk.join(',');
}

interface UploadTaskRow {
  id: string;
  title: string;
  filePath: string;
  size: number;
  createdTime: number;
  finishTime: number | null;
  status: unknown;
  creator: string | number | null;
  uploadedChunk: string | null;
  fileType: string | null;
}

/**
 * 读取未删除的上传任务。
 * 读取时把可空列归一成类型声明的形态（status / uploadedChunk / fileType 在库里允许为 NULL），
 * 否则调用方拿到的就是 `null`，与 `UploadTaskOptions` 的声明不符。
 */
export async function getUploadTask(): Promise<UploadTaskOptions[]> {
  const db = getDB();
  if (!db) throw new Error('数据库未初始化');

  try {
    // node:sqlite 是同步 API：prepare(...).all() 直接返回行数组
    const rows = db
      .prepare(
        `SELECT
          id, title, filePath, size, createdTime, finishTime, status,
          author AS creator, uploadedChunk, fileType
        FROM upload_task WHERE COALESCE(deleted, 0) = 0`,
      )
      .all() as unknown as UploadTaskRow[];

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      filePath: row.filePath,
      size: row.size,
      createdTime: row.createdTime,
      finishTime: row.finishTime ?? undefined,
      status: isUploadStatus(row.status) ? row.status : 'pause',
      creator: String(row.creator ?? ''),
      uploadedChunk: row.uploadedChunk ?? '',
      fileType: row.fileType ?? '',
    }));
  } catch (err) {
    console.error('查询失败:', err instanceof Error ? err.message : err);
    throw err;
  }
}

export function deleteTask(id: string) {
  const db = getDB();
  if (!db) {
    console.error('删除上传任务失败: 数据库未初始化');
    return;
  }

  try {
    db.prepare('UPDATE upload_task SET deleted=1 where id=(?)').run(id);
  } catch (err) {
    console.error('删除上传任务失败:', err instanceof Error ? err.message : err);
  }
}

export function insertTask(options: UploadTaskOptions) {
  const db = getDB();
  if (!db) {
    console.error('插入上传任务失败: 数据库未初始化');
    return;
  }

  const uploadedChunk = serializeUploadedChunk(options.uploadedChunk);

  // INSERT OR REPLACE：同一个 id 重复入队（重试、恢复后再插入）需幂等 upsert
  try {
    db.prepare(
      `INSERT OR REPLACE INTO upload_task (
        id, title, filePath, size, chunkSize, createdTime, finishTime, status, author,
        uploadedChunk, fileType, deleted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`,
    ).run(
      options.id,
      options.title,
      options.filePath,
      options.size,
      UPLOAD_CHUNK_SIZE,
      options.createdTime,
      options.finishTime ?? null,
      options.status,
      options.creator ?? '',
      uploadedChunk,
      options.fileType ?? '',
    );
  } catch (err) {
    console.error('插入上传任务失败:', err instanceof Error ? err.message : err);
  }
}

export function updateTask(id: string, patch: Partial<UpdatableTaskOptions>) {
  const db = getDB();
  if (!db) {
    console.error('更新上传任务失败: 数据库未初始化');
    return;
  }

  const sets: string[] = [];
  const params: (string | number)[] = [];

  // 只更新调用方提供的字段，避免 record 事件携带的旧 status 误覆盖实时状态
  (Object.keys(patch) as (keyof UpdatableTaskOptions)[]).forEach((key) => {
    const value = patch[key];

    if (value === undefined || !Object.hasOwn(FIELD_TO_COLUMN, key)) return;

    sets.push(`${FIELD_TO_COLUMN[key]} = ?`);
    params.push(
      key === 'uploadedChunk'
        ? serializeUploadedChunk(value as string | readonly number[])
        : (value as string | number),
    );
  });

  if (sets.length === 0) return;

  try {
    db.prepare(`UPDATE upload_task SET ${sets.join(', ')} WHERE id = ?`).run(...params, id);
  } catch (err) {
    console.error('更新上传任务失败:', err instanceof Error ? err.message : err);
  }
}
