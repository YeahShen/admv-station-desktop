import type { VideoTagVo } from '~/api/video-tag';
import { fetchVideoTagPage, getVideoTagErrorMessage } from '~/api/video-tag';

export type VideoTagListStatus = 'loading' | 'ready' | 'error';

const DEFAULT_PAGE_SIZE = 10;

export function useVideoTagList() {
  const records = ref<VideoTagVo[]>([]);
  const status = ref<VideoTagListStatus>('loading');
  const errorMessage = ref('');
  const keyword = ref('');
  const pageNumber = ref(1);
  const pageSize = ref(DEFAULT_PAGE_SIZE);
  const totalRow = ref(0);
  const totalPage = ref(0);

  const hasFilter = computed(() => keyword.value.length > 0);

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续搜索时只认最后一次。
  let latestRequestId = 0;

  async function loadTags(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const page = await fetchVideoTagPage({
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
      errorMessage.value = getVideoTagErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadTags();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadTags();
  }

  function search(nextKeyword: string): void {
    keyword.value = nextKeyword.trim();
    pageNumber.value = 1;
    void loadTags();
  }

  function reload(): Promise<void> {
    return loadTags();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadTags();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    pageNumber.value = 1;
    await loadTags();
  }

  onMounted(() => {
    void loadTags();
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
