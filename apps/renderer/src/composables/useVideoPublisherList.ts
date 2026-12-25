import type { VideoPublisherVo } from '~/api/video-publisher';
import { fetchVideoPublisherPage, getVideoPublisherErrorMessage } from '~/api/video-publisher';
import type { ManagerListCacheSnapshot } from '~/stores/managerListCache';
import { MANAGER_LIST_CACHE_KEYS, useManagerListCacheStore } from '~/stores/managerListCache';

export type VideoPublisherListStatus = 'loading' | 'ready' | 'error';

const DEFAULT_PAGE_SIZE = 10;

export function useVideoPublisherList() {
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<ManagerListCacheSnapshot<VideoPublisherVo, { keyword: string }>>(
    MANAGER_LIST_CACHE_KEYS.publisher,
  );

  const records = ref<VideoPublisherVo[]>(cached ? [...cached.records] : []);
  const status = ref<VideoPublisherListStatus>(cached ? 'ready' : 'loading');
  const errorMessage = ref('');
  const keyword = ref(cached?.filters.keyword ?? '');
  const pageNumber = ref(cached?.pageNumber ?? 1);
  const pageSize = ref(cached?.pageSize ?? DEFAULT_PAGE_SIZE);
  const totalRow = ref(cached?.totalRow ?? 0);
  const totalPage = ref(cached?.totalPage ?? 0);

  const hasFilter = computed(() => keyword.value.length > 0);

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续搜索时只认最后一次。
  let latestRequestId = 0;

  async function loadPublishers(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoPublisherPage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
      listCache.write<ManagerListCacheSnapshot<VideoPublisherVo, { keyword: string }>>(
        MANAGER_LIST_CACHE_KEYS.publisher,
        {
          records: [...page.records],
          filters: { keyword: keyword.value },
          pageNumber: pageNumber.value,
          pageSize: pageSize.value,
          totalRow: page.totalRow,
          totalPage: page.totalPage,
        },
      );
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      status.value = 'error';
      errorMessage.value = getVideoPublisherErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadPublishers();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadPublishers();
  }

  function search(nextKeyword: string): void {
    keyword.value = nextKeyword.trim();
    pageNumber.value = 1;
    void loadPublishers();
  }

  function reload(): Promise<void> {
    return loadPublishers();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadPublishers();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    pageNumber.value = 1;
    await loadPublishers();
  }

  onMounted(() => {
    if (!cached) void loadPublishers();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    keyword,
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
