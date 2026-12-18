import log from 'electron-log';
import { isUploadStatus, type UploadTaskOptions } from '@admv-station/shared-types';
import { getAppConfig } from '../app-config';
import {
  deleteTask as deleteTaskRecord,
  getUploadTask,
  insertTask,
  updateTask as updateTaskRecord,
} from './record';
import { Task } from './task';

/** 上传任务变化事件，供 IPC / 渲染进程等订阅方转发 */
export type UploadTaskEvent =
  { type: 'update'; task: UploadTaskOptions } | { type: 'remove'; id: string };

export type UploadTaskListener = (event: UploadTaskEvent) => void;

const tasks = new Map<string, Task>();
const listeners = new Set<UploadTaskListener>();

let initialized = false;
let initPromise: Promise<void> | null = null;
let pumpScheduled = false;

function getMaxConcurrentUploads(): number {
  try {
    const count = getAppConfig('uploadHugeFile.sameTimeUploadCount');
    return Number.isInteger(count) && count > 0 ? count : 1;
  } catch (error) {
    log.warn('[upload] 读取上传并发配置失败，按 1 并发处理：', error);
    return 1;
  }
}

function getUploadingCount(): number {
  let count = 0;

  for (const task of tasks.values()) {
    if (task.status === 'uploading') count += 1;
  }

  return count;
}

/** 按配置并发数启动排队中的任务；只有 wait 状态的任务会被拉起 */
function pumpTasks(): void {
  if (!initialized) return;

  const limit = getMaxConcurrentUploads();
  let uploading = getUploadingCount();

  for (const task of tasks.values()) {
    if (uploading >= limit) return;
    if (task.status !== 'wait') continue;

    task.start();
    if (task.getOption().status === 'uploading') uploading += 1;
  }
}

/** 合并同一轮事件里的多次调度请求，避免在状态回调中递归启动任务 */
function schedulePump(): void {
  if (!initialized || pumpScheduled) return;

  pumpScheduled = true;
  queueMicrotask(() => {
    pumpScheduled = false;
    pumpTasks();
  });
}

function subscribe(listener: UploadTaskListener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function emit(event: UploadTaskEvent): void {
  for (const listener of [...listeners]) {
    try {
      listener(event);
    } catch (error) {
      log.warn('[upload] 任务事件监听器执行失败：', error);
    }
  }
}

function emitTaskUpdate(task: Task): void {
  emit({ type: 'update', task: task.getOption() });
}

function persistTaskState(task: Task): void {
  const option = task.getOption();

  updateTaskRecord(task.id, {
    status: option.status,
    uploadedChunk: option.uploadedChunk,
    finishTime: option.finishTime,
  });
}

function attachTaskEvents(task: Task): void {
  // 每个分片成功后落库，重启后仍能跳过已完成分片；只写分片字段，避免旧状态覆盖实时状态
  task.on('record', () => {
    updateTaskRecord(task.id, {
      uploadedChunk: task.getOption().uploadedChunk,
    });
  });

  task.on('status', (option) => {
    updateTaskRecord(task.id, {
      status: option.status,
      uploadedChunk: option.uploadedChunk,
      finishTime: option.finishTime,
    });
    emit({ type: 'update', task: option });
    schedulePump();
  });

  task.on('finish', () => {
    const option = task.getOption();

    updateTaskRecord(task.id, {
      status: 'finish',
      finishTime: option.finishTime,
      uploadedChunk: '',
    });

    // finish 回调返回后 Task 才会清空 uploadedChunk，延后到微任务再广播最终状态
    queueMicrotask(() => {
      if (tasks.get(task.id) === task) emitTaskUpdate(task);
    });
    schedulePump();
  });

  task.on('error', (message) => {
    log.warn(`[upload] 任务 ${task.id} 上传失败：${message}`);
    persistTaskState(task);
    emitTaskUpdate(task);
    schedulePump();
  });
}

function registerTask(options: UploadTaskOptions): Task {
  const task = new Task(options);
  attachTaskEvents(task);
  tasks.set(task.id, task);

  return task;
}

/**
 * 加载数据库中未删除的任务并绑定事件。
 * 上次进程退出时处于 uploading / wait 的任务会重新排入队列，由并发调度继续上传；
 * finish 保持完成态，checkChunk / merge 等交给重连后的服务端状态校正处理。
 */
async function loadTasks(): Promise<void> {
  const records = await getUploadTask();

  for (const options of records) {
    if (tasks.has(options.id)) continue;

    const task = registerTask(options);
    task.init();

    if (task.status === 'uploading' || task.status === 'wait') {
      task.status = 'wait';
    }
  }

  initialized = true;
  schedulePump();
}

async function init(): Promise<void> {
  if (initPromise) return initPromise;

  initPromise = loadTasks().catch((error: unknown) => {
    initPromise = null;
    throw error;
  });

  return initPromise;
}

function addTask(options: UploadTaskOptions): UploadTaskOptions {
  const existing = tasks.get(options.id);
  if (existing) {
    existing.destroy();
    tasks.delete(options.id);
  }

  insertTask(options);

  const task = registerTask(options);
  task.init();

  // 新建任务即便以 uploading / wait 传入，也要先进入队列由调度器统一启动
  if (task.status === 'uploading' || task.status === 'wait') {
    task.status = 'wait';
  }

  const option = task.getOption();
  emit({ type: 'update', task: option });
  schedulePump();

  return option;
}

function startTask(id: string): void {
  const task = tasks.get(id);
  if (!task) return;

  // finish 是终点；uploading 时调度器已在运行，重复点击不能重置上传
  if (task.status === 'finish' || task.status === 'uploading') return;

  if (task.status === 'wait') {
    schedulePump();
    return;
  }

  task.status = 'wait';
  persistTaskState(task);
  emitTaskUpdate(task);
  schedulePump();
}

/** 错误 / 暂停任务重新开始上传 */
function retryTask(id: string): void {
  startTask(id);
}

function pauseTask(id: string): void {
  const task = tasks.get(id);
  if (!task) return;

  const pausable =
    task.status === 'uploading' ||
    task.status === 'wait' ||
    task.status === 'checkChunk' ||
    task.status === 'merge';

  if (!pausable) return;

  task.pause();
  persistTaskState(task);
  emitTaskUpdate(task);
  schedulePump();
}

function deleteTask(id: string): void {
  const task = tasks.get(id);
  if (!task) return;

  tasks.delete(id);
  task.destroy();
  deleteTaskRecord(id);
  emit({ type: 'remove', id });
  schedulePump();
}

function getTasks(): UploadTaskOptions[] {
  return [...tasks.values()].map((task) => task.getOption());
}

function getTask(id: string): UploadTaskOptions | undefined {
  return tasks.get(id)?.getOption();
}

/**
 * 处理 STOMP 上传状态推送。
 * 推送内容不可信：这里的 id / status / rate 都来自 unknown，非法值直接丢弃。
 */
function syncTask(id: unknown, status: unknown, rate?: unknown): void {
  if (typeof id !== 'string' || !isUploadStatus(status)) return;

  const task = tasks.get(id);
  if (!task) return;

  const normalizedRate = typeof rate === 'number' && Number.isFinite(rate) ? rate : undefined;

  task.syncStatus(status, normalizedRate);
  schedulePump();
}

/**
 * 重连后向服务端校正任务状态，补回断线期间错过的 finish / error。
 * 单个任务失败只记日志，不影响其他任务的校正。
 */
async function refreshServerSideTasks(): Promise<void> {
  if (!initialized) return;

  const candidates = [...tasks.values()].filter((task) => task.status !== 'finish');

  await Promise.all(
    candidates.map(async (task) => {
      try {
        await task.reconcileStatus();
      } catch (error) {
        log.warn(`[upload] 校正任务 ${task.id} 服务端状态失败：`, error);
      }
    }),
  );

  schedulePump();
}

export const UploadManager = {
  init,
  addTask,
  startTask,
  retryTask,
  pauseTask,
  deleteTask,
  getTasks,
  getTask,
  syncTask,
  refreshServerSideTasks,
  subscribe,
};
