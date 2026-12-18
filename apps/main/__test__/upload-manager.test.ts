import fs from 'node:fs';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UploadTaskOptions } from '@admv-station/shared-types';
import type { UploadTaskEvent } from '../src/service/upload/manager';

const mocks = vi.hoisted(() => ({
  fileChunk: vi.fn(),
  getAppConfig: vi.fn(),
  logWarn: vi.fn(),
  getUploadTask: vi.fn(),
  insertTask: vi.fn(),
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  api: {
    uploadChunk: vi.fn(),
    checkChunk: vi.fn(),
    nextStep: vi.fn(),
    fetchStatus: vi.fn(),
  },
}));

vi.mock('electron-log', () => ({
  default: { warn: mocks.logWarn, info: vi.fn(), error: vi.fn() },
}));

vi.mock('../src/app-config', () => ({
  getAppConfig: mocks.getAppConfig,
}));

vi.mock('../src/utils/constants', () => ({
  UPLOAD_CHUNK_SIZE: 4,
  BASE_URL_PATH: 'http://localhost/',
}));

vi.mock('../src/utils/file', () => ({
  fileChunk: mocks.fileChunk,
}));

vi.mock('../src/service/upload/api', () => ({
  getDefaultUploadApi: () => mocks.api,
}));

vi.mock('../src/service/upload/record', () => ({
  getUploadTask: mocks.getUploadTask,
  insertTask: mocks.insertTask,
  updateTask: mocks.updateTask,
  deleteTask: mocks.deleteTask,
}));

class FakeChunkStream extends Readable {
  override _read(): void {
    this.push(null);
  }

  close(): void {}
}

function createOptions(overrides: Partial<UploadTaskOptions> = {}): UploadTaskOptions {
  return {
    id: 'task-1',
    title: 'demo.txt',
    filePath: 'C:/upload/demo.txt',
    size: 12,
    createdTime: 1_700_000_000_000,
    status: 'pause',
    uploadedChunk: '',
    fileType: 'txt',
    creator: 'user-1',
    ...overrides,
  };
}

function givenFile(totalChunk: number): void {
  mocks.fileChunk.mockReturnValue({
    totalChunk,
    getChunk: vi.fn(() => new FakeChunkStream()),
  });
}

function createDeferred<T>() {
  let resolve: (value: T) => void = () => {};
  const promise = new Promise<T>((res) => {
    resolve = res;
  });

  return { promise, resolve };
}

async function loadManager() {
  const { UploadManager } = await import('../src/service/upload/manager');
  return UploadManager;
}

beforeEach(() => {
  vi.resetModules();
  vi.useFakeTimers();
  vi.spyOn(fs, 'existsSync').mockReturnValue(true);

  mocks.fileChunk.mockReset();
  mocks.getAppConfig.mockReset().mockReturnValue(3);
  mocks.logWarn.mockReset();
  mocks.getUploadTask.mockReset().mockResolvedValue([]);
  mocks.insertTask.mockReset();
  mocks.updateTask.mockReset();
  mocks.deleteTask.mockReset();
  mocks.api.uploadChunk.mockReset().mockResolvedValue(undefined);
  mocks.api.checkChunk.mockReset().mockResolvedValue({ loseChunk: [] });
  mocks.api.nextStep.mockReset().mockResolvedValue(undefined);
  mocks.api.fetchStatus.mockReset().mockRejectedValue(new Error('unexpected fetchStatus'));

  givenFile(1);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('init', () => {
  it('加载数据库任务并重新排队中断的 uploading / wait 任务', async () => {
    mocks.getAppConfig.mockReturnValue(1);
    mocks.getUploadTask.mockResolvedValue([
      createOptions({ id: 'task-a', status: 'uploading', uploadedChunk: '1' }),
      createOptions({ id: 'task-b', status: 'wait' }),
      createOptions({ id: 'task-c', status: 'pause' }),
      createOptions({ id: 'task-d', status: 'finish', uploadedChunk: '1' }),
    ]);
    givenFile(2);
    mocks.api.uploadChunk.mockReturnValue(createDeferred<void>().promise);

    const manager = await loadManager();
    await manager.init();
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.getTasks()).toHaveLength(4);
    expect(manager.getTask('task-a')?.status).toBe('uploading');
    expect(manager.getTask('task-b')?.status).toBe('wait');
    expect(manager.getTask('task-c')?.status).toBe('pause');
    expect(manager.getTask('task-d')?.status).toBe('finish');
  });
});

describe('任务操作', () => {
  it('addTask 写入记录并广播更新', async () => {
    const manager = await loadManager();
    await manager.init();
    const events: UploadTaskEvent[] = [];
    manager.subscribe((event) => events.push(event));

    const option = manager.addTask(createOptions({ id: 'task-a', status: 'pause' }));

    expect(mocks.insertTask).toHaveBeenCalledWith(expect.objectContaining({ id: 'task-a' }));
    expect(option.status).toBe('pause');
    expect(manager.getTask('task-a')).toMatchObject({ id: 'task-a', status: 'pause' });
    expect(events.some((event) => event.type === 'update' && event.task.id === 'task-a')).toBe(
      true,
    );
  });

  it('按配置限制同时上传的任务数，暂停后自动拉起等待任务', async () => {
    mocks.getAppConfig.mockReturnValue(1);
    mocks.api.uploadChunk.mockReturnValue(createDeferred<void>().promise);
    const manager = await loadManager();
    await manager.init();

    manager.addTask(createOptions({ id: 'task-a', status: 'pause' }));
    manager.addTask(createOptions({ id: 'task-b', status: 'pause' }));
    manager.startTask('task-a');
    manager.startTask('task-b');
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.getTask('task-a')?.status).toBe('uploading');
    expect(manager.getTask('task-b')?.status).toBe('wait');

    manager.pauseTask('task-a');
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.getTask('task-a')?.status).toBe('pause');
    expect(manager.getTask('task-b')?.status).toBe('uploading');
  });

  it('pauseTask 把 pause 状态落库并广播', async () => {
    const manager = await loadManager();
    await manager.init();
    const events: UploadTaskEvent[] = [];
    manager.subscribe((event) => events.push(event));
    manager.addTask(createOptions({ id: 'task-a', status: 'pause' }));
    manager.startTask('task-a');
    await vi.advanceTimersByTimeAsync(0);

    manager.pauseTask('task-a');

    expect(manager.getTask('task-a')?.status).toBe('pause');
    expect(mocks.updateTask).toHaveBeenLastCalledWith(
      'task-a',
      expect.objectContaining({ status: 'pause', uploadedChunk: '' }),
    );
    expect(events.some((event) => event.type === 'update' && event.task.status === 'pause')).toBe(
      true,
    );
  });

  it('deleteTask 销毁任务、软删除记录并拉起后续队列任务', async () => {
    mocks.getAppConfig.mockReturnValue(1);
    mocks.getUploadTask.mockResolvedValue([
      createOptions({ id: 'task-a', status: 'uploading' }),
      createOptions({ id: 'task-b', status: 'wait' }),
    ]);
    mocks.api.uploadChunk.mockReturnValue(createDeferred<void>().promise);
    const manager = await loadManager();
    const removed: string[] = [];
    manager.subscribe((event) => {
      if (event.type === 'remove') removed.push(event.id);
    });
    await manager.init();
    await vi.advanceTimersByTimeAsync(0);

    manager.deleteTask('task-a');
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.getTask('task-a')).toBeUndefined();
    expect(mocks.deleteTask).toHaveBeenCalledWith('task-a');
    expect(removed).toEqual(['task-a']);
    expect(manager.getTask('task-b')?.status).toBe('uploading');
  });
});

describe('持久化与状态同步', () => {
  it('分片成功后持久化 uploadedChunk，完成后按 finish 落库并广播', async () => {
    givenFile(1);
    const manager = await loadManager();
    await manager.init();
    const events: UploadTaskEvent[] = [];
    manager.subscribe((event) => events.push(event));
    manager.addTask(createOptions({ id: 'task-a', status: 'pause' }));

    manager.startTask('task-a');
    await vi.advanceTimersByTimeAsync(300);

    expect(mocks.updateTask).toHaveBeenCalledWith('task-a', { uploadedChunk: '1' });
    expect(manager.getTask('task-a')?.status).toBe('merge');

    manager.syncTask('task-a', 'finish');
    await vi.advanceTimersByTimeAsync(0);

    expect(manager.getTask('task-a')?.status).toBe('finish');
    expect(mocks.updateTask).toHaveBeenLastCalledWith(
      'task-a',
      expect.objectContaining({
        status: 'finish',
        uploadedChunk: '',
        finishTime: expect.any(Number),
      }),
    );
    expect(events.some((event) => event.type === 'update' && event.task.status === 'finish')).toBe(
      true,
    );
  });

  it('syncTask 只接受合法的状态和 rate', async () => {
    mocks.getUploadTask.mockResolvedValue([createOptions({ id: 'task-a', status: 'pause' })]);
    const manager = await loadManager();
    await manager.init();

    manager.syncTask('task-a', 'merge', 0.5);
    expect(manager.getTask('task-a')).toMatchObject({ status: 'merge', progressRate: 0.5 });

    manager.syncTask('task-a', 'not-a-status', 0.9);
    manager.syncTask('missing', 'merge', 0.5);
    manager.syncTask('task-a', 'merge', 150);
    expect(manager.getTask('task-a')?.progressRate).toBe(1);

    manager.syncTask('task-a', 'merge', -1);
    expect(manager.getTask('task-a')?.progressRate).toBe(0);

    manager.syncTask('task-a', 'merge', '0.5');
    expect(manager.getTask('task-a')?.progressRate).toBe(0);
  });

  it('refreshServerSideTasks 并发校正非完成任务，单个失败不影响其他任务', async () => {
    mocks.getUploadTask.mockResolvedValue([
      createOptions({ id: 'task-a', status: 'merge' }),
      createOptions({ id: 'task-b', status: 'finish' }),
      createOptions({ id: 'task-c', status: 'merge' }),
    ]);
    mocks.api.fetchStatus.mockImplementation((id: string) => {
      if (id === 'task-a') return Promise.resolve('uploading');
      return Promise.reject(new Error('network down'));
    });
    const manager = await loadManager();
    await manager.init();

    await manager.refreshServerSideTasks();

    expect(manager.getTask('task-a')?.status).toBe('error');
    expect(manager.getTask('task-b')?.status).toBe('finish');
    expect(manager.getTask('task-c')?.status).toBe('merge');
    expect(mocks.api.fetchStatus).toHaveBeenCalledTimes(2);
    expect(mocks.logWarn).toHaveBeenCalled();
  });
});
