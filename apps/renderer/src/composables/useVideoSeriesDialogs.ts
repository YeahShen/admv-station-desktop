import type { VideoSeriesVo } from '~/types/series';
import { deleteVideoSeries, getVideoSeriesErrorMessage } from '~/api/video-series';

interface SeriesDialogCallbacks {
  onDeleted: () => Promise<void>;
}

/** 剧集删除确认弹窗的页面级交互状态。 */
export function useVideoSeriesDialogs(callbacks: SeriesDialogCallbacks) {
  const toast = useToast();
  const deleteOpen = ref(false);
  const deleteTarget = ref<VideoSeriesVo | null>(null);
  const deletePending = ref(false);
  const deleteError = ref('');

  let overlayTrigger: HTMLElement | null = null;

  function rememberOverlayTrigger(): void {
    const activeElement = document.activeElement;
    overlayTrigger = activeElement instanceof HTMLElement ? activeElement : null;
  }

  function restoreOverlayFocus(): void {
    const trigger = overlayTrigger;
    overlayTrigger = null;
    if (!trigger) return;

    void nextTick(() => {
      if (trigger.isConnected) {
        trigger.focus();
        return;
      }

      document.querySelector<HTMLElement>('.video-series-toolbar .av-primary-button')?.focus();
    });
  }

  async function focusAfterListUpdate(): Promise<void> {
    await nextTick();
    if (document.activeElement && document.activeElement !== document.body) return;

    document.querySelector<HTMLElement>('.video-series-toolbar__keyword input')?.focus();
  }

  function openDelete(row: VideoSeriesVo): void {
    rememberOverlayTrigger();
    deleteTarget.value = row;
    deleteError.value = '';
    deleteOpen.value = true;
  }

  async function confirmDelete(): Promise<void> {
    const target = deleteTarget.value;
    if (!target || deletePending.value) return;

    deletePending.value = true;
    deleteError.value = '';

    try {
      await deleteVideoSeries(target.id);
      deleteOpen.value = false;
      deleteTarget.value = null;
      toast.add({ title: '已删除', description: target.title, color: 'success' });
      await callbacks.onDeleted();
      await focusAfterListUpdate();
    } catch (error: unknown) {
      if (deleteTarget.value?.id === target.id) {
        deleteError.value = getVideoSeriesErrorMessage(error, '删除失败，请稍后重试');
      }
    } finally {
      deletePending.value = false;
    }
  }

  watch(deleteOpen, (isOpen) => {
    if (isOpen) return;
    deleteError.value = '';
    deleteTarget.value = null;
    restoreOverlayFocus();
  });

  return {
    deleteOpen,
    deleteTarget,
    deletePending,
    deleteError,
    openDelete,
    confirmDelete,
    focusAfterListUpdate,
  };
}
