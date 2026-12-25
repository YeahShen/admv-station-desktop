import type { ActressVo } from '~/api/actress';
import { fetchActressPage, getActressErrorMessage } from '~/api/actress';
import type { ManagerListCacheSnapshot } from '~/stores/managerListCache';
import { MANAGER_LIST_CACHE_KEYS, useManagerListCacheStore } from '~/stores/managerListCache';

export type ActressListStatus = 'loading' | 'ready' | 'error';

export interface ActressFilters {
  keyword: string;
  type: string;
  country: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function useActressList() {
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<ManagerListCacheSnapshot<ActressVo, ActressFilters>>(
    MANAGER_LIST_CACHE_KEYS.actress,
  );

  const records = ref<ActressVo[]>(cached ? [...cached.records] : []);
  const status = ref<ActressListStatus>(cached ? 'ready' : 'loading');
  const errorMessage = ref('');
  const keyword = ref(cached?.filters.keyword ?? '');
  const type = ref(cached?.filters.type ?? '');
  const country = ref(cached?.filters.country ?? '');
  const pageNumber = ref(cached?.pageNumber ?? 1);
  const pageSize = ref(cached?.pageSize ?? DEFAULT_PAGE_SIZE);
  const totalRow = ref(cached?.totalRow ?? 0);
  const totalPage = ref(cached?.totalPage ?? 0);

  const hasFilter = computed(() => Boolean(keyword.value || type.value || country.value));

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadActresses(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchActressPage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(type.value ? { type: type.value } : {}),
        ...(country.value ? { country: country.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
      listCache.write<ManagerListCacheSnapshot<ActressVo, ActressFilters>>(
        MANAGER_LIST_CACHE_KEYS.actress,
        {
          records: [...page.records],
          filters: {
            keyword: keyword.value,
            type: type.value,
            country: country.value,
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
      errorMessage.value = getActressErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadActresses();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadActresses();
  }

  function search(filters: ActressFilters): void {
    keyword.value = filters.keyword.trim();
    type.value = filters.type.trim();
    country.value = filters.country.trim();
    pageNumber.value = 1;
    void loadActresses();
  }

  function reload(): Promise<void> {
    return loadActresses();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadActresses();
  }

  /**
   * 新建后回到第一页并清空筛选：列表按 sort 升序，新演员的默认 sort 为 0，
   * 清掉筛选后才能保证刚建的演员出现在首屏。
   */
  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    type.value = '';
    country.value = '';
    pageNumber.value = 1;
    await loadActresses();
  }

  onMounted(() => {
    if (!cached) void loadActresses();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    keyword,
    type,
    country,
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
