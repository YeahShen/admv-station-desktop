import type { ColDef, LocaleText, MultiRowSelectionOptions } from 'ag-grid-community';

export const DATA_GRID_DEFAULTS = {
  mode: 'client',
  pagination: true,
  pageSize: 20,
  pageSizeOptions: [20, 50, 100],
  ariaLabel: '数据表格',
  exportFileName: 'data-grid',
  toolbar: true,
} as const;

export const DATA_GRID_DEFAULT_COL_DEF = {
  sortable: true,
  filter: true,
  resizable: true,
  minWidth: 96,
} satisfies Pick<ColDef, 'sortable' | 'filter' | 'resizable' | 'minWidth'>;

export const DATA_GRID_DEFAULT_ROW_SELECTION: MultiRowSelectionOptions = {
  mode: 'multiRow',
  checkboxes: true,
  headerCheckbox: true,
  enableClickSelection: false,
};

export const DATA_GRID_LOCALE_TEXT: LocaleText = {
  loadingOoo: '正在加载…',
  noRowsToShow: '暂无数据',
  noMatchingRows: '没有匹配的结果',
  pageSizeSelectorLabel: '每页',
  ariaPageSizeSelectorLabel: '每页条数',
  page: '第',
  of: '/',
  to: '–',
  number: '页码',
  more: '…',
  firstPage: '第一页',
  previousPage: '上一页',
  nextPage: '下一页',
  lastPage: '最后一页',
  applyFilter: '应用',
  clearFilter: '清除',
  resetFilter: '重置',
  cancelFilter: '取消',
  filterOoo: '筛选…',
  searchOoo: '搜索…',
  selectAll: '（全选）',
  blanks: '（空白）',
  equals: '等于',
  notEqual: '不等于',
  lessThan: '小于',
  greaterThan: '大于',
  inRange: '介于',
  inRangeStart: '从',
  inRangeEnd: '到',
  lessThanOrEqual: '小于等于',
  greaterThanOrEqual: '大于等于',
  contains: '包含',
  notContains: '不包含',
  startsWith: '开头是',
  endsWith: '结尾是',
  blank: '空白',
  notBlank: '非空',
  chooseColumns: '选择列',
  noMatches: '无匹配项',
  ariaFilterValue: '筛选值',
  ariaFilterFromValue: '筛选范围下限',
  ariaFilterToValue: '筛选范围上限',
  ariaFilterColumnsInput: '搜索列',
  ariaColumnSelectAll: '切换全部列显示',
  ariaSearchFilterValues: '搜索筛选值',
  ariaLabelInputClear: '清除',
};

export const DATA_GRID_CACHE_DEFAULTS = {
  maxBlocksInCache: 10,
  maxConcurrentRequests: 2,
  loadDebounceMs: 50,
  initialRowCount: 1,
} as const;
