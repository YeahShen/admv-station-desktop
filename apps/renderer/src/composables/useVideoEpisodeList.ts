import type { VideoEpisodeVo } from '~/types/episode';
import { fetchVideoEpisodePage, getVideoEpisodeErrorMessage } from '~/api/video-episode';

export type VideoEpisodeListStatus = 'loading' | 'ready' | 'error';

export interface EpisodeListFilters {
  keyword: string;
  seriesId: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function useVideoEpisodeList(initialSeriesId = '') {
  const records = ref<VideoEpisodeVo[]>([]);
  const status = ref<VideoEpisodeListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const seriesId = ref(initialSeriesId.trim());
  const pageNumber = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const totalRow = ref(0);
  const totalPage = ref(0);

  const hasFilter = computed(() => Boolean(keyword.value || seriesId.value));

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadEpisodes(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoEpisodePage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(seriesId.value ? { seriesId: seriesId.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      status.value = 'error';
      errorMessage.value = getVideoEpisodeErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadEpisodes();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadEpisodes();
  }

  function search(filters: EpisodeListFilters): void {
    keyword.value = filters.keyword.trim();
    seriesId.value = filters.seriesId.trim();
    pageNumber.value = 1;
    void loadEpisodes();
  }

  function reload(): Promise<void> {
    return loadEpisodes();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadEpisodes();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    seriesId.value = '';
    pageNumber.value = 1;
    await loadEpisodes();
  }

  onMounted(() => {
    void loadEpisodes();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    hasFilter,
    keyword,
    seriesId,
    pageNumber,
    pageSize,
    totalRow,
    totalPage,
    search,
    reload,
    reloadAfterDelete,
    resetAndReload,
    goToPage,
    changePageSize,
  };
}
