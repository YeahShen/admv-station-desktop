import { $request } from '~/composables/useRequest';

export interface CountryVo {
  id: string;
  code: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseCountry(value: unknown): CountryVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    throw new Error('国家/地区数据格式异常');
  }

  return {
    id: value.id,
    code: typeof value.code === 'string' ? value.code : '',
    name: value.name,
  };
}

/** 不分页返回全部国家/地区，后端已按名称升序排列。 */
export async function fetchAllCountries(): Promise<CountryVo[]> {
  const data = await $request<unknown>('/country/getAll', { method: 'POST' });

  if (!Array.isArray(data)) {
    throw new Error('国家/地区列表数据格式异常');
  }

  return data.map((item: unknown) => parseCountry(item));
}

export function getCountryErrorMessage(error: unknown, fallback: string): string {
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
