import type { VideoSeriesVo } from '~/types/series';
import { fetchVideoSeriesPage, getVideoSeriesErrorMessage } from '~/api/video-series';
import type { ManagerListCacheSnapshot } from '~/stores/managerListCache';
import { MANAGER_LIST_CACHE_KEYS, useManagerListCacheStore } from '~/stores/managerListCache';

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
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<ManagerListCacheSnapshot<VideoSeriesVo, SeriesListFilters>>(
    MANAGER_LIST_CACHE_KEYS.series,
  );

  const records = ref<VideoSeriesVo[]>(cached ? [...cached.records] : []);
  const status = ref<VideoSeriesListStatus>(cached ? 'ready' : 'loading');
  const errorMessage = ref('');
  const keyword = ref(cached?.filters.keyword ?? '');
  const languageId = ref(cached?.filters.languageId ?? '');
  const countryId = ref(cached?.filters.countryId ?? '');
  const mosaicTypeId = ref(cached?.filters.mosaicTypeId ?? '');
  const publisherId = ref(cached?.filters.publisherId ?? '');
  const pageNumber = ref(cached?.pageNumber ?? 1);
  const pageSize = ref(cached?.pageSize ?? DEFAULT_PAGE_SIZE);
  const totalRow = ref(cached?.totalRow ?? 0);
  const totalPage = ref(cached?.totalPage ?? 0);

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
      listCache.write<ManagerListCacheSnapshot<VideoSeriesVo, SeriesListFilters>>(
        MANAGER_LIST_CACHE_KEYS.series,
        {
          records: [...page.records],
          filters: {
            keyword: keyword.value,
            languageId: languageId.value,
            countryId: countryId.value,
            mosaicTypeId: mosaicTypeId.value,
            publisherId: publisherId.value,
          },
          pageNumber: pageNumber.value,
          pageSize: pageSize.value,
          totalRow: page.totalRow,
          totalPage: page.totalPage,
        },
      );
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
    if (!cached) void loadSeries();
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
