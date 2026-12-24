import { ON_EVENT, type AddUploadTaskPayload } from '@admv-station/shared-types';
import { $request } from '~/composables/useRequest';

export type HugeUploadFileType = 'VIDEO' | 'ZIP';

interface CreateUploadTaskBaseInput {
  fileType: HugeUploadFileType;
  jsonData?: string;
  title?: string;
}

export type CreateUploadTaskInput =
  | (CreateUploadTaskBaseInput & { file: File })
  | (CreateUploadTaskBaseInput & { filePath: string; fileName: string; fileSize: number });

interface CreateUploadTaskDto {
  jsonData: string;
  fileType: HugeUploadFileType;
  fileName: string;
  fileExt: string;
  fileSize: number;
  chunkSize: number;
  totalChunks: number;
}

const RESOURCE = '/huge-upload';
const DEFAULT_CHUNK_SIZE = 1024;
const MAX_FILE_NAME_LENGTH = 255;
const MAX_FILE_EXT_LENGTH = 32;

function getFileExt(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');

  return dotIndex >= 0 ? fileName.slice(dotIndex + 1) : '';
}

function resolveChunkSize(): number {
  const configured = Number(useRuntimeConfig().public.uploadChunkSize);

  return Number.isInteger(configured) && configured > 0 ? configured : DEFAULT_CHUNK_SIZE;
}

function getLocalFilePath(file: File): string {
  if (!import.meta.client || !window.electronAPI?.getPathForFile) {
    throw new Error('当前环境不支持本地上传');
  }

  const filePath = window.electronAPI.getPathForFile(file);

  if (!filePath) {
    throw new Error('无法获取文件的本地路径');
  }

  return filePath;
}

function parseUploadTaskId(value: unknown): string {
  if (typeof value !== 'string' || !value) {
    throw new Error('上传任务创建结果格式异常');
  }

  return value;
}

/**
 * 创建大文件上传任务：
 * 1. 向服务端登记文件元数据，拿到分片任务 id；
 * 2. 通过 IPC 通知主进程入队，由主进程负责切片、并发上传与持久化。
 */
export async function createUploadTask(input: CreateUploadTaskInput): Promise<string> {
  const { fileType, jsonData = '', title } = input;
  const { filePath, fileName, fileSize } =
    'file' in input
      ? {
          filePath: getLocalFilePath(input.file),
          fileName: input.file.name,
          fileSize: input.file.size,
        }
      : input;

  if (fileSize <= 0) {
    throw new Error('文件内容为空，无法上传');
  }
  if (fileName.length > MAX_FILE_NAME_LENGTH) {
    throw new Error(`文件名长度不能超过 ${MAX_FILE_NAME_LENGTH} 个字符`);
  }

  const fileExt = getFileExt(fileName);

  if (fileExt.length > MAX_FILE_EXT_LENGTH) {
    throw new Error(`文件扩展名长度不能超过 ${MAX_FILE_EXT_LENGTH} 个字符`);
  }

  const chunkSize = resolveChunkSize();
  const dto: CreateUploadTaskDto = {
    jsonData,
    fileType,
    fileName,
    fileExt,
    fileSize,
    chunkSize,
    totalChunks: Math.ceil(fileSize / chunkSize),
  };

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: dto,
  });
  const id = parseUploadTaskId(data);
  const payload: AddUploadTaskPayload = {
    id,
    title: title ?? fileName,
    filePath,
    size: fileSize,
    createdTime: Date.now(),
    fileType,
  };

  window.electronAPI.send(ON_EVENT.ADD_UPLOAD_TASK, payload);

  return id;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** 与其它 API 模块一致：只透出后端可读的业务错误，避免把整页 HTML 错误当作提示。 */
export function getHugeFileUploadErrorMessage(error: unknown, fallback: string): string {
  if (isRecord(error)) {
    if (error.statusCode === 401 || error.status === 401) {
      return '登录已失效，请重新登录';
    }

    const body = error.data;
    if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }

    if (typeof error.statusCode === 'number' || typeof error.status === 'number') {
      return fallback;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
