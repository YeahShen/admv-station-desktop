import { $request } from '~/composables/useRequest';

export interface ActressTypeVo {
  id: string;
  title: string;
  createdAt: string;
  createdBy: string;
}

export interface ActressTypePageVo {
  records: ActressTypeVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface ActressTypeQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
}

export interface CreateActressTypeDto {
  title: string;
}

export interface UpdateActressTypeDto {
  id: string;
  title: string;
}

const RESOURCE = '/actress-type';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function parseActressType(value: unknown): ActressTypeVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('演员类型数据格式异常');
  }

  return {
    id: value.id,
    title: value.title,
    createdAt: typeof value.createdAt === 'string' ? value.createdAt : '',
    createdBy: typeof value.createdBy === 'string' ? value.createdBy : '',
  };
}

function parseActressTypePage(value: unknown): ActressTypePageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('演员类型列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseActressType(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export async function fetchActressTypePage(query: ActressTypeQueryDto): Promise<ActressTypePageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseActressTypePage(data);
}

export async function fetchActressTypeDetail(id: string): Promise<ActressTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseActressType(data);
}

export async function createActressType(payload: CreateActressTypeDto): Promise<ActressTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });

  return parseActressType(data);
}

export async function updateActressType(payload: UpdateActressTypeDto): Promise<ActressTypeVo> {
  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });

  return parseActressType(data);
}

export async function deleteActressType(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('演员类型删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getActressTypeErrorMessage(error: unknown, fallback: string): string {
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
