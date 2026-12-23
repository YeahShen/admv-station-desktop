import type { MovieListFilters } from '~/composables/useVideoMovieList';
import {
  ALL_MOVIE_COUNTRIES_VALUE,
  ALL_MOVIE_LANGUAGES_VALUE,
  ALL_MOVIE_MOSAIC_TYPES_VALUE,
  ALL_MOVIE_PUBLISHERS_VALUE,
  ALL_MOVIE_STATUSES_VALUE,
} from '~/utils/movie';

/** 电影筛选栏的草稿条件：只有点击查询后才写回列表。 */
export function useVideoMovieFilters() {
  const keyword = ref('');
  const languageId = ref(ALL_MOVIE_LANGUAGES_VALUE);
  const countryId = ref(ALL_MOVIE_COUNTRIES_VALUE);
  const mosaicTypeId = ref(ALL_MOVIE_MOSAIC_TYPES_VALUE);
  const publisherId = ref(ALL_MOVIE_PUBLISHERS_VALUE);
  const status = ref(ALL_MOVIE_STATUSES_VALUE);

  function clearDraftFilters(): void {
    keyword.value = '';
    languageId.value = ALL_MOVIE_LANGUAGES_VALUE;
    countryId.value = ALL_MOVIE_COUNTRIES_VALUE;
    mosaicTypeId.value = ALL_MOVIE_MOSAIC_TYPES_VALUE;
    publisherId.value = ALL_MOVIE_PUBLISHERS_VALUE;
    status.value = ALL_MOVIE_STATUSES_VALUE;
  }

  function toQuery(): MovieListFilters {
    return {
      keyword: keyword.value,
      languageId: languageId.value === ALL_MOVIE_LANGUAGES_VALUE ? '' : languageId.value,
      countryId: countryId.value === ALL_MOVIE_COUNTRIES_VALUE ? '' : countryId.value,
      mosaicTypeId: mosaicTypeId.value === ALL_MOVIE_MOSAIC_TYPES_VALUE ? '' : mosaicTypeId.value,
      publisherId: publisherId.value === ALL_MOVIE_PUBLISHERS_VALUE ? '' : publisherId.value,
      status: status.value === ALL_MOVIE_STATUSES_VALUE ? '' : status.value,
    };
  }

  return {
    keyword,
    languageId,
    countryId,
    mosaicTypeId,
    publisherId,
    status,
    clearDraftFilters,
    toQuery,
  };
}
