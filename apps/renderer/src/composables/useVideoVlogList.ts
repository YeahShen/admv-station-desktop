import type { VideoVlogVo } from '~/types/vlog';
import { fetchVideoVlogPage, getVideoVlogErrorMessage } from '~/api/video-vlog';

export type VideoVlogListStatus = 'loading' | 'ready' | 'error';

export interface VlogListFilters {
  keyword: string;
  actressId: string;
  status: string;
}

const DEFAULT_PAGE_SIZE = 10;

export function useVideoVlogList() {
  const records = ref<VideoVlogVo[]>([]);
  const status = ref<VideoVlogListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const actressId = ref('');
  const statusFilter = ref('');
  const pageNumber = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const totalRow = ref(0);
  const totalPage = ref(0);

  const hasFilter = computed(() => Boolean(keyword.value || actressId.value || statusFilter.value));

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadVlogs(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoVlogPage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(actressId.value ? { actressId: actressId.value } : {}),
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
      errorMessage.value = getVideoVlogErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadVlogs();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadVlogs();
  }

  function search(filters: VlogListFilters): void {
    keyword.value = filters.keyword.trim();
    actressId.value = filters.actressId.trim();
    statusFilter.value = filters.status.trim();
    pageNumber.value = 1;
    void loadVlogs();
  }

  function reload(): Promise<void> {
    return loadVlogs();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadVlogs();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    actressId.value = '';
    statusFilter.value = '';
    pageNumber.value = 1;
    await loadVlogs();
  }

  onMounted(() => {
    void loadVlogs();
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
