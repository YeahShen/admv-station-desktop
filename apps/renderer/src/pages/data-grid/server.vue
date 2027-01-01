<script setup lang="ts">
import type { ColDef, GridApi, IServerSideGetRowsRequest } from 'ag-grid-community';
import type { DemoMediaRow } from '~/apis/dataGridDemo';
import type { GridDataRequestContext, GridDataResponse } from '~/types/data-grid';
import { fetchDemoMediaGridPage } from '~/apis/dataGridDemo';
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
    filter: 'agTextColumnFilter',
  },
  {
    field: 'region',
    headerName: '地区',
    width: 108,
    filter: 'agTextColumnFilter',
  },
  {
    field: 'status',
    headerName: '状态',
    width: 108,
    filter: 'agTextColumnFilter',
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

const toast = useToast();
const gridApi = shallowRef<GridApi<DemoMediaRow>>();
const shouldFailNextRequest = ref(false);

async function requestMediaPage(
  request: IServerSideGetRowsRequest,
  context: GridDataRequestContext,
): Promise<GridDataResponse<DemoMediaRow>> {
  if (shouldFailNextRequest.value) {
    shouldFailNextRequest.value = false;
    throw new Error('模拟的服务端请求失败，请重试。');
  }
  return fetchDemoMediaGridPage(request, context);
}

function handleGridReady(api: GridApi<DemoMediaRow>): void {
  gridApi.value = api;
}

function simulateRequestFailure(): void {
  if (!gridApi.value) return;
  shouldFailNextRequest.value = true;
  gridApi.value.refreshServerSide({ purge: true });
}

function handleRowClicked(row: DemoMediaRow): void {
  toast.add({
    title: '已点击行',
    description: row.title,
  });
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col gap-2">
    <div class="flex flex-none justify-end gap-1">
      <UButton
        size="sm"
        color="neutral"
        variant="ghost"
        label="模拟失败"
        :disabled="!gridApi"
        @click="simulateRequestFailure"
      />
    </div>

    <div class="min-h-0 flex-1">
      <DataGrid
        mode="server"
        :column-defs="columnDefs"
        :request="requestMediaPage"
        row-key="id"
        :page-size="15"
        persistence-key="data-grid-example-server"
        aria-label="媒体目录（服务端行模型）"
        export-file-name="media-catalog-server"
        @grid-ready="handleGridReady"
        @row-clicked="handleRowClicked"
      />
    </div>
  </div>
</template>
