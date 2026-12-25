import type { EpisodeListFilters } from '~/composables/useVideoEpisodeList';
import { ALL_EPISODES_SERIES_VALUE } from '~/utils/episode';

/** 分集筛选栏的草稿条件：只有点击查询后才写回列表。 */
export function useVideoEpisodeFilters(initialSeriesId = '') {
  const keyword = ref('');
  const seriesId = ref(initialSeriesId.trim() || ALL_EPISODES_SERIES_VALUE);

  function clearDraftFilters(): void {
    keyword.value = '';
    seriesId.value = ALL_EPISODES_SERIES_VALUE;
  }

  function toQuery(): EpisodeListFilters {
    return {
      keyword: keyword.value,
      seriesId: seriesId.value === ALL_EPISODES_SERIES_VALUE ? '' : seriesId.value,
    };
  }

  return {
    keyword,
    seriesId,
    clearDraftFilters,
    toQuery,
  };
}
