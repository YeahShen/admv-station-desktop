import type {
  GridApi,
  IRowNode,
  IServerSideGetRowsParams,
  IServerSideGetRowsRequest,
  LoadSuccessParams,
} from 'ag-grid-community';
import { describe, expect, it, vi } from 'vitest';
import type { GridDataResponse } from '../../../types/data-grid';
import { createServerSideDatasource, INVALID_GRID_RESPONSE_MESSAGE } from '../serverSideDatasource';

interface DemoRow {
  id: string;
  title: string;
}

const demoRequest: IServerSideGetRowsRequest = {
  startRow: 0,
  endRow: 15,
  rowGroupCols: [],
  valueCols: [],
  pivotCols: [],
  pivotMode: false,
  groupKeys: [],
  filterModel: null,
  sortModel: [],
};

function createParams(
  success: (params: LoadSuccessParams<DemoRow>) => void,
  fail: () => void,
): IServerSideGetRowsParams<DemoRow> {
  // Unit-test double: only request/success/fail are read by the datasource adapter.
  return {
    api: undefined as GridApi<DemoRow> | undefined,
    context: undefined,
    parentNode: undefined as IRowNode<DemoRow> | undefined,
    needsGrandTotal: false,
    request: demoRequest,
    success,
    fail,
  } as unknown as IServerSideGetRowsParams<DemoRow>;
}

describe('createServerSideDatasource', () => {
  it('maps a typed response to the AG Grid success contract', async () => {
    const row: DemoRow = { id: 'media-0001', title: '夜航' };
    const request = vi.fn<
      (
        request: IServerSideGetRowsRequest,
        context: { signal: AbortSignal },
      ) => Promise<GridDataResponse<DemoRow>>
    >(async () => ({ rows: [row], rowCount: 1 }));
    const onLoadingChange = vi.fn();
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const success = vi.fn();
    const fail = vi.fn();

    const datasource = createServerSideDatasource(request, {
      onLoadingChange,
      onSuccess,
      onError,
    });
    datasource.getRows(createParams(success, fail));

    await vi.waitFor(() => expect(success).toHaveBeenCalledOnce());

    expect(success).toHaveBeenCalledWith({ rowData: [row], rowCount: 1 });
    expect(fail).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(onSuccess).toHaveBeenCalledOnce();
    expect(onLoadingChange.mock.calls).toEqual([[true], [false]]);
    expect(request.mock.calls[0]?.[0]).toBe(demoRequest);
    expect(request.mock.calls[0]?.[1].signal).toBeInstanceOf(AbortSignal);
  });

  it('aborts an in-flight request and ignores its result after destroy', async () => {
    let resolveRequest: ((value: GridDataResponse<DemoRow>) => void) | undefined;
    let signal: AbortSignal | undefined;
    const request = vi.fn(
      (_request: IServerSideGetRowsRequest, context: { signal: AbortSignal }) => {
        signal = context.signal;
        return new Promise<GridDataResponse<DemoRow>>((resolve) => {
          resolveRequest = resolve;
        });
      },
    );
    const onLoadingChange = vi.fn();
    const onSuccess = vi.fn();
    const onError = vi.fn();
    const success = vi.fn();
    const fail = vi.fn();

    const datasource = createServerSideDatasource(request, {
      onLoadingChange,
      onSuccess,
      onError,
    });
    datasource.getRows(createParams(success, fail));
    datasource.destroy?.();

    expect(signal?.aborted).toBe(true);
    resolveRequest?.({ rows: [{ id: 'media-0001', title: '夜航' }], rowCount: 1 });
    await Promise.resolve();
    await Promise.resolve();

    expect(success).not.toHaveBeenCalled();
    expect(fail).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
    expect(onLoadingChange.mock.calls).toEqual([[true], [false]]);
  });

  it('fails the grid block and reports a request error once', async () => {
    const request = vi.fn(async (): Promise<GridDataResponse<DemoRow>> => {
      throw new Error('网络不可用');
    });
    const onError = vi.fn();
    const onLoadingChange = vi.fn();
    const success = vi.fn();
    const fail = vi.fn();

    const datasource = createServerSideDatasource(request, { onError, onLoadingChange });
    datasource.getRows(createParams(success, fail));

    await vi.waitFor(() => expect(fail).toHaveBeenCalledOnce());

    expect(onError).toHaveBeenCalledOnce();
    const error = onError.mock.calls[0]?.[0];
    if (!(error instanceof Error)) throw new Error('Expected onError to receive an Error');
    expect(error.message).toBe('网络不可用');
    expect(success).not.toHaveBeenCalled();
    expect(onLoadingChange.mock.calls).toEqual([[true], [false]]);
  });

  it('rejects an invalid response shape instead of passing it to the grid', async () => {
    const request = vi.fn(async (): Promise<GridDataResponse<DemoRow>> => ({
      rows: [],
      rowCount: Number.NaN,
    }));
    const onError = vi.fn();
    const success = vi.fn();
    const fail = vi.fn();

    const datasource = createServerSideDatasource(request, { onError });
    datasource.getRows(createParams(success, fail));

    await vi.waitFor(() => expect(fail).toHaveBeenCalledOnce());

    expect(success).not.toHaveBeenCalled();
    expect(onError).toHaveBeenCalledOnce();
    const error = onError.mock.calls[0]?.[0];
    if (!(error instanceof Error)) throw new Error('Expected onError to receive an Error');
    expect(error.message).toBe(INVALID_GRID_RESPONSE_MESSAGE);
  });

  it('keeps the loading flag until every concurrent request has settled', async () => {
    const resolvers: ((value: GridDataResponse<DemoRow>) => void)[] = [];
    const request = vi.fn(
      () =>
        new Promise<GridDataResponse<DemoRow>>((resolve) => {
          resolvers.push(resolve);
        }),
    );
    const onLoadingChange = vi.fn();
    const success = vi.fn();
    const fail = vi.fn();

    const datasource = createServerSideDatasource(request, { onLoadingChange });
    datasource.getRows(createParams(success, fail));
    datasource.getRows(createParams(success, fail));

    expect(onLoadingChange.mock.calls).toEqual([[true]]);

    resolvers[0]?.({ rows: [], rowCount: 0 });
    await Promise.resolve();
    await Promise.resolve();
    expect(onLoadingChange.mock.calls).toEqual([[true]]);

    resolvers[1]?.({ rows: [], rowCount: 0 });
    await vi.waitFor(() => expect(onLoadingChange).toHaveBeenLastCalledWith(false));

    expect(success).toHaveBeenCalledTimes(2);
    expect(onLoadingChange.mock.calls).toEqual([[true], [false]]);
  });
});
