<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import type { VideoEpisodeVo } from '~/types/episode';
import type { VideoSeriesVo } from '~/types/series';
import type { VideoEpisodeListStatus } from '~/composables/useVideoEpisodeList';
import { useColorMode } from '~/composables/useColorMode';
import {
  formatEpisodeDateTime,
  formatEpisodeDuration,
  formatEpisodeViewCount,
} from '~/utils/episode';
import { videoEpisodeGridTheme } from '~/utils/videoEpisodeGridTheme';
import VideoEpisodeGridState from './VideoEpisodeGridState.vue';
import VideoEpisodeRowActions from './VideoEpisodeRowActions.vue';
import VideoEpisodeTitleCell from './VideoEpisodeTitleCell.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  series,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: VideoEpisodeVo[];
  series: VideoSeriesVo[];
  status: VideoEpisodeListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  edit: [row: VideoEpisodeVo];
  delete: [row: VideoEpisodeVo];
  retry: [];
  create: [];
  clearFilter: [];
}>();

type GridState = 'loading' | 'refreshing' | 'empty' | 'filtered-empty' | 'error';

const { isDark } = useColorMode();
const gridRoot = useTemplateRef('gridRoot');

const seriesTitleById = computed(() => {
  const titles = new Map<string, string>();
  for (const item of series) {
    titles.set(item.id, item.title || `剧集 #${item.id}`);
  }
  return titles;
});

onMounted(() => {
  // AG Grid 自己生成的 role="grid" 没有可访问名称，用页面语义名称补齐。
  gridRoot.value
    ?.querySelector<HTMLElement>('[role="grid"]')
    ?.setAttribute('aria-label', '分集列表');
});

const defaultColDef: ColDef<VideoEpisodeVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs = computed<ColDef<VideoEpisodeVo>[]>(() => [
  {
    headerName: '分集',
    colId: 'episode',
    flex: 1,
    minWidth: 220,
    cellRenderer: 'videoEpisodeTitle',
  },
  {
    headerName: '集号',
    field: 'episodeNumber',
    width: 88,
    minWidth: 80,
    valueFormatter: ({ value }) => (typeof value === 'string' && value.trim() ? value : '—'),
  },
  {
    headerName: '所属剧集',
    colId: 'series',
    width: 180,
    minWidth: 160,
    valueGetter: ({ data }) =>
      data ? seriesTitleById.value.get(data.seriesId) || data.seriesId || '—' : '—',
    tooltipValueGetter: ({ value }) => (typeof value === 'string' ? value : ''),
  },
  {
    headerName: '时长',
    field: 'durationSeconds',
    width: 88,
    minWidth: 80,
    headerClass: 'video-episode-grid__number-header',
    cellClass: 'video-episode-grid__number-cell',
    valueFormatter: ({ value }) => formatEpisodeDuration(value),
  },
  {
    headerName: '播放量',
    field: 'viewCount',
    width: 88,
    minWidth: 80,
    headerClass: 'video-episode-grid__number-header',
    cellClass: 'video-episode-grid__number-cell',
    valueFormatter: ({ value }) => formatEpisodeViewCount(value),
  },
  {
    headerName: '创建时间',
    field: 'createdAt',
    width: 150,
    minWidth: 140,
    valueFormatter: ({ value }) => formatEpisodeDateTime(value),
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 96,
    minWidth: 96,
    maxWidth: 96,
    resizable: false,
    cellRenderer: 'videoEpisodeActions',
    headerClass: 'video-episode-grid__actions-header',
  },
]);

function getRowId(params: GetRowIdParams<VideoEpisodeVo>): string {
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
  <div ref="gridRoot" class="video-episode-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="video-episode-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoEpisodeGridTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoEpisodeTitle="params">
        <VideoEpisodeTitleCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoEpisodeActions="params">
        <VideoEpisodeRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoEpisodeGridState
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
.video-episode-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-episode-surface);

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

  :deep(.ag-header-cell.video-episode-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.video-episode-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.video-episode-grid__number-cell) {
    color: var(--ui-text-highlighted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    text-align: right;
  }

  :deep(.ag-cell[col-id='episodeNumber']) {
    color: var(--ui-text-highlighted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
  }

  :deep(.ag-cell[col-id='series']) {
    color: var(--ui-text-toned);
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
