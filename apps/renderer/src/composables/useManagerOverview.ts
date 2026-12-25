import type { ComputedRef } from 'vue';
import { fetchActressPage } from '~/api/actress';
import { fetchActressTypePage } from '~/api/actress-type';
import { fetchVideoMosaicTypePage } from '~/api/video-mosaic-type';
import { fetchVideoMoviePage } from '~/api/video-movie';
import { fetchVideoPublisherPage } from '~/api/video-publisher';
import { fetchVideoSeriesPage } from '~/api/video-series';
import { fetchVideoTagPage } from '~/api/video-tag';
import { fetchVideoVlogPage } from '~/api/video-vlog';
import type {
  ManagerOverviewCount,
  ManagerOverviewCounts,
  ManagerOverviewKey,
} from '~/types/managerOverview';
import { MANAGER_OVERVIEW_KEYS } from '~/utils/managerOverview';

export interface ManagerOverviewState {
  overview: ManagerOverviewCounts;
  hasError: ComputedRef<boolean>;
  isRefreshing: ComputedRef<boolean>;
  refresh: () => Promise<void>;
}

/** 只取 totalRow：列表接口的 pageSize 为 1 时返回的记录没有展示价值。 */
const OVERVIEW_LOADERS: Record<ManagerOverviewKey, () => Promise<number>> = {
  movie: async () => (await fetchVideoMoviePage({ pageNumber: 1, pageSize: 1 })).totalRow,
  series: async () => (await fetchVideoSeriesPage({ pageNumber: 1, pageSize: 1 })).totalRow,
  vlog: async () => (await fetchVideoVlogPage({ pageNumber: 1, pageSize: 1 })).totalRow,
  actress: async () => (await fetchActressPage({ pageNumber: 1, pageSize: 1 })).totalRow,
  actressType: async () => (await fetchActressTypePage({ pageNumber: 1, pageSize: 1 })).totalRow,
  mosaicType: async () => (await fetchVideoMosaicTypePage({ pageNumber: 1, pageSize: 1 })).totalRow,
  publisher: async () => (await fetchVideoPublisherPage({ pageNumber: 1, pageSize: 1 })).totalRow,
  tag: async () => (await fetchVideoTagPage({ pageNumber: 1, pageSize: 1 })).totalRow,
};

function createInitialCounts(): Record<ManagerOverviewKey, ManagerOverviewCount> {
  return {
    movie: { count: null, loading: false, failed: false },
    series: { count: null, loading: false, failed: false },
    vlog: { count: null, loading: false, failed: false },
    actress: { count: null, loading: false, failed: false },
    actressType: { count: null, loading: false, failed: false },
    mosaicType: { count: null, loading: false, failed: false },
    publisher: { count: null, loading: false, failed: false },
    tag: { count: null, loading: false, failed: false },
  };
}

export function useManagerOverview(): ManagerOverviewState {
  const overview = reactive(createInitialCounts());

  // 统计互不依赖：单个分类失败不能拖垮其余入口，手动刷新时也丢弃过期响应。
  let latestRequestId = 0;

  async function refresh(): Promise<void> {
    const requestId = ++latestRequestId;

    for (const key of MANAGER_OVERVIEW_KEYS) {
      overview[key].loading = true;
      overview[key].failed = false;
    }

    await Promise.allSettled(
      MANAGER_OVERVIEW_KEYS.map(async (key) => {
        try {
          const totalRow = await OVERVIEW_LOADERS[key]();
          if (requestId !== latestRequestId) return;

          overview[key].count = totalRow;
          overview[key].loading = false;
        } catch {
          if (requestId !== latestRequestId) return;

          // 后台刷新失败时保留上次成功的数量，只标记失败，避免数字闪成空值。
          overview[key].loading = false;
          overview[key].failed = true;
        }
      }),
    );
  }

  onMounted(() => {
    void refresh();
  });

  onScopeDispose(() => {
    latestRequestId += 1;
  });

  return {
    overview: readonly(overview),
    hasError: computed(() => MANAGER_OVERVIEW_KEYS.some((key) => overview[key].failed)),
    isRefreshing: computed(() => MANAGER_OVERVIEW_KEYS.some((key) => overview[key].loading)),
    refresh,
  };
}
