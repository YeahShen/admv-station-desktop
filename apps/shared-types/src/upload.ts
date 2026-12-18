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
