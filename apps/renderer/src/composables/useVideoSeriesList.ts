import type { VideoSeriesVo } from '~/types/series';
import { fetchVideoSeriesPage, getVideoSeriesErrorMessage } from '~/api/video-series';

export type VideoSeriesListStatus = 'loading' | 'ready' | 'error';

export interface SeriesListFilters {
  keyword: string;
  languageId: string;
  countryId: string;
  mosaicTypeId: string;
  publisherId: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function useVideoSeriesList() {
  const records = ref<VideoSeriesVo[]>([]);
  const status = ref<VideoSeriesListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const languageId = ref('');
  const countryId = ref('');
  const mosaicTypeId = ref('');
  const publisherId = ref('');
  const pageNumber = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const totalRow = ref(0);
  const totalPage = ref(0);

  const hasFilter = computed(() =>
    Boolean(
      keyword.value ||
      languageId.value ||
      countryId.value ||
      mosaicTypeId.value ||
      publisherId.value,
    ),
  );

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadSeries(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoSeriesPage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(languageId.value ? { languageId: languageId.value } : {}),
        ...(countryId.value ? { countryId: countryId.value } : {}),
        ...(mosaicTypeId.value ? { mosaicTypeId: mosaicTypeId.value } : {}),
        ...(publisherId.value ? { publisherId: publisherId.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      status.value = 'error';
      errorMessage.value = getVideoSeriesErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadSeries();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadSeries();
  }

  function search(filters: SeriesListFilters): void {
    keyword.value = filters.keyword.trim();
    languageId.value = filters.languageId.trim();
    countryId.value = filters.countryId.trim();
    mosaicTypeId.value = filters.mosaicTypeId.trim();
    publisherId.value = filters.publisherId.trim();
    pageNumber.value = 1;
    void loadSeries();
  }

  function reload(): Promise<void> {
    return loadSeries();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadSeries();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    languageId.value = '';
    countryId.value = '';
    mosaicTypeId.value = '';
    publisherId.value = '';
    pageNumber.value = 1;
    await loadSeries();
  }

  onMounted(() => {
    void loadSeries();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    hasFilter,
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
