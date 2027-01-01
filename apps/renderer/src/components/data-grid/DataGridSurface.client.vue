<script setup lang="ts" generic="TData">
import { AgGridVue } from 'ag-grid-vue3';
import type {
  GetRowIdParams,
  GridApi,
  GridOptions,
  GridReadyEvent,
  RowClickedEvent,
  SelectionChangedEvent,
} from 'ag-grid-community';
import { useGridState } from '~/composables/data-grid/useGridState';
import { useServerSideGrid } from '~/composables/data-grid/useServerSideGrid';
import { useColorMode } from '~/composables/useColorMode';
import type { DataGridEmits, DataGridProps } from '~/types/data-grid';
import {
  DATA_GRID_CACHE_DEFAULTS,
  DATA_GRID_DEFAULT_COL_DEF,
  DATA_GRID_DEFAULT_ROW_SELECTION,
  DATA_GRID_DEFAULTS,
  DATA_GRID_LOCALE_TEXT,
} from '~/utils/data-grid/gridDefaults';
import { dataGridTheme } from '~/utils/data-grid/gridTheme';
import { configureAgGrid } from '~/utils/data-grid/agGridModules';
import GridErrorState from './GridErrorState.vue';
import GridToolbar from './GridToolbar.vue';

const props = withDefaults(defineProps<DataGridProps<TData>>(), {
  mode: DATA_GRID_DEFAULTS.mode,
  pagination: DATA_GRID_DEFAULTS.pagination,
  pageSize: DATA_GRID_DEFAULTS.pageSize,
  pageSizeOptions: () => [...DATA_GRID_DEFAULTS.pageSizeOptions],
  ariaLabel: DATA_GRID_DEFAULTS.ariaLabel,
  exportFileName: DATA_GRID_DEFAULTS.exportFileName,
  toolbar: DATA_GRID_DEFAULTS.toolbar,
});
const emit = defineEmits<DataGridEmits<TData>>();
const { isDark } = useColorMode();
const runtimeConfig = useRuntimeConfig();

configureAgGrid(runtimeConfig.public.agGridLicenseKey);

const isServer = computed(() => props.mode === 'server');
const gridApi = shallowRef<GridApi<TData>>();
const selectedCount = ref(0);

const {
  isInitialLoading,
  isRefreshing,
  serverError,
  serverErrorMessage,
  setDatasource,
  retry: retryDatasource,
  refresh: refreshServerDataSource,
  destroy: destroyServerDatasource,
} = useServerSideGrid<TData>({
  isEnabled: () => isServer.value,
  getRequest: () => props.request,
});

useGridState<TData>(gridApi, props.persistenceKey);

const isLoading = computed(() => props.loading === true || isInitialLoading.value);

const gridLocaleText = computed(() => ({
  ...DATA_GRID_LOCALE_TEXT,
  ...props.gridOptions?.localeText,
}));

const clientRowData = computed<TData[] | undefined>(() =>
  isServer.value ? undefined : (props.rowData ?? []),
);

const pageSizeSelector = computed<number[] | boolean>(() =>
  isServer.value ? false : props.pageSizeOptions,
);

const getRowId = computed<((params: GetRowIdParams<TData>) => string) | undefined>(() => {
  const rowKey = props.rowKey;
  if (rowKey === undefined) return undefined;
  return (params) => String(params.data[rowKey]);
});

const gridOptions = computed<GridOptions<TData>>(() => {
  const userOptions = props.gridOptions ?? {};
  const options: GridOptions<TData> = {
    ...userOptions,
    defaultColDef: {
      ...DATA_GRID_DEFAULT_COL_DEF,
      ...userOptions.defaultColDef,
    },
    localeText: gridLocaleText.value,
    rowModelType: isServer.value ? 'serverSide' : 'clientSide',
    rowSelection: userOptions.rowSelection ?? DATA_GRID_DEFAULT_ROW_SELECTION,
    theme: dataGridTheme,
    onGridReady: handleGridReady,
    onRowClicked: handleRowClicked,
    onSelectionChanged: handleSelectionChanged,
  };

  if (isServer.value) {
    const cacheOptions = props.cacheOptions ?? {};
    options.cacheBlockSize = cacheOptions.blockSize ?? props.pageSize;
    options.maxBlocksInCache =
      cacheOptions.maxBlocksInCache ?? DATA_GRID_CACHE_DEFAULTS.maxBlocksInCache;
    options.maxConcurrentDatasourceRequests =
      cacheOptions.maxConcurrentRequests ?? DATA_GRID_CACHE_DEFAULTS.maxConcurrentRequests;
    options.blockLoadDebounceMillis =
      cacheOptions.loadDebounceMs ?? DATA_GRID_CACHE_DEFAULTS.loadDebounceMs;
    options.serverSideInitialRowCount =
      cacheOptions.initialRowCount ?? DATA_GRID_CACHE_DEFAULTS.initialRowCount;
  }

  return options;
});

function handleGridReady(event: GridReadyEvent<TData>): void {
  gridApi.value = event.api;
  applyGridAriaLabel(event.api);
  setDatasource(event.api);

  emit('gridReady', event.api);
}

function applyGridAriaLabel(api: GridApi<TData>): void {
  const gridElement = api.getGridElement();
  const roleGrid = gridElement?.matches('[role="grid"]')
    ? gridElement
    : gridElement?.querySelector('[role="grid"]');
  roleGrid?.setAttribute('aria-label', props.ariaLabel);
}

function handleRowClicked(event: RowClickedEvent<TData>): void {
  if (event.data !== undefined) emit('rowClicked', event.data);
}

function handleSelectionChanged(event: SelectionChangedEvent<TData>): void {
  const rows = event.api.getSelectedRows();
  selectedCount.value = rows.length;
  emit('selectionChanged', rows);
}

function retryServerRequest(): void {
  const api = gridApi.value;
  if (api) retryDatasource(api);
}

function handleShowColumns(): void {
  gridApi.value?.showColumnChooser();
}

function handleExportCsv(): void {
  gridApi.value?.exportDataAsCsv({ fileName: props.exportFileName });
}

function handleExportExcel(): void {
  gridApi.value?.exportDataAsExcel({ fileName: props.exportFileName });
}

function refreshServerData(purge: boolean): void {
  const api = gridApi.value;
  if (api) refreshServerDataSource(api, purge);
}

watch(
  () => props.request,
  () => {
    const api = gridApi.value;
    if (api) setDatasource(api);
  },
);

onBeforeUnmount(destroyServerDatasource);
</script>

<template>
  <div class="data-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'" :aria-busy="isLoading">
    <GridToolbar
      v-if="props.toolbar"
      :mode="props.mode"
      :selected-count="selectedCount"
      :is-refreshing="isRefreshing"
      @show-columns="handleShowColumns"
      @export-csv="handleExportCsv"
      @export-excel="handleExportExcel"
      @refresh="refreshServerData(false)"
      @clear-cache="refreshServerData(true)"
    />

    <div class="data-grid__viewport">
      <AgGridVue
        class="data-grid__grid"
        :grid-options="gridOptions"
        :column-defs="props.columnDefs"
        :row-data="clientRowData"
        :loading="isLoading"
        :pagination="props.pagination"
        :pagination-page-size="props.pageSize"
        :pagination-page-size-selector="pageSizeSelector"
        :locale-text="gridLocaleText"
        :get-row-id="getRowId"
      />

      <GridErrorState
        v-if="serverError"
        :message="serverErrorMessage"
        @retry="retryServerRequest"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.data-grid {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 14px;
  background: var(--data-grid-surface);
  box-shadow:
    0 1px 2px rgba(24, 24, 27, 0.04),
    0 18px 40px -32px rgba(24, 24, 27, 0.35);

  :global(.dark) & {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }

  &__viewport {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  &__grid {
    width: 100%;
    height: 100%;
    font-variant-numeric: tabular-nums;
  }
}
</style>
