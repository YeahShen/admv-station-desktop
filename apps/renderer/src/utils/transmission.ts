import type { UploadStatus, UploadTaskOptions } from '@admv-station/shared-types';
import dayjs from 'dayjs';

export type UploadStatusColor = 'success' | 'info' | 'warning' | 'error' | 'neutral';

export interface UploadStatusMeta {
  label: string;
  color: UploadStatusColor;
}

const UPLOAD_STATUS_META: Record<UploadStatus, UploadStatusMeta> = {
  uploading: { label: '上传中', color: 'info' },
  wait: { label: '排队中', color: 'neutral' },
  pause: { label: '已暂停', color: 'neutral' },
  checkChunk: { label: '校验分片', color: 'info' },
  merge: { label: '合并中', color: 'warning' },
  error: { label: '上传失败', color: 'error' },
  finish: { label: '已完成', color: 'success' },
};

const VIDEO_FILE_EXTENSIONS = new Set([
  'mp4',
  'mkv',
  'avi',
  'mov',
  'wmv',
  'flv',
  'webm',
  'm4v',
  'ts',
  'mpg',
  'mpeg',
]);

export function getUploadStatusMeta(status: UploadStatus): UploadStatusMeta {
  return UPLOAD_STATUS_META[status];
}

/**
 * 行首图标表达文件本身（视频 / 压缩包 / 普通文件），状态色留给徽标和进度条，
 * 避免一行里同一种颜色出现三次。
 */
export function getUploadFileIcon(task: Pick<UploadTaskOptions, 'title' | 'fileType'>): string {
  const fileType = task.fileType.toLowerCase();

  if (fileType.includes('video')) return 'solar:video-library-broken';
  if (fileType.includes('zip') || fileType.includes('rar') || fileType.includes('archive')) {
    return 'solar:archive-broken';
  }

  const dotIndex = task.title.lastIndexOf('.');
  const extension = dotIndex >= 0 ? task.title.slice(dotIndex + 1).toLowerCase() : '';

  return VIDEO_FILE_EXTENSIONS.has(extension) ? 'solar:video-library-broken' : 'solar:file-broken';
}

function clampProgress(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function getProgressRatio(task: UploadTaskOptions): number {
  if (task.status === 'finish') return 1;

  if (typeof task.progressRate === 'number' && Number.isFinite(task.progressRate)) {
    return clampProgress(task.progressRate);
  }

  if (
    task.size > 0 &&
    typeof task.uploadedSize === 'number' &&
    Number.isFinite(task.uploadedSize)
  ) {
    return clampProgress(task.uploadedSize / task.size);
  }

  return 0;
}

/** 任务进度统一换算成 0–100 的整数百分比。 */
export function getUploadProgress(task: UploadTaskOptions): number {
  return Math.round(getProgressRatio(task) * 100);
}

export function getUploadedSize(task: UploadTaskOptions): number {
  if (typeof task.uploadedSize === 'number' && Number.isFinite(task.uploadedSize)) {
    return Math.min(task.size, Math.max(0, task.uploadedSize));
  }

  return Math.round(task.size * getProgressRatio(task));
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';

  let value = bytes;
  let unit = 'B';

  for (const nextUnit of ['KB', 'MB', 'GB', 'TB']) {
    if (value < 1024) break;
    value /= 1024;
    unit = nextUnit;
  }

  const digits = unit === 'B' || value >= 100 ? 0 : 1;
  return `${value.toFixed(digits)} ${unit}`;
}

export function formatTaskTime(timestamp: number | undefined, pattern = 'MM-DD HH:mm'): string {
  if (typeof timestamp !== 'number' || !Number.isFinite(timestamp) || timestamp <= 0) return '—';

  const date = dayjs(timestamp);
  return date.isValid() ? date.format(pattern) : '—';
}

export function canPauseTask(status: UploadStatus): boolean {
  return (
    status === 'uploading' || status === 'wait' || status === 'checkChunk' || status === 'merge'
  );
}

export function canStartTask(status: UploadStatus): boolean {
  return status === 'pause' || status === 'error';
}
