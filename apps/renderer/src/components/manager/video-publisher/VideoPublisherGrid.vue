<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import dayjs from 'dayjs';
import type { VideoPublisherCreatorVo, VideoPublisherVo } from '~/api/video-publisher';
import type { VideoPublisherListStatus } from '~/composables/useVideoPublisherList';
import { useColorMode } from '~/composables/useColorMode';
import VideoPublisherGridState from './VideoPublisherGridState.vue';
import VideoPublisherNameCell from './VideoPublisherNameCell.vue';
import VideoPublisherRowActions from './VideoPublisherRowActions.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: VideoPublisherVo[];
  status: VideoPublisherListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  edit: [row: VideoPublisherVo];
  delete: [row: VideoPublisherVo];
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
    ?.setAttribute('aria-label', '发行商列表');
});

// 颜色全部走项目的语义 token：暗色只切换 html.dark，网格本身不需要重建主题。
const videoPublisherTheme = themeQuartz.withParams({
  browserColorScheme: 'inherit',
  fontFamily: 'inherit',
  fontSize: 13,
  dataFontSize: 13,
  headerFontFamily: 'inherit',
  headerFontSize: 11,
  headerFontWeight: 500,
  headerHeight: 36,
  rowHeight: 46,
  backgroundColor: 'var(--video-publisher-surface)',
  chromeBackgroundColor: 'var(--video-publisher-surface)',
  foregroundColor: 'var(--ui-text-toned)',
  headerBackgroundColor: 'var(--video-publisher-surface)',
  headerTextColor: 'var(--ui-text-dimmed)',
  borderColor: 'var(--ui-border)',
  accentColor: 'var(--ui-primary)',
  rowHoverColor: 'var(--video-publisher-row-hover)',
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

function formatDateTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

function formatText(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : '—';
}

function formatCreator(creator: VideoPublisherCreatorVo | null): string {
  if (!creator) return '—';

  return creator.nickname || creator.username || creator.id || '—';
}

const defaultColDef: ColDef<VideoPublisherVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<VideoPublisherVo>[] = [
  {
    headerName: '发行商名称',
    field: 'name',
    flex: 1,
    minWidth: 200,
    cellRenderer: 'videoPublisherName',
  },
  {
    headerName: '描述',
    field: 'description',
    flex: 1.3,
    minWidth: 220,
    valueFormatter: ({ value }) => formatText(value),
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
    width: 104,
    minWidth: 104,
    maxWidth: 120,
    resizable: false,
    cellRenderer: 'videoPublisherActions',
    headerClass: 'video-publisher-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<VideoPublisherVo>): string {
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
  <div ref="gridRoot" class="video-publisher-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="video-publisher-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoPublisherTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoPublisherName="params">
        <VideoPublisherNameCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoPublisherActions="params">
        <VideoPublisherRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoPublisherGridState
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
.video-publisher-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-publisher-surface);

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

  :deep(.ag-header-cell.video-publisher-grid__actions-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell[col-id='description']) {
    color: var(--ui-text-muted);
    font-size: 12px;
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
}
</style>
