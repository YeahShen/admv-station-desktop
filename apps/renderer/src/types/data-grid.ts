import type { ColDef, GridApi, GridOptions, IServerSideGetRowsRequest } from 'ag-grid-community';

export type DataGridMode = 'client' | 'server';

export interface GridDataRequestContext {
  signal: AbortSignal;
}

export interface GridDataResponse<TData> {
  rows: TData[];
  rowCount: number;
}

/**
 * 服务端行模型的数据源契约。请求参数直接使用 AG Grid 的 SSRM 请求模型，
 * 业务 API 适配器负责把它映射为自己的查询 DTO。
 */
export type GridDataRequest<TData> = (
  request: IServerSideGetRowsRequest,
  context: GridDataRequestContext,
) => Promise<GridDataResponse<TData>>;

export interface DataGridCacheOptions {
  blockSize?: number;
  maxBlocksInCache?: number;
  maxConcurrentRequests?: number;
  loadDebounceMs?: number;
  initialRowCount?: number;
}

type ManagedDataGridOptionKey =
  | 'columnDefs'
  | 'rowData'
  | 'rowModelType'
  | 'serverSideDatasource'
  | 'loading'
  | 'pagination'
  | 'paginationPageSize'
  | 'paginationPageSizeSelector'
  | 'paginationAutoPageSize'
  | 'getRowId'
  | 'initialState'
  | 'theme'
  | 'cacheBlockSize'
  | 'maxBlocksInCache'
  | 'maxConcurrentDatasourceRequests'
  | 'blockLoadDebounceMillis'
  | 'serverSideInitialRowCount'
  | 'onRowClicked'
  | 'onSelectionChanged'
  | 'onGridReady';

/**
 * 仅用于透传 AG Grid 的高级配置（如 sideBar、rowGroupPanelShow、masterDetail）。
 * 行模型、数据源、分页、主题、状态持久化等由 DataGrid 统一管理。
 */
export type DataGridExtraOptions<TData> = Omit<GridOptions<TData>, ManagedDataGridOptionKey>;

export interface DataGridProps<TData> {
  mode?: DataGridMode;
  columnDefs: ColDef<TData>[];
  rowData?: TData[] | null;
  request?: GridDataRequest<TData>;
  rowKey?: keyof TData;
  loading?: boolean;
  pagination?: boolean;
  pageSize?: number;
  pageSizeOptions?: number[];
  cacheOptions?: DataGridCacheOptions;
  persistenceKey?: string;
  ariaLabel?: string;
  exportFileName?: string;
  toolbar?: boolean;
  gridOptions?: DataGridExtraOptions<TData>;
}

export interface DataGridEmits<TData> {
  rowClicked: [row: TData];
  selectionChanged: [rows: TData[]];
  gridReady: [api: GridApi<TData>];
}
