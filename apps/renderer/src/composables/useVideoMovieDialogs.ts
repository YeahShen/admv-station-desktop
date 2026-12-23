import type { VideoMovieVo } from '~/types/movie';
import {
  deleteVideoMovie,
  fetchVideoMovieDetail,
  getVideoMovieErrorMessage,
} from '~/api/video-movie';

interface MovieDialogCallbacks {
  onDeleted: () => Promise<void>;
}

/** 电影编辑抽屉与删除确认弹窗的页面级交互状态。 */
export function useVideoMovieDialogs(callbacks: MovieDialogCallbacks) {
  const toast = useToast();
  const editOpen = ref(false);
  const editTarget = ref<VideoMovieVo | null>(null);
  const editLoadingId = ref<string | null>(null);
  const deleteOpen = ref(false);
  const deleteTarget = ref<VideoMovieVo | null>(null);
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

      document.querySelector<HTMLElement>('.video-movie-toolbar .av-primary-button')?.focus();
    });
  }

  async function focusAfterListUpdate(): Promise<void> {
    await nextTick();
    if (document.activeElement && document.activeElement !== document.body) return;

    document.querySelector<HTMLElement>('.video-movie-toolbar__keyword input')?.focus();
  }

  function openCreate(): void {
    rememberOverlayTrigger();
    editTarget.value = null;
    editOpen.value = true;
  }

  async function openEdit(row: VideoMovieVo): Promise<void> {
    if (editLoadingId.value) return;

    rememberOverlayTrigger();
    editLoadingId.value = row.id;

    try {
      editTarget.value = await fetchVideoMovieDetail(row.id);
      editOpen.value = true;
    } catch (error: unknown) {
      toast.add({
        title: '加载详情失败',
        description: getVideoMovieErrorMessage(error, '请稍后重试'),
        color: 'error',
      });
    } finally {
      editLoadingId.value = null;
    }
  }

  function openDelete(row: VideoMovieVo): void {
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
      await deleteVideoMovie(target.id);
      deleteOpen.value = false;
      deleteTarget.value = null;
      toast.add({ title: '已删除', description: target.title, color: 'success' });
      await callbacks.onDeleted();
      await focusAfterListUpdate();
    } catch (error: unknown) {
      if (deleteTarget.value?.id === target.id) {
        deleteError.value = getVideoMovieErrorMessage(error, '删除失败，请稍后重试');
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

  watch(editOpen, (isOpen) => {
    if (!isOpen) restoreOverlayFocus();
  });

  return {
    editOpen,
    editTarget,
    editLoadingId,
    deleteOpen,
    deleteTarget,
    deletePending,
    deleteError,
    openCreate,
    openEdit,
    openDelete,
    confirmDelete,
    focusAfterListUpdate,
  };
}
