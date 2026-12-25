import type { VideoSeriesVo } from '~/types/series';
import { fetchVideoSeriesPage, getVideoSeriesErrorMessage } from '~/api/video-series';

const PAGE_SIZE = 100;
// 剧集通常远少于这个上限；限制翻页次数，避免异常 totalPage 让请求停不下来。
const MAX_PAGES = 20;

/** 分集筛选与表单用的全量剧集目录，不携带封面的展示字段。 */
export function useVideoSeriesCatalog() {
  const series = ref<VideoSeriesVo[]>([]);
  const seriesLoading = ref(false);
  const seriesError = ref('');

  let latestRequestId = 0;

  async function loadSeries(): Promise<void> {
    const requestId = ++latestRequestId;
    seriesLoading.value = true;
    seriesError.value = '';

    try {
      const collected: VideoSeriesVo[] = [];
      let pageNumber = 1;
      let totalPage = 0;

      do {
        const page = await fetchVideoSeriesPage({ pageNumber, pageSize: PAGE_SIZE });
        if (requestId !== latestRequestId) return;

        collected.push(...page.records);
        totalPage = Math.min(page.totalPage, MAX_PAGES);
        pageNumber += 1;
      } while (pageNumber <= totalPage);

      series.value = collected;
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      seriesError.value = getVideoSeriesErrorMessage(error, '剧集列表加载失败，请稍后重试');
    } finally {
      if (requestId === latestRequestId) seriesLoading.value = false;
    }
  }

  onMounted(() => {
    void loadSeries();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    series,
    seriesLoading,
    seriesError,
    reloadSeries: loadSeries,
  };
}
