<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import type { SeriesChipItem, VideoSeriesVo } from '~/types/series';
import type { VideoSeriesListStatus } from '~/composables/useVideoSeriesList';
import { useColorMode } from '~/composables/useColorMode';
import { formatSeriesDate, formatSeriesEpisodeCount, formatSeriesRating } from '~/utils/series';
import { videoSeriesGridTheme } from '~/utils/videoSeriesGridTheme';
import VideoSeriesChipsCell from './VideoSeriesChipsCell.vue';
import VideoSeriesClassificationCell from './VideoSeriesClassificationCell.vue';
import VideoSeriesGridState from './VideoSeriesGridState.vue';
import VideoSeriesRowActions from './VideoSeriesRowActions.vue';
import VideoSeriesTitleCell from './VideoSeriesTitleCell.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: VideoSeriesVo[];
  status: VideoSeriesListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  viewEpisodes: [row: VideoSeriesVo];
  edit: [row: VideoSeriesVo];
  delete: [row: VideoSeriesVo];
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
    ?.setAttribute('aria-label', '剧集列表');
});

function toTagChips(row: VideoSeriesVo): SeriesChipItem[] {
  return row.tags.map((tag) => ({ id: tag.id, label: tag.title, color: tag.color }));
}

function toActressChips(row: VideoSeriesVo): SeriesChipItem[] {
  return row.actresses.map((actress) => ({ id: actress.id, label: actress.name }));
}

const defaultColDef: ColDef<VideoSeriesVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<VideoSeriesVo>[] = [
  {
    headerName: '剧集',
    colId: 'series',
    flex: 1,
    minWidth: 220,
    cellRenderer: 'videoSeriesTitle',
  },
  {
    headerName: '分类',
    colId: 'classification',
    width: 180,
    minWidth: 160,
    valueGetter: ({ data }) =>
      [data?.language?.name, data?.country?.name, data?.mosaicType?.title, data?.publisher?.name]
        .filter((text) => Boolean(text))
        .join(' ') || '—',
    cellRenderer: 'videoSeriesClassification',
  },
  {
    headerName: '评分',
    field: 'rating',
    width: 60,
    minWidth: 54,
    headerClass: 'video-series-grid__number-header',
    cellClass: 'video-series-grid__number-cell',
    valueFormatter: ({ value }) => formatSeriesRating(value),
  },
  {
    headerName: '集数',
    field: 'episodeCount',
    width: 68,
    minWidth: 60,
    headerClass: 'video-series-grid__number-header',
    cellClass: 'video-series-grid__number-cell',
    valueFormatter: ({ value }) => formatSeriesEpisodeCount(value),
  },
  {
    headerName: '上映日期',
    field: 'releasedAt',
    width: 112,
    minWidth: 104,
    valueFormatter: ({ value }) => formatSeriesDate(value),
  },
  {
    headerName: '标签',
    colId: 'tags',
    width: 128,
    minWidth: 112,
    valueGetter: ({ data }) => data?.tags.map((tag) => tag.title).join('，') ?? '',
    cellRenderer: 'videoSeriesTags',
  },
  {
    headerName: '演员',
    colId: 'actresses',
    width: 128,
    minWidth: 112,
    valueGetter: ({ data }) => data?.actresses.map((actress) => actress.name).join('，') ?? '',
    cellRenderer: 'videoSeriesActresses',
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 128,
    minWidth: 128,
    maxWidth: 128,
    resizable: false,
    cellRenderer: 'videoSeriesActions',
    headerClass: 'video-series-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<VideoSeriesVo>): string {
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
  <div ref="gridRoot" class="video-series-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="video-series-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoSeriesGridTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoSeriesTitle="params">
        <VideoSeriesTitleCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoSeriesClassification="params">
        <VideoSeriesClassificationCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoSeriesTags="params">
        <VideoSeriesChipsCell
          v-if="params.data"
          :items="toTagChips(params.data)"
          :max-visible="1"
        />
      </template>

      <template #videoSeriesActresses="params">
        <VideoSeriesChipsCell
          v-if="params.data"
          :items="toActressChips(params.data)"
          :max-visible="1"
        />
      </template>

      <template #videoSeriesActions="params">
        <VideoSeriesRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @view-episodes="emit('viewEpisodes', $event)"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoSeriesGridState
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
.video-series-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-series-surface);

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

  :deep(.ag-header-cell.video-series-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.video-series-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.video-series-grid__number-cell) {
    color: var(--ui-text-highlighted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    font-weight: 500;
    text-align: right;
  }

  :deep(.ag-cell[col-id='releasedAt']) {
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
