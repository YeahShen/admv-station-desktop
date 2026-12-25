import type {
  ManagerOverviewCount,
  ManagerOverviewEntry,
  ManagerOverviewItem,
  ManagerOverviewKey,
} from '~/types/managerOverview';

export const MANAGER_OVERVIEW_KEYS: readonly ManagerOverviewKey[] = [
  'movie',
  'series',
  'vlog',
  'actress',
  'actressType',
  'mosaicType',
  'publisher',
  'tag',
];

export function formatManagerOverviewCount(count: number): string {
  return count.toLocaleString('zh-CN');
}

/** 把接口状态整理成可直接渲染的一行；屏幕阅读器拿到的名称包含数量和单位。 */
export function toManagerOverviewItem(
  entry: ManagerOverviewEntry,
  state: ManagerOverviewCount,
): ManagerOverviewItem {
  const pending = state.loading && state.count === null;
  const displayCount = state.count === null ? '—' : formatManagerOverviewCount(state.count);

  let srLabel = `${entry.label}，数量暂不可用`;
  if (state.count !== null) srLabel = `${entry.label}，共 ${state.count} ${entry.unit}`;
  else if (pending) srLabel = `${entry.label}，数量统计中`;

  return { ...entry, ...state, displayCount, pending, srLabel };
}
