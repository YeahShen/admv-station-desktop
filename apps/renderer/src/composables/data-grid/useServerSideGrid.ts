import type { GridApi, IServerSideDatasource } from 'ag-grid-community';
import type { GridDataRequest } from '~/types/data-grid';
import { createServerSideDatasource } from '~/utils/data-grid/serverSideDatasource';

export interface UseServerSideGridOptions<TData> {
  isEnabled: () => boolean;
  getRequest: () => GridDataRequest<TData> | undefined;
}

/**
 * 管理一个 DataGrid 实例的 SSRM datasource 生命周期：安装、替换、销毁、重试与缓存刷新。
 * getRows 的并发计数由 datasource 负责，这里只把它映射为界面状态。
 */
export function useServerSideGrid<TData>(options: UseServerSideGridOptions<TData>) {
  const hasActiveRequests = ref(false);
  const hasLoadedData = ref(false);
  const serverError = shallowRef<Error | null>(null);
  const serverDatasource = shallowRef<IServerSideDatasource<TData>>();

  const isInitialLoading = computed(
    () => options.isEnabled() && !hasLoadedData.value && serverError.value === null,
  );

  const isRefreshing = computed(
    () =>
      options.isEnabled() &&
      hasActiveRequests.value &&
      hasLoadedData.value &&
      serverError.value === null,
  );

  const serverErrorMessage = computed(
    () => serverError.value?.message.trim() || '数据加载失败，请重试。',
  );

  function destroy(): void {
    serverDatasource.value?.destroy?.();
    serverDatasource.value = undefined;
    hasActiveRequests.value = false;
  }

  function setDatasource(api: GridApi<TData>): void {
    destroy();
    hasLoadedData.value = false;
    serverError.value = null;

    if (!options.isEnabled()) return;

    const request = options.getRequest();
    if (!request) {
      serverError.value = new Error('服务端模式需要提供 request 数据源');
      return;
    }

    const datasource = createServerSideDatasource<TData>(request, {
      onLoadingChange(loading) {
        hasActiveRequests.value = loading;
      },
      onSuccess() {
        hasLoadedData.value = true;
      },
      onError(error) {
        serverError.value = error;
      },
    });

    serverDatasource.value = datasource;
    api.setGridOption('serverSideDatasource', datasource);
  }

  function retry(api: GridApi<TData>): void {
    setDatasource(api);
  }

  function refresh(api: GridApi<TData>, purge: boolean): void {
    if (!options.isEnabled()) return;
    serverError.value = null;
    api.refreshServerSide({ purge });
  }

  return {
    isInitialLoading,
    isRefreshing,
    serverError,
    serverErrorMessage,
    setDatasource,
    retry,
    refresh,
    destroy,
  };
}
