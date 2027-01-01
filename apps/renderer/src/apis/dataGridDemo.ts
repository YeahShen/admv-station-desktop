import type { IServerSideGetRowsRequest, SortModelItem } from 'ag-grid-community';
import type { GridDataRequest, GridDataRequestContext, GridDataResponse } from '~/types/data-grid';

const DEMO_MEDIA_TYPES = ['电影', '剧集', '写真', 'Vlog'] as const;
const DEMO_MEDIA_REGIONS = ['中国大陆', '日本', '韩国', '欧美'] as const;
const DEMO_MEDIA_STATUSES = ['已发布', '待发布', '草稿'] as const;
const DEMO_MEDIA_OWNERS = ['林澈', '周予安', '沈望', '许知遥'] as const;
const DEMO_MEDIA_TITLES = [
  '夜航',
  '雾港',
  '回声',
  '长夏',
  '白昼',
  '潮汐',
  '远山',
  '光年',
  '折返',
  '晴空',
  '深处',
  '游离',
] as const;

export type DemoMediaType = (typeof DEMO_MEDIA_TYPES)[number];
export type DemoMediaStatus = (typeof DEMO_MEDIA_STATUSES)[number];

export type DemoMediaRow = {
  id: string;
  title: string;
  type: DemoMediaType;
  region: string;
  status: DemoMediaStatus;
  rating: number;
  episodes: number;
  owner: string;
  releasedAt: string;
};

type DemoMediaField = keyof DemoMediaRow;

const DEMO_MEDIA_FIELDS = new Set<string>([
  'id',
  'title',
  'type',
  'region',
  'status',
  'rating',
  'episodes',
  'owner',
  'releasedAt',
]);

const DEMO_REQUEST_LATENCY_MS = 280;
const DEMO_SERVER_BLOCK_SIZE = 15;

function cycle<T>(values: readonly [T, ...T[]], index: number): T {
  return values[index % values.length] ?? values[0];
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function buildDemoMediaRows(count: number): DemoMediaRow[] {
  return Array.from({ length: count }, (_, index) => {
    const type = cycle(DEMO_MEDIA_TYPES, index);
    const year = 2024 + (index % 3);
    const month = ((index * 5) % 12) + 1;
    const day = ((index * 11) % 28) + 1;
    const rating = Number((1.5 + ((index * 17) % 81) / 10).toFixed(1));

    return {
      id: `media-${String(index + 1).padStart(4, '0')}`,
      title: `${cycle(DEMO_MEDIA_TITLES, index)} · ${String(index + 1).padStart(3, '0')}`,
      type,
      region: cycle(DEMO_MEDIA_REGIONS, index),
      status: cycle(DEMO_MEDIA_STATUSES, index),
      rating,
      episodes: type === '电影' ? 1 : ((index * 7) % 24) + 1,
      owner: cycle(DEMO_MEDIA_OWNERS, index),
      releasedAt: `${year}-${pad2(month)}-${pad2(day)}`,
    };
  });
}

export const CLIENT_DEMO_MEDIA_ROWS = buildDemoMediaRows(42);
const SERVER_DEMO_MEDIA_ROWS = buildDemoMediaRows(240);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isDemoMediaField(value: string): value is DemoMediaField {
  return DEMO_MEDIA_FIELDS.has(value);
}

function waitForDemoServer(signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('请求已取消', 'AbortError'));
      return;
    }

    const handleAbort = (): void => {
      clearTimeout(timer);
      reject(new DOMException('请求已取消', 'AbortError'));
    };

    const timer = setTimeout(() => {
      signal.removeEventListener('abort', handleAbort);
      resolve();
    }, DEMO_REQUEST_LATENCY_MS);

    signal.addEventListener('abort', handleAbort, { once: true });
  });
}

function matchesSetFilter(value: string | number, model: Record<string, unknown>): boolean {
  if (!Array.isArray(model.values)) throw new Error('无效的集合筛选条件');

  const textValue = String(value);
  return model.values.some((item) => item !== null && String(item) === textValue);
}

function matchesTextFilter(rawValue: string, model: Record<string, unknown>): boolean {
  const type = model.type;
  const filterValue = typeof model.filter === 'string' ? model.filter.toLowerCase() : '';
  const candidate = rawValue.toLowerCase();

  switch (type) {
    case 'contains':
      return candidate.includes(filterValue);
    case 'notContains':
      return !candidate.includes(filterValue);
    case 'equals':
      return candidate === filterValue;
    case 'notEqual':
      return candidate !== filterValue;
    case 'startsWith':
      return candidate.startsWith(filterValue);
    case 'endsWith':
      return candidate.endsWith(filterValue);
    case 'blank':
      return candidate.length === 0;
    case 'notBlank':
      return candidate.length > 0;
    default:
      throw new Error(`示例数据源暂不支持该文本筛选方式：${String(type)}`);
  }
}

function matchesNumberFilter(rawValue: string | number, model: Record<string, unknown>): boolean {
  const type = model.type;
  if (type === 'blank') return false;
  if (type === 'notBlank') return true;

  const value = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  const filterValue = typeof model.filter === 'number' ? model.filter : Number(model.filter);
  if (!Number.isFinite(value) || !Number.isFinite(filterValue)) {
    throw new Error('无效的数字筛选值');
  }

  switch (type) {
    case 'equals':
      return value === filterValue;
    case 'notEqual':
      return value !== filterValue;
    case 'greaterThan':
      return value > filterValue;
    case 'greaterThanOrEqual':
      return value >= filterValue;
    case 'lessThan':
      return value < filterValue;
    case 'lessThanOrEqual':
      return value <= filterValue;
    case 'inRange': {
      const filterTo = typeof model.filterTo === 'number' ? model.filterTo : Number(model.filterTo);
      if (!Number.isFinite(filterTo)) throw new Error('无效的数字筛选范围');
      return value >= filterValue && value <= filterTo;
    }
    default:
      throw new Error(`示例数据源暂不支持该数字筛选方式：${String(type)}`);
  }
}

function matchesFilter(rawValue: string | number, model: unknown): boolean {
  if (!isRecord(model)) throw new Error('无效的筛选条件');

  if ('conditions' in model && Array.isArray(model.conditions)) {
    const conditions = model.conditions;
    if (model.operator === 'AND') {
      return conditions.every((condition) => matchesFilter(rawValue, condition));
    }
    if (model.operator === 'OR') {
      return conditions.some((condition) => matchesFilter(rawValue, condition));
    }
    throw new Error('无效的筛选组合');
  }

  if (model.filterType === 'set') return matchesSetFilter(rawValue, model);
  if (model.filterType === 'number') return matchesNumberFilter(rawValue, model);
  if (model.filterType === 'text' || model.filterType === undefined) {
    return matchesTextFilter(String(rawValue), model);
  }

  throw new Error(`示例数据源暂不支持该筛选类型：${String(model.filterType)}`);
}

function filterDemoMediaRows(
  rows: DemoMediaRow[],
  filterModel: IServerSideGetRowsRequest['filterModel'],
): DemoMediaRow[] {
  if (filterModel === null) return rows;
  if (!isRecord(filterModel)) throw new Error('无效的筛选条件');
  if ('filterType' in filterModel) throw new Error('示例数据源暂不支持高级筛选');

  const conditions = Object.entries(filterModel).map(([field, model]) => {
    if (!isDemoMediaField(field)) throw new Error(`未知筛选列：${field}`);
    return { field, model };
  });

  return rows.filter((row) =>
    conditions.every(({ field, model }) => matchesFilter(row[field], model)),
  );
}

function compareDemoValues(left: string | number, right: string | number): number {
  if (typeof left === 'number' && typeof right === 'number') return left - right;
  return String(left).localeCompare(String(right), 'zh-CN');
}

function sortDemoMediaRows(rows: DemoMediaRow[], sortModel: SortModelItem[]): DemoMediaRow[] {
  if (sortModel.length === 0) return rows;

  const sortFields: { sort: SortModelItem; field: DemoMediaField }[] = [];
  for (const sort of sortModel) {
    if (!isDemoMediaField(sort.colId)) throw new Error(`未知排序列：${sort.colId}`);
    sortFields.push({ sort, field: sort.colId });
  }

  return [...rows].sort((left, right) => {
    for (const { sort, field } of sortFields) {
      const result = compareDemoValues(left[field], right[field]);
      if (result !== 0) return sort.sort === 'desc' ? -result : result;
    }
    return 0;
  });
}

function assertSupportedServerRequest(request: IServerSideGetRowsRequest): void {
  const usesGrouping =
    request.rowGroupCols.length > 0 ||
    request.valueCols.length > 0 ||
    request.pivotCols.length > 0 ||
    request.pivotMode ||
    request.groupKeys.length > 0;

  if (usesGrouping) {
    throw new Error('示例数据源暂不支持分组、透视与聚合');
  }
}

/**
 * 仅用于示例页的内存版服务端适配器，模拟网络延迟，并真实执行分页、排序与筛选。
 * 生产接入时替换为对应的 API 模块，保持相同的 GridDataRequest 契约即可。
 */
export const fetchDemoMediaGridPage: GridDataRequest<DemoMediaRow> = async (
  request: IServerSideGetRowsRequest,
  context: GridDataRequestContext,
): Promise<GridDataResponse<DemoMediaRow>> => {
  assertSupportedServerRequest(request);
  await waitForDemoServer(context.signal);

  const filteredRows = filterDemoMediaRows(SERVER_DEMO_MEDIA_ROWS, request.filterModel);
  const sortedRows = sortDemoMediaRows(filteredRows, request.sortModel);
  const startRow = request.startRow ?? 0;
  const endRow = request.endRow ?? startRow + DEMO_SERVER_BLOCK_SIZE;

  return {
    rows: sortedRows.slice(startRow, endRow),
    rowCount: sortedRows.length,
  };
};
