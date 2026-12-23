import { $request } from '~/composables/useRequest';

export interface VideoTagVo {
  id: string;
  title: string;
  description: string;
  color: string;
  sortOrder: number;
  createdAt: string;
  createdBy: string;
}

export interface VideoTagPageVo {
  records: VideoTagVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoTagQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
}

export interface CreateVideoTagDto {
  title: string;
  description?: string;
  color?: string;
  sortOrder?: number;
}

export interface UpdateVideoTagDto {
  id: string;
  title?: string;
  /** 传空串表示清空，未传保持原值。 */
  description?: string;
  /** 传空串表示清空，未传保持原值。 */
  color?: string;
  sortOrder?: number;
}

const RESOURCE = '/video-tag';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseVideoTag(value: unknown): VideoTagVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('视频标签数据格式异常');
  }

  return {
    id: value.id,
    title: value.title,
    description: readString(value.description),
    color: readString(value.color),
    sortOrder: isFiniteNumber(value.sortOrder) ? value.sortOrder : 0,
    createdAt: readString(value.createdAt),
    createdBy: readString(value.createdBy),
  };
}

function parseVideoTagPage(value: unknown): VideoTagPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('视频标签列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoTag(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export async function fetchVideoTagPage(query: VideoTagQueryDto): Promise<VideoTagPageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoTagPage(data);
}

export async function fetchVideoTagDetail(id: string): Promise<VideoTagVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoTag(data);
}

export async function createVideoTag(payload: CreateVideoTagDto): Promise<VideoTagVo> {
  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoTag(data);
}

export async function updateVideoTag(payload: UpdateVideoTagDto): Promise<VideoTagVo> {
  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoTag(data);
}

export async function deleteVideoTag(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('视频标签删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoTagErrorMessage(error: unknown, fallback: string): string {
  if (isRecord(error)) {
    if (error.statusCode === 401 || error.status === 401) {
      return '登录已失效，请重新登录';
    }

    const body = error.data;
    if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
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
