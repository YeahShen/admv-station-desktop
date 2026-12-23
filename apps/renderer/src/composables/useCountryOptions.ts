import type { CountryVo } from '~/api/country';
import { fetchAllCountries, getCountryErrorMessage } from '~/api/country';

/**
 * 国家/地区下拉数据。
 * 同时兼容历史数据里存的旧文本：值命中 code 时，展示时也能解析成国家名称。
 */
export function useCountryOptions() {
  const countries = ref<CountryVo[]>([]);
  const countriesLoading = ref(false);
  const countriesError = ref('');

  const countryLabels = computed<Record<string, string>>(() => {
    const labels: Record<string, string> = {};
    for (const country of countries.value) {
      labels[country.id] = country.name;
      if (country.code) labels[country.code] = country.name;
    }
    return labels;
  });

  let latestRequestId = 0;

  async function loadCountries(): Promise<void> {
    const requestId = ++latestRequestId;
    countriesLoading.value = true;
    countriesError.value = '';

    try {
      const list = await fetchAllCountries();
      if (requestId !== latestRequestId) return;

      countries.value = list;
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      countriesError.value = getCountryErrorMessage(error, '国家/地区加载失败');
    } finally {
      if (requestId === latestRequestId) countriesLoading.value = false;
    }
  }

  onMounted(() => {
    void loadCountries();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    countries,
    countryLabels,
    countriesLoading,
    countriesError,
    reloadCountries: loadCountries,
  };
}
