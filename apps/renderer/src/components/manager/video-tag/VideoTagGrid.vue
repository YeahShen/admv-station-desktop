<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import dayjs from 'dayjs';
import type { VideoTagVo } from '~/api/video-tag';
import type { VideoTagListStatus } from '~/composables/useVideoTagList';
import { useColorMode } from '~/composables/useColorMode';
import VideoTagColorCell from './VideoTagColorCell.vue';
import VideoTagGridState from './VideoTagGridState.vue';
import VideoTagNameCell from './VideoTagNameCell.vue';
import VideoTagRowActions from './VideoTagRowActions.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  errorMessage = '',
  hasFilter = false,
  editingId = null,
} = defineProps<{
  rows: VideoTagVo[];
  status: VideoTagListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
  editingId?: string | null;
}>();

const emit = defineEmits<{
  edit: [row: VideoTagVo];
  delete: [row: VideoTagVo];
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
    ?.setAttribute('aria-label', '视频标签列表');
});

// 颜色全部走项目语义 token：暗色只切换 html.dark，网格本身不需要重建主题。
const videoTagTheme = themeQuartz.withParams({
  browserColorScheme: 'inherit',
  fontFamily: 'inherit',
  fontSize: 13,
  dataFontSize: 13,
  headerFontFamily: 'inherit',
  headerFontSize: 11,
  headerFontWeight: 500,
  headerHeight: 36,
  rowHeight: 46,
  backgroundColor: 'var(--video-tag-surface)',
  chromeBackgroundColor: 'var(--video-tag-surface)',
  foregroundColor: 'var(--ui-text-toned)',
  headerBackgroundColor: 'var(--video-tag-surface)',
  headerTextColor: 'var(--ui-text-dimmed)',
  borderColor: 'var(--ui-border)',
  accentColor: 'var(--ui-primary)',
  rowHoverColor: 'var(--video-tag-row-hover)',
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

function formatSortOrder(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—';
}

const defaultColDef: ColDef<VideoTagVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<VideoTagVo>[] = [
  {
    headerName: '标签名称',
    field: 'title',
    flex: 1,
    minWidth: 180,
    cellRenderer: 'videoTagName',
  },
  {
    headerName: '描述',
    field: 'description',
    flex: 1.3,
    minWidth: 200,
    valueFormatter: ({ value }) => formatText(value),
  },
  {
    headerName: '颜色',
    field: 'color',
    width: 128,
    minWidth: 108,
    cellRenderer: 'videoTagColor',
  },
  {
    headerName: '排序',
    field: 'sortOrder',
    width: 88,
    minWidth: 72,
    headerClass: 'video-tag-grid__number-header',
    cellClass: 'video-tag-grid__number-cell',
    valueFormatter: ({ value }) => formatSortOrder(value),
  },
  {
    headerName: '创建人',
    field: 'createdBy',
    width: 136,
    minWidth: 110,
    valueFormatter: ({ value }) => formatText(value),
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
    cellRenderer: 'videoTagActions',
    headerClass: 'video-tag-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<VideoTagVo>): string {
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
  <div ref="gridRoot" class="video-tag-grid" :data-ag-theme-mode="isDark ? 'dark' : 'light'">
    <AgGridVue
      class="video-tag-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoTagTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoTagName="params">
        <VideoTagNameCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoTagColor="params">
        <VideoTagColorCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoTagActions="params">
        <VideoTagRowActions
          v-if="params.data"
          :row="params.data"
          :loading="editingId === params.data.id"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoTagGridState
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
.video-tag-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-tag-surface);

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

  :deep(.ag-header-cell.video-tag-grid__actions-header .ag-header-cell-label),
  :deep(.ag-header-cell.video-tag-grid__number-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell.video-tag-grid__number-cell) {
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  :deep(.ag-cell[col-id='description']) {
    color: var(--ui-text-muted);
    font-size: 12px;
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
