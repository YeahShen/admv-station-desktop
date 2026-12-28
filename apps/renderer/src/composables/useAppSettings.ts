import type { SetAbleAppConfigFlatten, SetAbleAppConfigKeys } from '@admv-station/shared-types';
import { HANDLE_EVENT, ON_EVENT } from '@admv-station/shared-types';
import type { Ref } from 'vue';

export interface AppSetting<T> {
  /** 主进程里保存的值；首次读取完成前为 undefined */
  value: Ref<T | undefined>;
  loading: Ref<boolean>;
  /** 读取失败原因；读取成功时为空字符串 */
  error: Ref<string>;
  reload: () => Promise<void>;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return '读取设置失败';
}

/**
 * 读取并自动保存一项应用设置。
 *
 * 首次调用会从主进程异步读取；读取完成前 value 为 undefined，调用方应暂不渲染或禁用控件，
 * 避免把占位值写回覆盖真实配置。之后的修改会直接通过 IPC 写回主进程。
 */
export function useAppSettings<T extends SetAbleAppConfigKeys>(
  key: T,
): AppSetting<SetAbleAppConfigFlatten[T]> {
  const value = ref<SetAbleAppConfigFlatten[T]>();
  const loading = ref(false);
  const error = ref('');

  let requestId = 0;
  // 回填主进程读到的值时暂停自动保存，避免把刚读到的值原样再写回一次
  let hydrating = false;

  async function reload(): Promise<void> {
    if (!import.meta.client) return;

    const id = ++requestId;
    loading.value = true;
    error.value = '';

    try {
      const result: SetAbleAppConfigFlatten[T] | undefined = await window.electronAPI.invoke<
        SetAbleAppConfigFlatten[T]
      >(HANDLE_EVENT.GET_RUNTIME_CONFIG, key);
      if (id !== requestId) return;

      if (result === undefined) {
        error.value = '没有找到这项设置';
        return;
      }

      hydrating = true;
      value.value = result;
      hydrating = false;
    } catch (err: unknown) {
      if (id !== requestId) return;
      error.value = getErrorMessage(err);
    } finally {
      if (id === requestId) loading.value = false;
    }
  }

  if (import.meta.client) {
    watch(
      value,
      (next) => {
        if (hydrating || next === undefined) return;
        // ref 会把对象包成响应式 Proxy，IPC 的结构化克隆不认识它，发送前先还原成原始对象。
        window.electronAPI.send(ON_EVENT.SET_RUNTIME_CONFIG, key, toRaw(next));
      },
      { deep: true, flush: 'sync' },
    );

    void reload();
  }

  return { value, loading, error, reload };
}
