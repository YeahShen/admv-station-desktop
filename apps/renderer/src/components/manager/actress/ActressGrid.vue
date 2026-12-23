<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import dayjs from 'dayjs';
import type { ActressCreatorVo, ActressVo } from '~/api/actress';
import type { ActressListStatus } from '~/composables/useActressList';
import { useColorMode } from '~/composables/useColorMode';
import type { ActressTableRow } from '~/types/actress';
import { actressGridTheme } from '~/utils/actressGridTheme';
import ActressGridState from './ActressGridState.vue';
import ActressNameCell from './ActressNameCell.vue';
import ActressRowActions from './ActressRowActions.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  typeLabels,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: ActressTableRow[];
  status: ActressListStatus;
  typeLabels: Readonly<Record<string, string>>;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  edit: [row: ActressVo];
  delete: [row: ActressVo];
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
    ?.setAttribute('aria-label', '演员列表');
});

function formatDateTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

function formatText(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : '—';
}

function formatSort(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—';
}

function formatCreator(creator: ActressCreatorVo | null): string {
  if (!creator) return '—';

  return creator.nickname || creator.username || creator.id || '—';
}

function getTypeTitle(typeId: string): string {
  if (!typeId) return '—';

  return typeLabels[typeId] ?? '未知类型';
}

const defaultColDef: ColDef<ActressVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<ActressVo>[] = [
  {
    headerName: '演员',
    colId: 'name',
    flex: 1,
    minWidth: 220,
    // 自定义单元格直接画头像和姓名；把两者都放进 valueGetter，
    // 这样只换头像、不改姓名时 AG Grid 也会刷新这一格。
    valueGetter: ({ data }) => `${data?.name ?? ''}\u0000${data?.avatarUrl ?? ''}`,
    cellRenderer: 'actressName',
  },
  {
    headerName: '类型',
    colId: 'type',
    width: 132,
    minWidth: 108,
    valueGetter: ({ data }) => data?.type ?? '',
    cellRenderer: 'actressType',
  },
  {
    headerName: '国家/地区',
    field: 'countryName',
    width: 116,
    minWidth: 96,
    valueFormatter: ({ value }) => formatText(value),
  },
  {
    headerName: '排序',
    field: 'sort',
    width: 88,
    minWidth: 72,
    headerClass: 'actress-grid__number-header',
    cellClass: 'actress-grid__number-cell',
    valueFormatter: ({ value }) => formatSort(value),
  },
  {
    headerName: '创建人',
    colId: 'creator',
    width: 136,
    minWidth: 110,
    valueGetter: ({ data }) => formatCreator(data?.createdBy ?? null),
  },
  {
    headerName: '创建时间',
    field: 'createdAt',
    width: 168,
    minWidth: 150,
    valueFormatter: ({ value }) => formatDateTime(value),
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 96,
    minWidth: 96,
    maxWidth: 112,
    resizable: false,
    cellRenderer: 'actressActions',
    headerClass: 'actress-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<ActressVo>): string {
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
  <div ref="gridRoot" class="actress-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="actress-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="actressGridTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #actressName="params">
        <ActressNameCell v-if="params.data" :row="params.data" />
      </template>

      <template #actressType="params">
        <div v-if="params.data" class="actress-grid__type-cell">
          <span v-if="params.data.type" class="actress-grid__type">{{
            getTypeTitle(params.data.type)
          }}</span>
          <span v-else class="actress-grid__empty">—</span>
        </div>
      </template>

      <template #actressActions="params">
        <ActressRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <ActressGridState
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
.actress-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--actress-surface);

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

  :deep(.ag-header-cell.actress-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.actress-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.actress-grid__number-cell) {
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  :deep(.ag-cell[col-id='creator']) {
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

  &__type-cell {
    display: flex;
    align-items: center;
    width: 100%;
    height: 100%;
    min-width: 0;
  }

  &__type {
    display: inline-block;
    max-width: 100%;
    overflow: hidden;
    padding: 1px 8px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-text) 6%, transparent);
    color: var(--ui-text-toned);
    font-size: 12px;
    line-height: 1.6;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__empty {
    color: var(--ui-text-dimmed);
    font-size: 12px;
  }
}
</style>
