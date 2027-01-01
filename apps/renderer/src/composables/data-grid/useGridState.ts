import type { GridApi, GridPreDestroyedEvent, GridState } from 'ag-grid-community';
import type { Ref } from 'vue';
import { watch } from 'vue';
import {
  GRID_STATE_SAVE_DEBOUNCE_MS,
  parsePersistedGridState,
  serializeGridState,
  toGridStateStorageKey,
  type PersistedGridState,
} from '~/utils/data-grid/gridState';

/**
 * 每个实例只监听一个 GridApi。通过 AG Grid Grid State API 恢复状态，
 * 状态变化经防抖后写入 localStorage；gridPreDestroyed 时同步落盘最后一次状态。
 */
export function useGridState<TData>(
  api: Ref<GridApi<TData> | undefined>,
  persistenceKey?: string,
): void {
  if (!import.meta.client || !persistenceKey) return;

  const storage = getLocalStorage();
  if (!storage) return;
  const activeStorage: Storage = storage;

  const storageKey = toGridStateStorageKey(persistenceKey);
  const storedState = readStoredState(activeStorage, storageKey);

  watch(
    api,
    (currentApi, _previousApi, onCleanup) => {
      if (!currentApi || currentApi.isDestroyed()) return;
      bindGridStatePersistence(currentApi, activeStorage, storageKey, storedState, onCleanup);
    },
    { flush: 'sync' },
  );
}

function bindGridStatePersistence<TData>(
  api: GridApi<TData>,
  storage: Storage,
  storageKey: string,
  storedState: PersistedGridState | undefined,
  onCleanup: (cleanup: () => void) => void,
): void {
  if (storedState) {
    try {
      api.setState(storedState);
    } catch (error) {
      console.warn('恢复表格状态失败，将使用默认布局。', error);
      removeStoredState(storage, storageKey);
    }
  }

  let lastSerialized = serializeGridState(api.getState());
  let saveTimer: ReturnType<typeof setTimeout> | undefined;

  function save(state: GridState): void {
    const serialized = serializeGridState(state);
    if (serialized === lastSerialized) return;

    try {
      storage.setItem(storageKey, serialized);
      lastSerialized = serialized;
    } catch (error) {
      console.warn('保存表格状态失败。', error);
    }
  }

  function flushSave(state?: GridState): void {
    if (saveTimer !== undefined) {
      clearTimeout(saveTimer);
      saveTimer = undefined;
    }
    if (state) save(state);
    else if (!api.isDestroyed()) save(api.getState());
  }

  function handleStateUpdated(): void {
    if (saveTimer !== undefined) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = undefined;
      if (!api.isDestroyed()) save(api.getState());
    }, GRID_STATE_SAVE_DEBOUNCE_MS);
  }

  function handleGridPreDestroyed(event: GridPreDestroyedEvent<TData>): void {
    flushSave(event.state);
  }

  api.addEventListener('stateUpdated', handleStateUpdated);
  api.addEventListener('gridPreDestroyed', handleGridPreDestroyed);

  onCleanup(() => {
    flushSave();
    api.removeEventListener('stateUpdated', handleStateUpdated);
    api.removeEventListener('gridPreDestroyed', handleGridPreDestroyed);
  });
}

function getLocalStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch (error) {
    console.warn('无法访问本地表格状态存储。', error);
    return undefined;
  }
}

function readStoredState(storage: Storage, storageKey: string): PersistedGridState | undefined {
  const raw = storage.getItem(storageKey);
  if (raw === null) return undefined;

  const state = parsePersistedGridState(raw);
  if (!state) {
    removeStoredState(storage, storageKey);
    console.warn('已忽略无效或过期的表格状态偏好。');
  }
  return state;
}

function removeStoredState(storage: Storage, storageKey: string): void {
  try {
    storage.removeItem(storageKey);
  } catch (error) {
    console.warn('清理无效的表格状态失败。', error);
  }
}
