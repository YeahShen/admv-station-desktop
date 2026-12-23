import { $request } from '~/composables/useRequest';

export interface LanguageVo {
  id: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** 不分页返回全部语言，后端已按名称升序排列。 */
export async function fetchAllLanguages(): Promise<LanguageVo[]> {
  const data = await $request<unknown>('/language/getAll', { method: 'POST' });

  if (!Array.isArray(data)) {
    throw new Error('语言列表数据格式异常');
  }

  return data.map((item: unknown) => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string') {
      throw new Error('语言数据格式异常');
    }

    return { id: item.id, name: item.name };
  });
}
