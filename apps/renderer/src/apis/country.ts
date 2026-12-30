import type { Country, Language } from '~/types/entity';

const COUNTRY_RESOURCE = '/country';
const LANGUAGE_RESOURCE = '/language';

/** 不分页查询所有国家/地区；结果已按名称升序排列。 */
export function fetchAllCountries(): Promise<Country[]> {
  return $request<Country[]>(`${COUNTRY_RESOURCE}/getAll`, {
    method: 'POST',
  });
}

/** 不分页查询所有语言；结果已按名称升序排列。 */
export function fetchAllLanguages(): Promise<Language[]> {
  return $request<Language[]>(`${LANGUAGE_RESOURCE}/getAll`, {
    method: 'POST',
  });
}
