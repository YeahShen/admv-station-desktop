import type { ActressTypeVo } from '~/api/actress-type';
import { fetchActressTypePage, getActressTypeErrorMessage } from '~/api/actress-type';

export type ActressTypeListStatus = 'loading' | 'ready' | 'error';

const DEFAULT_PAGE_SIZE = 10;

export function useActressTypeList() {
  const records = ref<ActressTypeVo[]>([]);
  const status = ref<ActressTypeListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const pageNumber = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const totalRow = ref(0);
  const totalPage = ref(0);

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续搜索时只认最后一次。
  let latestRequestId = 0;

  async function loadTypes(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchActressTypePage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      status.value = 'error';
      errorMessage.value = getActressTypeErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadTypes();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadTypes();
  }

  function search(nextKeyword: string): void {
    keyword.value = nextKeyword.trim();
    pageNumber.value = 1;
    void loadTypes();
  }

  function reload(): Promise<void> {
    return loadTypes();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadTypes();
  }

  /**
   * 列表按创建时间升序，新建项落在最后一页。
   * 先清空关键词并取一次总页数，再跳到末页，避免用户创建后还要自己找。
   */
  async function showLatest(): Promise<void> {
    keyword.value = '';
    pageNumber.value = 1;
    await loadTypes();

    if (status.value === 'ready' && totalPage.value > 1) {
      pageNumber.value = totalPage.value;
      await loadTypes();
    }
  }

  onMounted(() => {
    void loadTypes();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    keyword,
    pageNumber,
    pageSize,
    totalRow,
    totalPage,
    search,
    reload,
    reloadAfterDelete,
    showLatest,
    goToPage,
    changePageSize,
  };
}
