<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import type { ActressVo } from '~/api/actress';
import type { PhotobookVo } from '~/types/photobook';
import type { PhotobookListStatus } from '~/composables/usePhotobookList';
import { useColorMode } from '~/composables/useColorMode';
import { formatPhotobookCount, formatPhotobookDateTime } from '~/utils/photobook';
import { photobookGridTheme } from '~/utils/photobookGridTheme';
import PhotobookFeaturedCell from './PhotobookFeaturedCell.vue';
import PhotobookGridState from './PhotobookGridState.vue';
import PhotobookRowActions from './PhotobookRowActions.vue';
import PhotobookTitleCell from './PhotobookTitleCell.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  actresses,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: PhotobookVo[];
  actresses: ActressVo[];
  status: PhotobookListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  manageImages: [row: PhotobookVo];
  edit: [row: PhotobookVo];
  delete: [row: PhotobookVo];
  retry: [];
  create: [];
  clearFilter: [];
}>();

type GridState = 'loading' | 'refreshing' | 'empty' | 'filtered-empty' | 'error';

const { isDark } = useColorMode();
const gridRoot = useTemplateRef('gridRoot');

const actressNameById = computed(() => {
  const names = new Map<string, string>();
  for (const actress of actresses) {
    names.set(actress.id, actress.name || `演员 #${actress.id}`);
  }
  return names;
});

onMounted(() => {
  // AG Grid 自己生成的 role="grid" 没有可访问名称，用页面语义名称补齐。
  gridRoot.value
    ?.querySelector<HTMLElement>('[role="grid"]')
    ?.setAttribute('aria-label', '写真集列表');
});

const defaultColDef: ColDef<PhotobookVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs = computed<ColDef<PhotobookVo>[]>(() => [
  {
    headerName: '写真集',
    colId: 'photobook',
    flex: 1,
    minWidth: 240,
    valueGetter: ({ data }) => `${data?.title ?? ''}\u0000${data?.coverUrl ?? ''}`,
    cellRenderer: 'photobookTitle',
  },
  {
    headerName: '演员',
    colId: 'actress',
    width: 140,
    minWidth: 120,
    valueGetter: ({ data }) =>
      data ? actressNameById.value.get(data.actressId) || data.actressId || '—' : '—',
    tooltipValueGetter: ({ value }) => (typeof value === 'string' ? value : ''),
  },
  {
    headerName: '图片数',
    field: 'imageCount',
    width: 88,
    minWidth: 80,
    headerClass: 'photobook-grid__number-header',
    cellClass: 'photobook-grid__number-cell',
    valueFormatter: ({ value }) => formatPhotobookCount(value),
  },
  {
    headerName: '精选',
    field: 'isFeatured',
    width: 96,
    minWidth: 84,
    cellRenderer: 'photobookFeatured',
  },
  {
    headerName: '浏览量',
    field: 'viewCount',
    width: 96,
    minWidth: 88,
    headerClass: 'photobook-grid__number-header',
    cellClass: 'photobook-grid__number-cell',
    valueFormatter: ({ value }) => formatPhotobookCount(value),
  },
  {
    headerName: '创建时间',
    field: 'createdAt',
    width: 148,
    minWidth: 136,
    valueFormatter: ({ value }) => formatPhotobookDateTime(value),
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 124,
    minWidth: 124,
    maxWidth: 124,
    resizable: false,
    cellRenderer: 'photobookActions',
    headerClass: 'photobook-grid__actions-header',
  },
]);

function getRowId(params: GetRowIdParams<PhotobookVo>): string {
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
  <div ref="gridRoot" class="photobook-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="photobook-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="photobookGridTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #photobookTitle="params">
        <PhotobookTitleCell v-if="params.data" :row="params.data" />
      </template>

      <template #photobookFeatured="params">
        <PhotobookFeaturedCell v-if="params.data" :value="params.data.isFeatured" />
      </template>

      <template #photobookActions="params">
        <PhotobookRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @manage-images="emit('manageImages', $event)"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <PhotobookGridState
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
.photobook-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--photobook-surface);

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

  :deep(.ag-header-cell.photobook-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.photobook-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.photobook-grid__number-cell) {
    color: var(--ui-text-highlighted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    text-align: right;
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
