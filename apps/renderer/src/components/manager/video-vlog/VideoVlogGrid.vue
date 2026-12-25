<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import type { ActressVo } from '~/api/actress';
import type { VideoVlogVo } from '~/types/vlog';
import type { VideoVlogListStatus } from '~/composables/useVideoVlogList';
import { useColorMode } from '~/composables/useColorMode';
import {
  formatVlogDate,
  formatVlogDuration,
  formatVlogRating,
  formatVlogStatus,
  formatVlogViewCount,
} from '~/utils/vlog';
import { videoVlogGridTheme } from '~/utils/videoVlogGridTheme';
import VideoVlogGridState from './VideoVlogGridState.vue';
import VideoVlogRowActions from './VideoVlogRowActions.vue';
import VideoVlogTitleCell from './VideoVlogTitleCell.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  actresses,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: VideoVlogVo[];
  actresses: ActressVo[];
  status: VideoVlogListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  edit: [row: VideoVlogVo];
  delete: [row: VideoVlogVo];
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
    ?.setAttribute('aria-label', 'Vlog 列表');
});

const defaultColDef: ColDef<VideoVlogVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs = computed<ColDef<VideoVlogVo>[]>(() => [
  {
    headerName: 'Vlog',
    colId: 'vlog',
    flex: 1,
    minWidth: 220,
    cellRenderer: 'videoVlogTitle',
  },
  {
    headerName: '演员',
    colId: 'actress',
    width: 136,
    minWidth: 120,
    valueGetter: ({ data }) =>
      data ? actressNameById.value.get(data.actressId) || data.actressId || '—' : '—',
    tooltipValueGetter: ({ value }) => (typeof value === 'string' ? value : ''),
  },
  {
    headerName: '时长',
    field: 'durationSeconds',
    width: 88,
    minWidth: 80,
    headerClass: 'video-vlog-grid__number-header',
    cellClass: 'video-vlog-grid__number-cell',
    valueFormatter: ({ value }) => formatVlogDuration(value),
  },
  {
    headerName: '评分',
    field: 'rating',
    width: 64,
    minWidth: 56,
    headerClass: 'video-vlog-grid__number-header',
    cellClass: 'video-vlog-grid__number-cell',
    valueFormatter: ({ value }) => formatVlogRating(value),
  },
  {
    headerName: '播放量',
    field: 'viewCount',
    width: 88,
    minWidth: 80,
    headerClass: 'video-vlog-grid__number-header',
    cellClass: 'video-vlog-grid__number-cell',
    valueFormatter: ({ value }) => formatVlogViewCount(value),
  },
  {
    headerName: '状态',
    field: 'status',
    width: 80,
    minWidth: 72,
    valueFormatter: ({ value }) => formatVlogStatus(value),
  },
  {
    headerName: '发布时间',
    field: 'publishedAt',
    width: 112,
    minWidth: 104,
    valueFormatter: ({ value }) => formatVlogDate(value),
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 96,
    minWidth: 96,
    maxWidth: 96,
    resizable: false,
    cellRenderer: 'videoVlogActions',
    headerClass: 'video-vlog-grid__actions-header',
  },
]);

function getRowId(params: GetRowIdParams<VideoVlogVo>): string {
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
  <div ref="gridRoot" class="video-vlog-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="video-vlog-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoVlogGridTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoVlogTitle="params">
        <VideoVlogTitleCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoVlogActions="params">
        <VideoVlogRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoVlogGridState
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
.video-vlog-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-vlog-surface);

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

  :deep(.ag-header-cell.video-vlog-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.video-vlog-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.video-vlog-grid__number-cell) {
    color: var(--ui-text-highlighted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    text-align: right;
  }

  :deep(.ag-cell[col-id='actress']) {
    color: var(--ui-text-toned);
    font-size: 12px;
  }

  :deep(.ag-cell[col-id='status']) {
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  :deep(.ag-cell[col-id='publishedAt']) {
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
