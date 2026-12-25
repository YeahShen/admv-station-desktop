export type ManagerOverviewKey =
  'movie' | 'series' | 'vlog' | 'actress' | 'actressType' | 'mosaicType' | 'publisher' | 'tag';

export interface ManagerOverviewCount {
  count: number | null;
  loading: boolean;
  failed: boolean;
}

export type ManagerOverviewCounts = Readonly<Record<ManagerOverviewKey, ManagerOverviewCount>>;

export interface ManagerOverviewEntry {
  key: ManagerOverviewKey;
  label: string;
  to: string;
  unit: string;
  icon: string;
}

export interface ManagerOverviewSection {
  key: string;
  title: string;
  entries: readonly ManagerOverviewEntry[];
}

export interface ManagerOverviewItem extends ManagerOverviewEntry, ManagerOverviewCount {
  displayCount: string;
  pending: boolean;
  srLabel: string;
}
