import { $request } from '~/composables/useRequest';

export interface VideoMosaicTypeVo {
  id: string;
  title: string;
}

export interface VideoMosaicTypePageVo {
  records: VideoMosaicTypeVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoMosaicTypeQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
}

export interface CreateVideoMosaicTypeDto {
  title: string;
}

export interface UpdateVideoMosaicTypeDto {
  id: string;
  title: string;
}

const RESOURCE = '/video-mosaic-type';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseVideoMosaicType(value: unknown): VideoMosaicTypeVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('马赛克类型数据格式异常');
  }

  return {
    id: value.id,
    title: value.title,
  };
}

function parseVideoMosaicTypePage(value: unknown): VideoMosaicTypePageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('马赛克类型列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoMosaicType(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export async function fetchVideoMosaicTypePage(
  query: VideoMosaicTypeQueryDto,
): Promise<VideoMosaicTypePageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoMosaicTypePage(data);
}

export async function fetchVideoMosaicTypeDetail(id: string): Promise<VideoMosaicTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoMosaicType(data);
}

export async function createVideoMosaicType(
  payload: CreateVideoMosaicTypeDto,
): Promise<VideoMosaicTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoMosaicType(data);
}

export async function updateVideoMosaicType(
  payload: UpdateVideoMosaicTypeDto,
): Promise<VideoMosaicTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });

  return parseVideoMosaicType(data);
}

export async function deleteVideoMosaicType(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('马赛克类型删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoMosaicTypeErrorMessage(error: unknown, fallback: string): string {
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
