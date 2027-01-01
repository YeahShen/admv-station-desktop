import type { GridState } from 'ag-grid-community';
import { describe, expect, it } from 'vitest';
import {
  GRID_STATE_SCHEMA_VERSION,
  parsePersistedGridState,
  serializeGridState,
  toGridStateStorageKey,
} from '../gridState';

const fullState: GridState = {
  version: '36.3.0',
  columnOrder: { orderedColIds: ['title', 'status', 'rating'] },
  columnSizing: {
    columnSizingModel: [{ colId: 'title', flex: 1 }],
  },
  columnVisibility: { hiddenColIds: ['owner'] },
  columnPinning: { leftColIds: ['title'], rightColIds: [] },
  sort: { sortModel: [{ colId: 'rating', sort: 'desc' }] },
  filter: {
    filterModel: {
      status: { filterType: 'set', values: ['已发布'] },
    },
  },
  rowGroup: { groupColIds: ['type'] },
  pagination: { page: 2, pageSize: 20 },
  rowSelection: ['media-0001'],
};

describe('grid state persistence', () => {
  it('serializes only the supported layout and query sections', () => {
    const serialized = JSON.parse(serializeGridState(fullState)) as {
      schema: number;
      state: Record<string, unknown>;
    };

    expect(serialized.schema).toBe(GRID_STATE_SCHEMA_VERSION);
    expect(serialized.state).toEqual({
      columnOrder: fullState.columnOrder,
      columnSizing: fullState.columnSizing,
      columnVisibility: fullState.columnVisibility,
      columnPinning: fullState.columnPinning,
      sort: fullState.sort,
      filter: fullState.filter,
      rowGroup: fullState.rowGroup,
    });
    expect(serialized.state).not.toHaveProperty('pagination');
    expect(serialized.state).not.toHaveProperty('rowSelection');
    expect(serialized.state).not.toHaveProperty('version');
  });

  it('round-trips a persisted state', () => {
    const restored = parsePersistedGridState(serializeGridState(fullState));

    expect(restored).toEqual({
      columnOrder: fullState.columnOrder,
      columnSizing: fullState.columnSizing,
      columnVisibility: fullState.columnVisibility,
      columnPinning: fullState.columnPinning,
      sort: fullState.sort,
      filter: fullState.filter,
      rowGroup: fullState.rowGroup,
    });
  });

  it.each([
    ['missing value', null],
    ['broken JSON', '{not-json'],
    [
      'unsupported schema version',
      JSON.stringify({ schema: 99, state: { sort: { sortModel: [] } } }),
    ],
    ['non-object state', JSON.stringify({ schema: 1, state: 'invalid' })],
    [
      'malformed sort model',
      JSON.stringify({
        schema: 1,
        state: { sort: { sortModel: [{ colId: 'rating', sort: 'sideways' }] } },
      }),
    ],
    ['no recognized section', JSON.stringify({ schema: 1, state: { pagination: { page: 2 } } })],
  ])('ignores stored state when %s', (_caseName, raw) => {
    expect(parsePersistedGridState(raw)).toBeUndefined();
  });

  it('accepts a valid partial state', () => {
    const restored = parsePersistedGridState(
      JSON.stringify({
        schema: GRID_STATE_SCHEMA_VERSION,
        state: { columnVisibility: { hiddenColIds: ['rating'] } },
      }),
    );

    expect(restored).toEqual({ columnVisibility: { hiddenColIds: ['rating'] } });
  });

  it('namespaces persistence keys by instance', () => {
    expect(toGridStateStorageKey('client-grid')).toBe('admv:data-grid:client-grid');
    expect(toGridStateStorageKey('server-grid')).not.toBe(toGridStateStorageKey('client-grid'));
  });
});
