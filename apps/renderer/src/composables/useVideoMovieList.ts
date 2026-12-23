import type { VideoMovieVo } from '~/types/movie';
import { fetchVideoMoviePage, getVideoMovieErrorMessage } from '~/api/video-movie';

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
  const records = ref<VideoMovieVo[]>([]);
  const status = ref<VideoMovieListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const languageId = ref('');
  const countryId = ref('');
  const mosaicTypeId = ref('');
  const publisherId = ref('');
  const statusFilter = ref('');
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
    void loadMovies();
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
