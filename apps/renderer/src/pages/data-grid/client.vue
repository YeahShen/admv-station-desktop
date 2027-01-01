<script setup lang="ts">
import type { ColDef } from 'ag-grid-community';
import type { DemoMediaRow } from '~/apis/dataGridDemo';
import { CLIENT_DEMO_MEDIA_ROWS } from '~/apis/dataGridDemo';
import DataGrid from '~/components/data-grid/DataGrid.vue';

const columnDefs: ColDef<DemoMediaRow>[] = [
  {
    field: 'title',
    headerName: '名称',
    minWidth: 240,
    flex: 1,
    filter: 'agTextColumnFilter',
  },
  {
    field: 'type',
    headerName: '类型',
    width: 100,
    filter: 'agSetColumnFilter',
  },
  {
    field: 'region',
    headerName: '地区',
    width: 108,
    filter: 'agSetColumnFilter',
  },
  {
    field: 'status',
    headerName: '状态',
    width: 108,
    filter: 'agSetColumnFilter',
  },
  {
    field: 'rating',
    headerName: '评分',
    width: 88,
    type: 'numericColumn',
    filter: 'agNumberColumnFilter',
  },
  {
    field: 'episodes',
    headerName: '集数',
    width: 84,
    type: 'numericColumn',
    filter: 'agNumberColumnFilter',
  },
  {
    field: 'owner',
    headerName: '负责人',
    width: 112,
    filter: 'agTextColumnFilter',
  },
  {
    field: 'releasedAt',
    headerName: '发行日期',
    width: 120,
    filter: 'agTextColumnFilter',
  },
];

const pageSizeOptions = [10, 20, 50];
const toast = useToast();
const isLoading = ref(false);
const isEmpty = ref(false);
const rowData = computed<DemoMediaRow[]>(() => (isEmpty.value ? [] : CLIENT_DEMO_MEDIA_ROWS));

let loadingTimer: ReturnType<typeof setTimeout> | undefined;

function showLoadingState(): void {
  isLoading.value = true;
  if (loadingTimer !== undefined) clearTimeout(loadingTimer);
  loadingTimer = setTimeout(() => {
    isLoading.value = false;
    loadingTimer = undefined;
  }, 1400);
}

function toggleEmptyState(): void {
  isEmpty.value = !isEmpty.value;
}

function handleRowClicked(row: DemoMediaRow): void {
  toast.add({
    title: '已点击行',
    description: row.title,
  });
}

onBeforeUnmount(() => {
  if (loadingTimer !== undefined) clearTimeout(loadingTimer);
});
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-2">
    <div class="flex flex-none justify-end gap-1">
      <UButton
        size="sm"
        color="neutral"
        variant="ghost"
        label="模拟加载"
        @click="showLoadingState"
      />
      <UButton
        size="sm"
        color="neutral"
        variant="ghost"
        :label="isEmpty ? '恢复数据' : '清空数据'"
        @click="toggleEmptyState"
      />
    </div>

    <div class="min-h-0 flex-1">
      <DataGrid
        mode="client"
        :column-defs="columnDefs"
        :row-data="rowData"
        :loading="isLoading"
        row-key="id"
        :page-size="10"
        :page-size-options="pageSizeOptions"
        persistence-key="data-grid-example-client"
        aria-label="媒体目录（客户端行模型）"
        export-file-name="media-catalog-client"
        @row-clicked="handleRowClicked"
      />
    </div>
  </div>
</template>
