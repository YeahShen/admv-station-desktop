import type { AddUploadTaskPayload, UploadTaskFilter } from '@admv-station/shared-types';
import { UploadManager, type UploadTaskEvent } from '../../service/upload/manager';

let unsubscribeTaskEvents: (() => void) | null = null;

/** 把主进程任务变化转发给主窗口，渲染侧的传输抽屉靠它实时更新进度和状态 */
function forwardTaskEvent(event: UploadTaskEvent): void {
  if (event.type !== 'update') return;

  const window = getMainWindow();
  if (!window || window.isDestroyed()) return;

  window.webContents.send(SEND_EVENT.AYNC_UPLOAD_ITEM, event.task);
}

/** 渲染层传来的是不可信输入：只做最小必要校验，非法直接丢弃 */
function isValidAddPayload(value: unknown): value is AddUploadTaskPayload {
  if (typeof value !== 'object' || value === null) return false;

  const payload = value as Partial<AddUploadTaskPayload>;

  return (
    typeof payload.id === 'string' &&
    payload.id.length > 0 &&
    typeof payload.title === 'string' &&
    typeof payload.filePath === 'string' &&
    payload.filePath.length > 0 &&
    typeof payload.size === 'number' &&
    Number.isFinite(payload.size) &&
    payload.size > 0 &&
    typeof payload.createdTime === 'number' &&
    (payload.fileType === undefined || typeof payload.fileType === 'string')
  );
}

export function registerUploadHandler() {
  unsubscribeTaskEvents?.();
  unsubscribeTaskEvents = UploadManager.subscribe(forwardTaskEvent);

  ipcMain.on(ON_EVENT.ADD_UPLOAD_TASK, (_e, payload: unknown) => {
    if (!isValidAddPayload(payload)) {
      console.error('[upload] 非法的上传任务参数:', payload);
      return;
    }

    // status / uploadedChunk / creator 一律由主进程决定，不采信渲染层：
    // 分片边界和进度记录必须和本地实现一致，否则服务端合并会错位
    try {
      UploadManager.addTask({
        ...payload,
        creator: configureAuth().getInfo()?.id ?? '',
        status: 'wait',
        uploadedChunk: '',
        fileType: payload.fileType ?? '',
      });
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);

      console.error(`[upload] 任务 ${payload.id} 入队失败:`, error);

      const window = getMainWindow();
      if (window && !window.isDestroyed()) {
        window.webContents.send(SEND_EVENT.REPORT_UPLOAD_ERROR, {
          taskId: payload.id,
          error,
        });
      }
    }
  });

  ipcMain.handle(HANDLE_EVENT.PAUSE_UPLOAD_TASK, (_e, id: string) => {
    if (typeof id !== 'string') return;

    UploadManager.pauseTask(id);
  });

  ipcMain.handle(HANDLE_EVENT.DELETE_UPLOAD_TASK, (_e, id: string) => {
    if (typeof id !== 'string') return;

    UploadManager.deleteTask(id);
  });

  ipcMain.handle(HANDLE_EVENT.START_UPLOAD_TASK, (_e, id: string) => {
    if (typeof id !== 'string') return undefined;

    return UploadManager.startTask(id);
  });

  ipcMain.handle(HANDLE_EVENT.GET_UPLOAD_TASKS, (_e, type: UploadTaskFilter) => {
    const tasks = UploadManager.getTasks();

    return type === 'finish'
      ? tasks.filter((task) => task.status === 'finish')
      : tasks.filter((task) => task.status !== 'finish');
  });
}
