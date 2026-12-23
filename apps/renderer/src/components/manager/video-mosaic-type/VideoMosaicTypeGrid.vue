<script setup lang="ts">
import type { ColDef, GetRowIdParams } from 'ag-grid-community';
import { ClientSideRowModelModule, ModuleRegistry, themeQuartz } from 'ag-grid-community';
import { AgGridVue } from 'ag-grid-vue3';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoMosaicTypeListStatus } from '~/composables/useVideoMosaicTypeList';
import { useColorMode } from '~/composables/useColorMode';
import VideoMosaicTypeGridState from './VideoMosaicTypeGridState.vue';
import VideoMosaicTypeNameCell from './VideoMosaicTypeNameCell.vue';
import VideoMosaicTypeRowActions from './VideoMosaicTypeRowActions.vue';

ModuleRegistry.registerModules([ClientSideRowModelModule]);

const {
  rows,
  status,
  errorMessage = '',
  hasFilter = false,
} = defineProps<{
  rows: VideoMosaicTypeVo[];
  status: VideoMosaicTypeListStatus;
  errorMessage?: string;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  edit: [row: VideoMosaicTypeVo];
  delete: [row: VideoMosaicTypeVo];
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
    ?.setAttribute('aria-label', '马赛克类型列表');
});

// 颜色全部走项目的语义 token：暗色只切换 html.dark，网格本身不需要重建主题。
const videoMosaicTypeTheme = themeQuartz.withParams({
  browserColorScheme: 'inherit',
  fontFamily: 'inherit',
  fontSize: 13,
  dataFontSize: 13,
  headerFontFamily: 'inherit',
  headerFontSize: 11,
  headerFontWeight: 500,
  headerHeight: 36,
  rowHeight: 46,
  backgroundColor: 'var(--video-mosaic-type-surface)',
  chromeBackgroundColor: 'var(--video-mosaic-type-surface)',
  foregroundColor: 'var(--ui-text-toned)',
  headerBackgroundColor: 'var(--video-mosaic-type-surface)',
  headerTextColor: 'var(--ui-text-dimmed)',
  borderColor: 'var(--ui-border)',
  accentColor: 'var(--ui-primary)',
  rowHoverColor: 'var(--video-mosaic-type-row-hover)',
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

const defaultColDef: ColDef<VideoMosaicTypeVo> = {
  resizable: true,
  sortable: false,
  suppressHeaderMenuButton: true,
  suppressMovable: true,
};

const columnDefs: ColDef<VideoMosaicTypeVo>[] = [
  {
    headerName: '类型名称',
    field: 'title',
    flex: 1,
    minWidth: 200,
    cellRenderer: 'videoMosaicTypeName',
  },
  {
    headerName: '操作',
    colId: 'actions',
    width: 104,
    minWidth: 104,
    maxWidth: 120,
    resizable: false,
    cellRenderer: 'videoMosaicTypeActions',
    headerClass: 'video-mosaic-type-grid__actions-header',
  },
];

function getRowId(params: GetRowIdParams<VideoMosaicTypeVo>): string {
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
  <div
    ref="gridRoot"
    class="video-mosaic-type-grid"
    :data-ag-theme-mode="isDark ? 'dark' : 'light'"
  >
    <AgGridVue
      class="video-mosaic-type-grid__table"
      :row-data="rows"
      :column-defs="columnDefs"
      :default-col-def="defaultColDef"
      :get-row-id="getRowId"
      :theme="videoMosaicTypeTheme"
      :suppress-no-rows-overlay="true"
      :suppress-cell-focus="true"
      :animate-rows="false"
      :ensure-dom-order="true"
    >
      <template #videoMosaicTypeName="params">
        <VideoMosaicTypeNameCell v-if="params.data" :row="params.data" />
      </template>

      <template #videoMosaicTypeActions="params">
        <VideoMosaicTypeRowActions
          v-if="params.data"
          :row="params.data"
          @edit="emit('edit', $event)"
          @delete="emit('delete', $event)"
        />
      </template>
    </AgGridVue>

    <VideoMosaicTypeGridState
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
.video-mosaic-type-grid {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;
  background-color: var(--video-mosaic-type-surface);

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

  :deep(.ag-header-cell.video-mosaic-type-grid__actions-header .ag-header-cell-label) {
    justify-content: flex-end;
  }

  :deep(.ag-cell-wrapper),
  :deep(.ag-cell-value) {
    width: 100%;
    min-width: 0;
  }
}
</style>
