import {
  CellStyleModule,
  ClientSideRowModelApiModule,
  ClientSideRowModelModule,
  CsvExportModule,
  DateFilterModule,
  GridStateModule,
  LocaleModule,
  ModuleRegistry,
  NumberFilterModule,
  PaginationModule,
  RowSelectionModule,
  TextFilterModule,
} from 'ag-grid-community';
import {
  AdvancedFilterModule,
  AggregationModule,
  ColumnMenuModule,
  ColumnsToolPanelModule,
  ExcelExportModule,
  FiltersToolPanelModule,
  LicenseManager,
  MasterDetailModule,
  MenuModule,
  MultiFilterModule,
  PivotModule,
  RowGroupingModule,
  RowGroupingPanelModule,
  ServerSideRowModelApiModule,
  ServerSideRowModelModule,
  SetFilterModule,
  SideBarModule,
} from 'ag-grid-enterprise';

const DATA_GRID_MODULES = [
  CellStyleModule,
  ClientSideRowModelModule,
  ClientSideRowModelApiModule,
  ServerSideRowModelModule,
  ServerSideRowModelApiModule,
  PaginationModule,
  RowSelectionModule,
  GridStateModule,
  LocaleModule,
  TextFilterModule,
  NumberFilterModule,
  DateFilterModule,
  SetFilterModule,
  MultiFilterModule,
  AdvancedFilterModule,
  ColumnMenuModule,
  MenuModule,
  SideBarModule,
  ColumnsToolPanelModule,
  FiltersToolPanelModule,
  CsvExportModule,
  ExcelExportModule,
  RowGroupingModule,
  RowGroupingPanelModule,
  AggregationModule,
  PivotModule,
  MasterDetailModule,
];

let registered = false;
let appliedLicenseKey: string | undefined;

/**
 * 仅在 client plugin 中调用。模块注册不等于启用 Enterprise 功能：
 * 具体页面仍需在 columnDefs / gridOptions 中显式配置才会出现对应 UI。
 */
export function configureAgGrid(licenseKey?: string): void {
  if (!registered) {
    ModuleRegistry.registerModules(DATA_GRID_MODULES);
    registered = true;
  }

  const normalizedKey = licenseKey?.trim();
  if (normalizedKey && normalizedKey !== appliedLicenseKey) {
    LicenseManager.setLicenseKey(normalizedKey);
    appliedLicenseKey = normalizedKey;
  }
}
