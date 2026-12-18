import axios, { type AxiosInstance } from 'axios';
import FormData from 'form-data';
import type { Readable } from 'node:stream';
import { isUploadStatus, type UploadStatus } from '@admv-station/shared-types';
import { BASE_URL_PATH } from '../../utils/constants';

const REQUEST_TIMEOUT = 60_000;

export type UploadChunkRequest = {
  id: string;
  index: number;
  stream: Readable;
  signal: AbortSignal;
};

export interface UploadApi {
  uploadChunk(request: UploadChunkRequest): Promise<void>;
  checkChunk(id: string, signal: AbortSignal): Promise<{ loseChunk: number[] }>;
  nextStep(id: string, signal: AbortSignal): Promise<void>;
  fetchStatus(id: string, signal: AbortSignal): Promise<UploadStatus>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseLoseChunk(data: unknown): number[] {
  if (!isRecord(data) || !Array.isArray(data.loseChunk)) {
    throw new Error('校验分片失败：服务端返回格式异常');
  }

  const items: unknown[] = data.loseChunk;
  const loseChunk: number[] = [];

  for (const item of items) {
    if (typeof item !== 'number' || !Number.isInteger(item)) {
      throw new Error('校验分片失败：服务端返回格式异常');
    }

    loseChunk.push(item);
  }

  return loseChunk;
}

function createRequest(): AxiosInstance {
  return axios.create({
    // 必须走本地 Koa（BASE_URL_PATH）而不是 BASE_URL：/api 代理会统一注入
    // Authorization / X_PLATFORM，直连后端的分片请求会 401。改这里之前先看 app/server/index.ts
    baseURL: BASE_URL_PATH,
    timeout: REQUEST_TIMEOUT,
  });
}

export function createUploadApi(client: AxiosInstance = createRequest()): UploadApi {
  return {
    async uploadChunk({ id, index, stream, signal }: UploadChunkRequest): Promise<void> {
      const form = new FormData();
      form.append('chunk', stream);
      form.append('index', index);
      form.append('id', id);

      await client.post('/api/huge-upload/chunk', form, {
        headers: form.getHeaders(),
        signal,
      });
    },

    async checkChunk(id: string, signal: AbortSignal): Promise<{ loseChunk: number[] }> {
      const { data } = await client.get<unknown>('/api/huge-upload/check-chunk', {
        params: { id },
        signal,
      });

      return { loseChunk: parseLoseChunk(data) };
    },

    async nextStep(id: string, signal: AbortSignal): Promise<void> {
      await client.post('/api/huge-upload/next-step', null, {
        params: { id },
        signal,
      });
    },

    async fetchStatus(id: string, signal: AbortSignal): Promise<UploadStatus> {
      const { data } = await client.get<unknown>('/api/huge-upload/check-status', {
        params: { id },
        signal,
      });

      if (!isUploadStatus(data)) {
        throw new Error(`未知的上传状态：${String(data)}`);
      }

      return data;
    },
  };
}

let defaultApi: UploadApi | undefined;

/** 默认共享实例：多个任务复用同一个 axios 连接池；测试可注入自己的 UploadApi */
export function getDefaultUploadApi(): UploadApi {
  defaultApi ??= createUploadApi();
  return defaultApi;
}
