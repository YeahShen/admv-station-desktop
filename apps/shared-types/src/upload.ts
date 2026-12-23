export type UploadStatus =
  'pause' | 'uploading' | 'wait' | 'finish' | 'error' | 'checkChunk' | 'merge';

const UPLOAD_STATUS_MAP = {
  pause: true,
  uploading: true,
  wait: true,
  finish: true,
  error: true,
  checkChunk: true,
  merge: true,
} satisfies Record<UploadStatus, true>;

export function isUploadStatus(value: unknown): value is UploadStatus {
  return typeof value === 'string' && Object.hasOwn(UPLOAD_STATUS_MAP, value);
}

export type ListenerType = 'status' | 'progress';

/** `get-upload-tasks` 的过滤条件：未完成 / 已完成 */
export type UploadTaskFilter = 'unfinished' | 'finish';

export interface UploadTaskOptions {
  id: string;
  title: string;
  filePath: string;
  size: number;
  createdTime: number;
  status: UploadStatus;
  uploadedChunk: string;

  finishTime?: number;
  progressRate?: number;
  uploadedSize?: number;

  fileType: string;
  errorCause?: string;

  creator: string;
}

/**
 * 渲染进程新建上传任务的入参。
 * `status` / `chunkSize` / `uploadedChunk` 由主进程决定，不接受渲染层指定，
 * 否则分片边界和进度记录会与本地实现脱节。
 */
export type AddUploadTaskPayload = Pick<
  UploadTaskOptions,
  'id' | 'title' | 'filePath' | 'size' | 'createdTime'
> & {
  fileType?: string;
};
