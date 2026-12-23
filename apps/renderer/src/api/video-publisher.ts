import { $request } from '~/composables/useRequest';

export interface VideoPublisherCreatorVo {
  id: string;
  username: string;
  nickname: string;
}

export interface VideoPublisherVo {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  createdBy: VideoPublisherCreatorVo | null;
}

export interface VideoPublisherPageVo {
  records: VideoPublisherVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoPublisherQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
}

export interface CreateVideoPublisherDto {
  name: string;
  description?: string;
}

export interface UpdateVideoPublisherDto {
  id: string;
  name?: string;
  /** 传空串表示清空，未传保持原值。 */
  description?: string;
}

const RESOURCE = '/video-publisher';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parsePublisherCreator(value: unknown): VideoPublisherCreatorVo | null {
  if (typeof value === 'string') {
    const username = value.trim();
    return username ? { id: '', username, nickname: '' } : null;
  }

  if (!isRecord(value)) return null;

  const creator: VideoPublisherCreatorVo = {
    id: readString(value.id),
    username: readString(value.username),
    nickname: readString(value.nickname),
  };

  return creator.id || creator.username || creator.nickname ? creator : null;
}

function parseVideoPublisher(value: unknown): VideoPublisherVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    throw new Error('发行商数据格式异常');
  }

  return {
    id: value.id,
    name: value.name,
    description: readString(value.description),
    createdAt: readString(value.createdAt),
    createdBy: parsePublisherCreator(value.createdBy),
  };
}

function parseVideoPublisherPage(value: unknown): VideoPublisherPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('发行商列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoPublisher(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export async function fetchVideoPublisherPage(
  query: VideoPublisherQueryDto,
): Promise<VideoPublisherPageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoPublisherPage(data);
}

export async function fetchVideoPublisherDetail(id: string): Promise<VideoPublisherVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoPublisher(data);
}

export async function createVideoPublisher(
  payload: CreateVideoPublisherDto,
): Promise<VideoPublisherVo> {
  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoPublisher(data);
}

export async function updateVideoPublisher(
  payload: UpdateVideoPublisherDto,
): Promise<VideoPublisherVo> {
  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoPublisher(data);
}

export async function deleteVideoPublisher(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('发行商删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoPublisherErrorMessage(error: unknown, fallback: string): string {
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
