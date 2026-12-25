import type { PhotobookFeatured, PhotobookVo } from '~/types/photobook';
import { fetchPhotobookPage, getPhotobookErrorMessage } from '~/api/photobook';
import type { ManagerListCacheSnapshot } from '~/stores/managerListCache';
import { MANAGER_LIST_CACHE_KEYS, useManagerListCacheStore } from '~/stores/managerListCache';

export type PhotobookListStatus = 'loading' | 'ready' | 'error';

export interface PhotobookListFilters {
  keyword: string;
  actressId: string;
  isFeatured: string;
}

const DEFAULT_PAGE_SIZE = 10;
const CACHE_KEY = MANAGER_LIST_CACHE_KEYS.photobook;
type PhotobookListSnapshot = ManagerListCacheSnapshot<PhotobookVo, PhotobookListFilters>;

function toFeaturedFilter(value: string): PhotobookFeatured | undefined {
  if (value === '1') return 1;
  if (value === '0') return 0;
  return undefined;
}

/** 图片上传页更新数量后同步列表快照，避免返回列表时仍显示旧值。 */
export function patchCachedPhotobookImageCount(photobookId: string, imageCount: number): void {
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<PhotobookListSnapshot>(CACHE_KEY);
  if (!cached) return;

  let changed = false;
  const records = cached.records.map((record) => {
    if (record.id !== photobookId) return record;
    changed = true;
    return { ...record, imageCount };
  });
  if (changed) listCache.write<PhotobookListSnapshot>(CACHE_KEY, { ...cached, records });
}

export function usePhotobookList() {
  const listCache = useManagerListCacheStore();
  const cached = listCache.read<PhotobookListSnapshot>(CACHE_KEY);

  const records = ref<PhotobookVo[]>(cached ? [...cached.records] : []);
  const status = ref<PhotobookListStatus>(cached ? 'ready' : 'loading');
  const errorMessage = ref('');
  const keyword = ref(cached?.filters.keyword ?? '');
  const actressId = ref(cached?.filters.actressId ?? '');
  const isFeatured = ref(cached?.filters.isFeatured ?? '');
  const pageNumber = ref(cached?.pageNumber ?? 1);
  const pageSize = ref(cached?.pageSize ?? DEFAULT_PAGE_SIZE);
  const totalRow = ref(cached?.totalRow ?? 0);
  const totalPage = ref(cached?.totalPage ?? 0);

  const hasFilter = computed(() => Boolean(keyword.value || actressId.value || isFeatured.value));

  // 请求没有取消，改用递增序号丢弃过期响应：快速翻页或连续筛选时只认最后一次。
  let latestRequestId = 0;

  async function loadPhotobooks(): Promise<void> {
    const requestId = ++latestRequestId;
    status.value = 'loading';
    errorMessage.value = '';

    try {
      const featured = toFeaturedFilter(isFeatured.value);
      const page = await fetchPhotobookPage({
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        ...(keyword.value ? { keyword: keyword.value } : {}),
        ...(actressId.value ? { actressId: actressId.value } : {}),
        ...(featured !== undefined ? { isFeatured: featured } : {}),
      });

      if (requestId !== latestRequestId) return;

      records.value = page.records;
      totalRow.value = page.totalRow;
      totalPage.value = page.totalPage;
      status.value = 'ready';
      listCache.write<PhotobookListSnapshot>(CACHE_KEY, {
        records: [...page.records],
        filters: {
          keyword: keyword.value,
          actressId: actressId.value,
          isFeatured: isFeatured.value,
        },
        pageNumber: pageNumber.value,
        pageSize: pageSize.value,
        totalRow: page.totalRow,
        totalPage: page.totalPage,
      });
    } catch (error: unknown) {
      if (requestId !== latestRequestId) return;

      status.value = 'error';
      errorMessage.value = getPhotobookErrorMessage(error, '列表加载失败，请稍后重试');
    }
  }

  function goToPage(nextPage: number): void {
    const target = Math.min(Math.max(1, Math.floor(nextPage)), Math.max(1, totalPage.value));

    if (target === pageNumber.value) return;

    pageNumber.value = target;
    void loadPhotobooks();
  }

  function changePageSize(nextSize: number): void {
    if (!Number.isFinite(nextSize) || nextSize < 1 || nextSize === pageSize.value) return;

    pageSize.value = nextSize;
    pageNumber.value = 1;
    void loadPhotobooks();
  }

  function search(filters: PhotobookListFilters): void {
    keyword.value = filters.keyword.trim();
    actressId.value = filters.actressId.trim();
    isFeatured.value = filters.isFeatured.trim();
    pageNumber.value = 1;
    void loadPhotobooks();
  }

  function reload(): Promise<void> {
    return loadPhotobooks();
  }

  async function reloadAfterDelete(): Promise<void> {
    if (records.value.length === 1 && pageNumber.value > 1) {
      pageNumber.value -= 1;
    }

    await loadPhotobooks();
  }

  async function resetAndReload(): Promise<void> {
    keyword.value = '';
    actressId.value = '';
    isFeatured.value = '';
    pageNumber.value = 1;
    await loadPhotobooks();
  }

  /** 子页面（图片上传）更新缓存后，用快照同步当前仍被 KeepAlive 保留的列表。 */
  function syncFromCache(): void {
    const snapshot = listCache.read<PhotobookListSnapshot>(CACHE_KEY);
    if (!snapshot) return;

    records.value = [...snapshot.records];
    totalRow.value = snapshot.totalRow;
    totalPage.value = snapshot.totalPage;
  }

  onMounted(() => {
    if (!cached) void loadPhotobooks();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    records,
    status,
    errorMessage,
    keyword,
    actressId,
    isFeatured,
    hasFilter,
    pageNumber,
    pageSize,
    totalRow,
    totalPage,
    search,
    reload,
    reloadAfterDelete,
    resetAndReload,
    syncFromCache,
    goToPage,
    changePageSize,
  };
}
