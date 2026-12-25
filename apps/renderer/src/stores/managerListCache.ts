export interface ManagerListCacheSnapshot<TRecord, TFilters> {
  records: TRecord[];
  filters: TFilters;
  pageNumber: number;
  pageSize: number;
  totalRow: number;
  totalPage: number;
}

export const MANAGER_LIST_CACHE_KEYS = {
  actress: 'manager:actress',
  actressType: 'manager:actress-type',
  movie: 'manager:video-movie',
  series: 'manager:video-series',
  episode: 'manager:video-episode',
  vlog: 'manager:video-vlog',
  publisher: 'manager:video-publisher',
  mosaicType: 'manager:video-mosaic-type',
  tag: 'manager:video-tag',
  photobook: 'manager:photobook',
} as const;

export type ManagerListCacheKey =
  (typeof MANAGER_LIST_CACHE_KEYS)[keyof typeof MANAGER_LIST_CACHE_KEYS];

/**
 * 管理端列表页的数据快照缓存（当前会话内有效）。
 *
 * 每个页面只保留最后一次成功加载的列表、筛选条件与分页信息；查询、翻页、
 * 增删改后的重新加载都会覆盖快照。失败请求不写入缓存，避免把错误状态当成数据恢复。
 */
export const useManagerListCacheStore = defineStore('managerListCacheStore', () => {
  // key 与快照类型的对应关系由各列表 composable 的固定 key 保证。
  const snapshots = new Map<ManagerListCacheKey, unknown>();

  function read<T>(key: ManagerListCacheKey): T | undefined {
    if (!snapshots.has(key)) return undefined;
    return snapshots.get(key) as T;
  }

  function write<T>(key: ManagerListCacheKey, snapshot: T): void {
    snapshots.set(key, snapshot);
  }

  function clear(): void {
    snapshots.clear();
  }

  return {
    read,
    write,
    clear,
  };
});
