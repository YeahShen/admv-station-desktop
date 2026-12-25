import type { SeriesListFilters } from '~/composables/useVideoSeriesList';
import {
  ALL_SERIES_COUNTRIES_VALUE,
  ALL_SERIES_LANGUAGES_VALUE,
  ALL_SERIES_MOSAIC_TYPES_VALUE,
  ALL_SERIES_PUBLISHERS_VALUE,
} from '~/utils/series';

/** 剧集筛选栏的草稿条件：只有点击查询后才写回列表。 */
export function useVideoSeriesFilters() {
  const keyword = ref('');
  const languageId = ref(ALL_SERIES_LANGUAGES_VALUE);
  const countryId = ref(ALL_SERIES_COUNTRIES_VALUE);
  const mosaicTypeId = ref(ALL_SERIES_MOSAIC_TYPES_VALUE);
  const publisherId = ref(ALL_SERIES_PUBLISHERS_VALUE);

  function clearDraftFilters(): void {
    keyword.value = '';
    languageId.value = ALL_SERIES_LANGUAGES_VALUE;
    countryId.value = ALL_SERIES_COUNTRIES_VALUE;
    mosaicTypeId.value = ALL_SERIES_MOSAIC_TYPES_VALUE;
    publisherId.value = ALL_SERIES_PUBLISHERS_VALUE;
  }

  function toQuery(): SeriesListFilters {
    return {
      keyword: keyword.value,
      languageId: languageId.value === ALL_SERIES_LANGUAGES_VALUE ? '' : languageId.value,
      countryId: countryId.value === ALL_SERIES_COUNTRIES_VALUE ? '' : countryId.value,
      mosaicTypeId: mosaicTypeId.value === ALL_SERIES_MOSAIC_TYPES_VALUE ? '' : mosaicTypeId.value,
      publisherId: publisherId.value === ALL_SERIES_PUBLISHERS_VALUE ? '' : publisherId.value,
    };
  }

  return {
    keyword,
    languageId,
    countryId,
    mosaicTypeId,
    publisherId,
    clearDraftFilters,
    toQuery,
  };
}
