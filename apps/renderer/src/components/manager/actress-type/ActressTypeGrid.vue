<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import dayjs from 'dayjs';
import type { ActressTypeVo } from '~/api/actress-type';
import type { ActressTypeListStatus } from '~/composables/useActressTypeList';
import { useColorMode } from '~/composables/useColorMode';
import ActressTypeGridState from './ActressTypeGridState.vue';
import ActressTypeNameCell from './ActressTypeNameCell.vue';
import ActressTypeRowActions from './ActressTypeRowActions.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  errorMessage = '',
  hasFilter = false,
} = defineProps<{
  rows: ActressTypeVo[];
  status: ActressTypeListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  edit: [row: ActressTypeVo];
  delete: [row: ActressTypeVo];
  retry: [];
  create: [];
  clearFilter: [];
}>();

type GridState = 'loading' | 'refreshing' | 'empty' | 'filtered-empty' | 'error';

const { isDark } = useColorMode();
const gridRoot = useTemplateRef('gridRoot');

onMounted(() => {
  // AG Grid 自己生成的 role="grid" 没有可访问名称，用页面语义名称补齐。
  gridRoot.value
    ?.querySelector<HTMLElement>('[role="grid"]')
    ?.setAttribute('aria-label', '演员类型列表');
});

// 颜色全部走项目的语义 token：暗色只切换 html.dark，网格本身不需要重建主题。
const actressTypeTheme = themeQuartz.withParams({
  browserColorScheme: 'inherit',
  fontFamily: 'inherit',
  fontSize: 13,
  dataFontSize: 13,
  headerFontFamily: 'inherit',
  headerFontSize: 11,
  headerFontWeight: 500,
  headerHeight: 36,
  rowHeight: 46,
  backgroundColor: 'var(--actress-type-surface)',
  chromeBackgroundColor: 'var(--actress-type-surface)',
  foregroundColor: 'var(--ui-text-toned)',
  headerBackgroundColor: 'var(--actress-type-surface)',
  headerTextColor: 'var(--ui-text-dimmed)',
  borderColor: 'var(--ui-border)',
  accentColor: 'var(--ui-primary)',
  rowHoverColor: 'var(--actress-type-row-hover)',
  cellHorizontalPadding: 16,
  columnBorder: false,
  headerColumnBorder: false,
  wrapperBorder: false,
  wrapperBorderRadius: 0,
  borderRadius: 0,
  scrollbarWidth: 'thin',
  scrollbarThumbColor: 'var(--ui-scrollbar-muted)',
  scrollbarTrackColor: 'transparent',
});

function formatCreatedAt(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

function formatCreatedBy(value: unknown): string {
  return typeof value === 'string' && value ? value : '—';
}

const defaultColDef: ColDef<ActressTypeVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<ActressTypeVo>[] = [
  {
    headerName: '类型名称',
    field: 'title',
    flex: 1,
    minWidth: 200,
    cellRenderer: 'actressTypeName',
  },
  {
    headerName: '创建人',
    field: 'createdBy',
    width: 200,
    minWidth: 140,
    valueFormatter: ({ value }) => formatCreatedBy(value),
  },
  {
    headerName: '创建时间',
    field: 'createdAt',
    width: 172,
    minWidth: 150,
    valueFormatter: ({ value }) => formatCreatedAt(value),
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 104,
    minWidth: 104,
    maxWidth: 120,
    resizable: false,
    cellRenderer: 'actressTypeActions',
    headerClass: 'actress-type-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<ActressTypeVo>): string {
  return params.data.id;
}

const gridState = computed<GridState | null>(() => {
  if (status === 'loading') {
    return rows.length > 0 ? 'refreshing' : 'loading';
  }

  if (status === 'error') return 'error';

  if (rows.length === 0) {
    return hasFilter ? 'filtered-empty' : 'empty';
  }

  return null;
});
</script>

<template>
  <div ref="gridRoot" class="actress-type-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="actress-type-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="actressTypeTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #actressTypeName="params">
        <ActressTypeNameCell v-if="params.data" :row="params.data" />
      </template>

      <template #actressTypeActions="params">
        <ActressTypeRowActions
          v-if="params.data"
          :row="params.data"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <ActressTypeGridState
      v-if="gridState"
      :state="gridState"
      :message="errorMessage"
      @retry="emit('retry')"
      @create="emit('create')"
      @clear-filter="emit('clearFilter')"
    />
  </div>
</template>

<style scoped lang="scss">
.actress-type-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--actress-type-surface);

  &__table {
    width: 100%;
    height: 100%;
  }

  :deep(.ag-root-wrapper) {
    border: 0;
    border-radius: 0;
    background-color: transparent;
  }

  :deep(.ag-header-cell-label) {
    letter-spacing: 0.04em;
  }

  // 列宽拖拽手柄默认常亮会像一条条竖线，破坏「只有行分隔线」的表格样式。
  :deep(.ag-header-cell-resize::after) {
    background-color: transparent;
  }

  :deep(.ag-header-cell-resize:hover::after) {
    background-color: var(--ui-border);
  }

  :deep(.ag-header-cell.actress-type-grid__actions-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell[col-id='createdBy']) {
    color: var(--ui-text-muted);
    font-size: 12px;
  }

  :deep(.ag-cell[col-id='createdAt']) {
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  :deep(.ag-cell-wrapper),
  :deep(.ag-cell-value) {
    width: 100%;
    min-width: 0;
  }
}
</style>
