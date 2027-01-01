import type {
  ColumnOrderState,
  ColumnPinningState,
  ColumnSizingState,
  ColumnVisibilityState,
  FilterState,
  GridState,
  RowGroupState,
  SortState,
} from 'ag-grid-community';

export const GRID_STATE_SCHEMA_VERSION = 1;
export const GRID_STATE_SAVE_DEBOUNCE_MS = 300;

const GRID_STATE_STORAGE_PREFIX = 'admv:data-grid:';

export type PersistedGridState = Pick<
  GridState,
  | 'columnOrder'
  | 'columnSizing'
  | 'columnVisibility'
  | 'columnPinning'
  | 'sort'
  | 'filter'
  | 'rowGroup'
>;

interface GridStateEnvelope {
  schema: number;
  state: unknown;
}

export function toGridStateStorageKey(persistenceKey: string): string {
  return `${GRID_STATE_STORAGE_PREFIX}${persistenceKey}`;
}

export function selectPersistedGridState(state: GridState): PersistedGridState {
  const selected: PersistedGridState = {};

  if (state.columnOrder !== undefined) selected.columnOrder = state.columnOrder;
  if (state.columnSizing !== undefined) selected.columnSizing = state.columnSizing;
  if (state.columnVisibility !== undefined) selected.columnVisibility = state.columnVisibility;
  if (state.columnPinning !== undefined) selected.columnPinning = state.columnPinning;
  if (state.sort !== undefined) selected.sort = state.sort;
  if (state.filter !== undefined) selected.filter = state.filter;
  if (state.rowGroup !== undefined) selected.rowGroup = state.rowGroup;

  return selected;
}

export function serializeGridState(state: GridState): string {
  const envelope: GridStateEnvelope = {
    schema: GRID_STATE_SCHEMA_VERSION,
    state: selectPersistedGridState(state),
  };

  return JSON.stringify(envelope);
}

export function parsePersistedGridState(raw: string | null): PersistedGridState | undefined {
  if (!raw) return undefined;

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }

  if (!isRecord(parsed) || parsed.schema !== GRID_STATE_SCHEMA_VERSION || !isRecord(parsed.state)) {
    return undefined;
  }

  return readPersistedSections(parsed.state);
}

function readPersistedSections(value: Record<string, unknown>): PersistedGridState | undefined {
  const state: PersistedGridState = {};
  let recognizedSections = 0;

  if (value.columnOrder !== undefined) {
    if (!isColumnOrderState(value.columnOrder)) return undefined;
    state.columnOrder = value.columnOrder;
    recognizedSections += 1;
  }

  if (value.columnSizing !== undefined) {
    if (!isColumnSizingState(value.columnSizing)) return undefined;
    state.columnSizing = value.columnSizing;
    recognizedSections += 1;
  }

  if (value.columnVisibility !== undefined) {
    if (!isColumnVisibilityState(value.columnVisibility)) return undefined;
    state.columnVisibility = value.columnVisibility;
    recognizedSections += 1;
  }

  if (value.columnPinning !== undefined) {
    if (!isColumnPinningState(value.columnPinning)) return undefined;
    state.columnPinning = value.columnPinning;
    recognizedSections += 1;
  }

  if (value.sort !== undefined) {
    if (!isSortState(value.sort)) return undefined;
    state.sort = value.sort;
    recognizedSections += 1;
  }

  if (value.filter !== undefined) {
    if (!isFilterState(value.filter)) return undefined;
    state.filter = value.filter;
    recognizedSections += 1;
  }

  if (value.rowGroup !== undefined) {
    if (!isRowGroupState(value.rowGroup)) return undefined;
    state.rowGroup = value.rowGroup;
    recognizedSections += 1;
  }

  return recognizedSections > 0 ? state : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isColumnOrderState(value: unknown): value is ColumnOrderState {
  return isRecord(value) && isStringArray(value.orderedColIds);
}

function isColumnSizingState(value: unknown): value is ColumnSizingState {
  if (!isRecord(value) || !Array.isArray(value.columnSizingModel)) return false;

  return value.columnSizingModel.every(
    (item) =>
      isRecord(item) &&
      typeof item.colId === 'string' &&
      (item.width === undefined || typeof item.width === 'number') &&
      (item.flex === undefined || typeof item.flex === 'number'),
  );
}

function isColumnVisibilityState(value: unknown): value is ColumnVisibilityState {
  return isRecord(value) && isStringArray(value.hiddenColIds);
}

function isColumnPinningState(value: unknown): value is ColumnPinningState {
  return isRecord(value) && isStringArray(value.leftColIds) && isStringArray(value.rightColIds);
}

function isSortState(value: unknown): value is SortState {
  if (!isRecord(value) || !Array.isArray(value.sortModel)) return false;

  return value.sortModel.every(
    (item) =>
      isRecord(item) &&
      typeof item.colId === 'string' &&
      (item.sort === 'asc' || item.sort === 'desc'),
  );
}

function isFilterState(value: unknown): value is FilterState {
  if (!isRecord(value)) return false;

  for (const key of ['filterModel', 'advancedFilterModel', 'columnFilterState']) {
    const section = value[key];
    if (section !== undefined && section !== null && !isRecord(section)) return false;
  }

  return true;
}

function isRowGroupState(value: unknown): value is RowGroupState {
  return isRecord(value) && isStringArray(value.groupColIds);
}
