import type { VideoMovieVo } from '~/types/movie';
import { fetchVideoMoviePage, getVideoMovieErrorMessage } from '~/api/video-movie';
import type { ManagerListCacheSnapshot } from '~/stores/managerListCache';
import { MANAGER_LIST_CACHE_KEYS, useManagerListCacheStore } from '~/stores/managerListCache';

export type VideoMovieListStatus = 'loading' | 'ready' | 'error';

export interface MovieListFilters {
  keyword: string;
  languageId: string;
  countryId: string;
  mosaicTypeId: string;
  publisherId: string;
  status: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function useVideoMovieList() {
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<ManagerListCacheSnapshot<VideoMovieVo, MovieListFilters>>(
    MANAGER_LIST_CACHE_KEYS.movie,
  );

  const records = ref<VideoMovieVo[]>(cached ? [...cached.records] : []);
  const status = ref<VideoMovieListStatus>(cached ? 'ready' : 'loading');
  const errorMessage = ref('');
  const keyword = ref(cached?.filters.keyword ?? '');
  const languageId = ref(cached?.filters.languageId ?? '');
  const countryId = ref(cached?.filters.countryId ?? '');
  const mosaicTypeId = ref(cached?.filters.mosaicTypeId ?? '');
  const publisherId = ref(cached?.filters.publisherId ?? '');
  const statusFilter = ref(cached?.filters.status ?? '');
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
      publisherId.value ||
      statusFilter.value,
    ),
  );

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadMovies(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoMoviePage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(languageId.value ? { languageId: languageId.value } : {}),
        ...(countryId.value ? { countryId: countryId.value } : {}),
        ...(mosaicTypeId.value ? { mosaicTypeId: mosaicTypeId.value } : {}),
        ...(publisherId.value ? { publisherId: publisherId.value } : {}),
        ...(statusFilter.value ? { status: statusFilter.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
      listCache.write<ManagerListCacheSnapshot<VideoMovieVo, MovieListFilters>>(
        MANAGER_LIST_CACHE_KEYS.movie,
        {
          records: [...page.records],
          filters: {
            keyword: keyword.value,
            languageId: languageId.value,
            countryId: countryId.value,
            mosaicTypeId: mosaicTypeId.value,
            publisherId: publisherId.value,
            status: statusFilter.value,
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
      errorMessage.value = getVideoMovieErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadMovies();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadMovies();
  }

  function search(filters: MovieListFilters): void {
    keyword.value = filters.keyword.trim();
    languageId.value = filters.languageId.trim();
    countryId.value = filters.countryId.trim();
    mosaicTypeId.value = filters.mosaicTypeId.trim();
    publisherId.value = filters.publisherId.trim();
    statusFilter.value = filters.status.trim();
    pageNumber.value = 1;
    void loadMovies();
  }

  function reload(): Promise<void> {
    return loadMovies();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadMovies();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    languageId.value = '';
    countryId.value = '';
    mosaicTypeId.value = '';
    publisherId.value = '';
    statusFilter.value = '';
    pageNumber.value = 1;
    await loadMovies();
  }

  onMounted(() => {
    if (!cached) void loadMovies();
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
