import type {
  IServerSideDatasource,
  IServerSideGetRowsParams,
  LoadSuccessParams,
} from 'ag-grid-community';
import type { GridDataRequest, GridDataResponse } from '~/types/data-grid';

export interface GridDatasourceLifecycle {
  onLoadingChange?: (isLoading: boolean) => void;
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export const INVALID_GRID_RESPONSE_MESSAGE = '数据源返回了无效的响应';

function isDataResponse<TData>(value: unknown): value is GridDataResponse<TData> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'rows' in value &&
    Array.isArray(value.rows) &&
    'rowCount' in value &&
    typeof value.rowCount === 'number' &&
    Number.isSafeInteger(value.rowCount) &&
    value.rowCount >= 0
  );
}

function toError(error: unknown): Error {
  if (error instanceof Error) return error;
  if (typeof error === 'string') return new Error(error);
  return new Error('数据源请求失败');
}

/**
 * 把业务无关的 GridDataRequest 适配为 AG Grid 的 SSRM datasource。
 * 每次实例拥有自己的 AbortController；替换或销毁 datasource 时旧请求会被中止，
 * 之后到达的响应不会再写回 Grid。
 */
export function createServerSideDatasource<TData>(
  request: GridDataRequest<TData>,
  lifecycle: GridDatasourceLifecycle = {},
): IServerSideDatasource<TData> {
  let isDestroyed = false;
  let isLoading = false;
  const activeControllers = new Set<AbortController>();

  function setLoading(next: boolean): void {
    if (next === isLoading) return;
    isLoading = next;
    lifecycle.onLoadingChange?.(next);
  }

  return {
    getRows(params: IServerSideGetRowsParams<TData>): void {
      if (isDestroyed) {
        params.fail();
        return;
      }

      const controller = new AbortController();
      activeControllers.add(controller);
      setLoading(true);

      void (async () => {
        try {
          const response: unknown = await request(params.request, {
            signal: controller.signal,
          });
          if (isDestroyed || controller.signal.aborted) return;

          if (!isDataResponse<TData>(response)) {
            throw new Error(INVALID_GRID_RESPONSE_MESSAGE);
          }

          const successParams: LoadSuccessParams<TData> = {
            rowData: response.rows,
            rowCount: response.rowCount,
          };
          params.success(successParams);
          lifecycle.onSuccess?.();
        } catch (error) {
          if (isDestroyed || controller.signal.aborted) return;
          params.fail();
          lifecycle.onError?.(toError(error));
        } finally {
          activeControllers.delete(controller);
          if (!isDestroyed) setLoading(activeControllers.size > 0);
        }
      })();
    },

    destroy(): void {
      if (isDestroyed) return;
      isDestroyed = true;

      for (const controller of activeControllers) controller.abort();
      activeControllers.clear();
      setLoading(false);
    },
  };
}
