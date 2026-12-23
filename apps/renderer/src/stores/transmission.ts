import {
  HANDLE_EVENT,
  SEND_EVENT,
  type UploadTaskFilter,
  type UploadTaskOptions,
} from '@admv-station/shared-types';

export const useTransmissionStore = defineStore('transmissionStore', () => {
  const uploadTasks = reactive(new Map<string, UploadTaskOptions>());
  const finishTasks = reactive(new Map<string, UploadTaskOptions>());
  const openDrawer = ref(false);
  // 快照还没回来时两份列表都是空的，界面要靠这两个状态区分「加载中 / 读取失败」和「真的没有任务」
  const loading = ref(false);
  const loadError = ref('');

  function applyTask(task: UploadTaskOptions) {
    if (task.status === 'finish') {
      finishTasks.set(task.id, task);
      uploadTasks.delete(task.id);
      return;
    }

    uploadTasks.set(task.id, task);
    finishTasks.delete(task.id);
  }

  function removeTask(id: string) {
    uploadTasks.delete(id);
    finishTasks.delete(id);
  }

  function requireElectronApi() {
    if (!import.meta.client || !window.electronAPI) {
      throw new Error('当前环境不支持上传任务操作');
    }

    return window.electronAPI;
  }

  async function loadTasks(filter: UploadTaskFilter) {
    const tasks = await requireElectronApi().invoke<UploadTaskOptions[]>(
      HANDLE_EVENT.GET_UPLOAD_TASKS,
      filter,
    );

    tasks.forEach((task) => {
      applyTask(task);
    });
  }

  /**
   * 同时拉两份快照，给抽屉的刷新按钮和「打开抽屉」用。
   *
   * 失败只把原因挂到 loadError 上，**不清空已有列表**：推送过来的任务照样是有效的，
   * 因为一次快照失败就把界面清空，只会让用户以为任务都没了。
   */
  async function refresh() {
    if (loading.value) return;

    loading.value = true;
    loadError.value = '';

    try {
      await Promise.all([loadTasks('unfinished'), loadTasks('finish')]);
    } catch (error) {
      console.error('[transmission] 获取上传任务失败:', error);
      loadError.value = error instanceof Error ? error.message : '读取上传任务失败';
    } finally {
      loading.value = false;
    }
  }

  async function pauseTask(id: string) {
    await requireElectronApi().invoke(HANDLE_EVENT.PAUSE_UPLOAD_TASK, id);
  }

  async function startTask(id: string) {
    await requireElectronApi().invoke(HANDLE_EVENT.START_UPLOAD_TASK, id);
  }

  async function deleteTask(id: string) {
    await requireElectronApi().invoke(HANDLE_EVENT.DELETE_UPLOAD_TASK, id);
    removeTask(id);
  }

  function setDrawerOpen(next: boolean) {
    openDrawer.value = next;
  }

  if (import.meta.client && window.electronAPI) {
    const off = window.electronAPI.on<UploadTaskOptions>(SEND_EVENT.AYNC_UPLOAD_ITEM, (task) => {
      applyTask(task);
    });

    onScopeDispose(off);

    void refresh();
  }

  const uploadList = computed(() =>
    [...uploadTasks.values()].sort((left, right) => right.createdTime - left.createdTime),
  );
  const finishList = computed(() =>
    [...finishTasks.values()].sort(
      (left, right) =>
        (right.finishTime ?? right.createdTime) - (left.finishTime ?? left.createdTime),
    ),
  );
  const totalCount = computed(() => uploadList.value.length + finishList.value.length);
  const isUploading = computed(() => uploadList.value.some((item) => item.status === 'uploading'));

  return {
    uploadList,
    finishList,
    totalCount,
    isUploading,
    loading,
    loadError,
    refresh,
    pauseTask,
    startTask,
    deleteTask,
    removeTask,
    openDrawer,
    setDrawerOpen,
  };
});
