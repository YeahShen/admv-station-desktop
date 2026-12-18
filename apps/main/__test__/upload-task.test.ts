import fs from 'node:fs';
import { Readable } from 'node:stream';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { UploadStatus, UploadTaskOptions } from '@admv-station/shared-types';
import type { UploadApi } from '../src/service/upload/api';

const mocks = vi.hoisted(() => ({
  fileChunk: vi.fn(),
}));

vi.mock('../src/utils/file', () => ({
  fileChunk: mocks.fileChunk,
}));

vi.mock('../src/utils/constants', () => ({
  UPLOAD_CHUNK_SIZE: 4,
  BASE_URL_PATH: 'http://localhost/',
}));

import { Task } from '../src/service/upload/task';

class FakeChunkStream extends Readable {
  override _read(): void {
    this.push(null);
  }

  close(): void {}
}

const activeTasks: Task[] = [];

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

function createApi() {
  return {
    uploadChunk: vi.fn<UploadApi['uploadChunk']>().mockResolvedValue(undefined),
    checkChunk: vi.fn<UploadApi['checkChunk']>().mockResolvedValue({ loseChunk: [] }),
    nextStep: vi.fn<UploadApi['nextStep']>().mockResolvedValue(undefined),
    fetchStatus: vi
      .fn<UploadApi['fetchStatus']>()
      .mockRejectedValue(new Error('unexpected fetchStatus')),
  };
}

function setupTask(overrides: Partial<UploadTaskOptions> = {}, api = createApi()) {
  const task = new Task(createOptions(overrides), api);
  activeTasks.push(task);
  return { task, api };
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

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(fs, 'existsSync').mockReturnValue(true);
  mocks.fileChunk.mockReset();
  givenFile(1);
});

afterEach(() => {
  for (const task of activeTasks.splice(0)) {
    task.destroy();
  }

  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('状态上报与完成', () => {
  it('状态变化在 100ms 防抖后上报最新任务选项', async () => {
    const { task } = setupTask();
    const statusSpy = vi.fn();
    task.on('status', statusSpy);

    task.status = 'wait';

    expect(statusSpy).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(100);

    expect(statusSpy).toHaveBeenCalledTimes(1);
    expect(statusSpy).toHaveBeenCalledWith(task.getOption());
  });

  it('进入 finish 时写入完成时间、进度为 1 并清空分片，重复推送只触发一次', () => {
    vi.setSystemTime(new Date('2026-01-02T03:04:05.000Z'));
    const { task } = setupTask({ uploadedChunk: '1,2' });
    const finishSpy = vi.fn();
    task.on('finish', finishSpy);

    task.status = 'finish';

    expect(task.status).toBe('finish');
    expect(task.getOption()).toMatchObject({
      status: 'finish',
      progressRate: 1,
      uploadedChunk: '',
      finishTime: Date.now(),
    });
    expect(finishSpy).toHaveBeenCalledTimes(1);

    task.status = 'finish';

    expect(finishSpy).toHaveBeenCalledTimes(1);
  });

  it('finish 回调抛错时仍清空分片', () => {
    const { task } = setupTask({ uploadedChunk: '1' });
    task.on('finish', () => {
      throw new Error('listener failed');
    });

    expect(() => {
      task.status = 'finish';
    }).toThrow('listener failed');

    expect(task.status).toBe('finish');
    expect(task.getOption().uploadedChunk).toBe('');
  });
});

describe('init', () => {
  it('已完成任务不检查源文件且进度保持 1', () => {
    const { task } = setupTask({ status: 'finish' });
    vi.mocked(fs.existsSync).mockReturnValue(false);

    task.init();

    expect(fs.existsSync).not.toHaveBeenCalled();
    expect(task.getOption().progressRate).toBe(1);
  });

  it('源文件不存在时置错并通知 error 事件', () => {
    const { task } = setupTask();
    const errorSpy = vi.fn();
    task.on('error', errorSpy);
    vi.mocked(fs.existsSync).mockReturnValue(false);

    task.init();

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('原文件不存在！');
  });

  it('文件内容为空时置错', () => {
    givenFile(0);
    const { task } = setupTask();
    const errorSpy = vi.fn();
    task.on('error', errorSpy);

    task.init();

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('文件内容为空，无法上传');
  });

  it('过滤非法与越界的已上传分片并按剩余分片计算进度', () => {
    givenFile(4);
    const { task } = setupTask({ uploadedChunk: '1,2,3,1.5,-2,abc,10' });

    task.init();

    expect(task.getOption().uploadedChunk).toBe('1,2,3');
    expect(task.getOption().progressRate).toBe(0.75);
  });
});

describe('start 与分片上传', () => {
  it('只上传未完成分片，全部成功后校验分片并进入 merge', async () => {
    givenFile(3);
    const { task, api } = setupTask({ uploadedChunk: '2' });

    task.start();
    await vi.advanceTimersByTimeAsync(300);

    expect(api.uploadChunk).toHaveBeenCalledTimes(2);
    const uploadedIndexes = api.uploadChunk.mock.calls
      .map(([request]) => request.index)
      .sort((a, b) => a - b);
    expect(uploadedIndexes).toEqual([1, 3]);
    expect(api.uploadChunk.mock.calls.map(([request]) => request.id)).toEqual(['task-1', 'task-1']);

    expect(api.checkChunk).toHaveBeenCalledTimes(1);
    expect(api.checkChunk.mock.calls[0]?.[0]).toBe('task-1');
    expect(api.nextStep).toHaveBeenCalledTimes(1);
    expect(api.nextStep.mock.calls[0]?.[0]).toBe('task-1');

    expect(task.status).toBe('merge');
    expect(task.getOption().progressRate).toBe(1);
    expect(task.getOption().uploadedChunk.split(',').sort()).toEqual(['1', '2', '3']);
  });

  it('check-chunk 报告缺片时置错且不调用 next-step', async () => {
    givenFile(1);
    const { task, api } = setupTask();
    api.checkChunk.mockResolvedValue({ loseChunk: [1] });
    const errorSpy = vi.fn();
    task.on('error', errorSpy);

    task.start();
    await vi.advanceTimersByTimeAsync(300);

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('上传失败！');
    expect(api.nextStep).not.toHaveBeenCalled();
  });

  it('check-chunk 请求失败时置错且不调用 next-step', async () => {
    givenFile(1);
    const { task, api } = setupTask();
    api.checkChunk.mockRejectedValue(new Error('校验分片失败：服务端返回格式异常'));
    const errorSpy = vi.fn();
    task.on('error', errorSpy);

    task.start();
    await vi.advanceTimersByTimeAsync(300);

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('校验分片失败：服务端返回格式异常');
    expect(api.nextStep).not.toHaveBeenCalled();
  });

  it('已处于 uploading 时重复调用 start 不会重复发起分片请求', async () => {
    givenFile(2);
    const { task, api } = setupTask();
    api.uploadChunk.mockReturnValue(createDeferred<void>().promise);

    task.start();
    await vi.advanceTimersByTimeAsync(100);
    expect(api.uploadChunk).toHaveBeenCalledTimes(2);

    task.start();
    await vi.advanceTimersByTimeAsync(100);

    expect(api.uploadChunk).toHaveBeenCalledTimes(2);
    expect(task.status).toBe('uploading');
  });
});

describe('pause / error / destroy', () => {
  it('pause 会中止在途分片请求并进入 pause 状态', async () => {
    givenFile(1);
    const { task, api } = setupTask();
    const errorSpy = vi.fn();
    task.on('error', errorSpy);
    api.uploadChunk.mockImplementation(
      (request) =>
        new Promise<void>((_resolve, reject) => {
          request.signal.addEventListener('abort', () => reject(new Error('请求已中止')));
        }),
    );

    task.start();
    await vi.advanceTimersByTimeAsync(100);

    const request = api.uploadChunk.mock.calls[0]?.[0];
    expect(request?.signal.aborted).toBe(false);

    task.pause();

    expect(request?.signal.aborted).toBe(true);
    expect(task.status).toBe('pause');

    await vi.advanceTimersByTimeAsync(0);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('error 会中止在途请求，且相同原因的重复通知被忽略', async () => {
    givenFile(1);
    const { task, api } = setupTask();
    const errorSpy = vi.fn();
    task.on('error', errorSpy);
    api.uploadChunk.mockImplementation(
      (request) =>
        new Promise<void>((_resolve, reject) => {
          request.signal.addEventListener('abort', () => reject(new Error('请求已中止')));
        }),
    );

    task.start();
    await vi.advanceTimersByTimeAsync(100);
    const request = api.uploadChunk.mock.calls[0]?.[0];

    task.error('boom');
    task.error('boom');

    expect(request?.signal.aborted).toBe(true);
    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledWith('boom');
  });

  it('destroy 取消待上报状态并清空已上传分片', async () => {
    const { task } = setupTask({ uploadedChunk: '1,2' });
    const statusSpy = vi.fn();
    task.on('status', statusSpy);

    task.status = 'wait';
    task.destroy();
    await vi.advanceTimersByTimeAsync(200);

    expect(statusSpy).not.toHaveBeenCalled();
    expect(task.getOption().uploadedChunk).toBe('');
  });
});

describe('syncStatus', () => {
  it('任务已 finish 时忽略迟到状态', () => {
    const { task } = setupTask({ status: 'finish' });

    task.syncStatus('uploading', 0.5);

    expect(task.status).toBe('finish');
  });

  it('调度器未运行时忽略 uploading 推送', () => {
    const { task } = setupTask();

    task.syncStatus('uploading', 0.5);

    expect(task.status).toBe('pause');
  });

  it('旧的 conversion 状态推送被忽略', () => {
    const { task } = setupTask();

    // @ts-expect-error conversion 已从 UploadStatus 移除
    task.syncStatus('conversion', 0.5);

    expect(task.status).toBe('pause');
  });

  it('服务端推送 error 时本地置错并给出可重试提示', () => {
    const { task } = setupTask();
    const errorSpy = vi.fn();
    task.on('error', errorSpy);

    task.syncStatus('error');

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('服务端合并/转码失败，可以重试');
  });

  it('把服务端 rate 归一化并限制在 0~1', () => {
    const { task } = setupTask();

    task.syncStatus('wait', 0.25);
    expect(task.getOption().progressRate).toBe(0.25);

    task.syncStatus('wait', 50);
    expect(task.getOption().progressRate).toBe(0.5);

    task.syncStatus('wait', 150);
    expect(task.getOption().progressRate).toBe(1);

    task.syncStatus('wait', -0.5);
    expect(task.getOption().progressRate).toBe(0);

    task.syncStatus('wait', Number.NaN);
    expect(task.getOption().progressRate).toBe(0);
  });
});

describe('makeSureStatus', () => {
  it('使用服务端状态校正本地状态', async () => {
    const { task, api } = setupTask();
    api.fetchStatus.mockResolvedValue('merge');

    await task.makeSureStatus();

    expect(task.status).toBe('merge');
    expect(api.fetchStatus).toHaveBeenCalledWith('task-1', expect.any(AbortSignal));
  });

  it('任务已 finish 时不再查询服务端', async () => {
    const { task, api } = setupTask({ status: 'finish' });

    await task.makeSureStatus();

    expect(api.fetchStatus).not.toHaveBeenCalled();
    expect(task.status).toBe('finish');
  });

  it('查询期间任务已完成时忽略旧响应', async () => {
    const { task, api } = setupTask();
    const deferred = createDeferred<UploadStatus>();
    api.fetchStatus.mockReturnValue(deferred.promise);

    const pending = task.makeSureStatus();
    task.status = 'finish';
    deferred.resolve('merge');
    await pending;

    expect(task.status).toBe('finish');
  });
});

describe('reconcileStatus', () => {
  it('服务端返回 finish 时完成任务', async () => {
    const { task, api } = setupTask({ status: 'merge', uploadedChunk: '1' });
    api.fetchStatus.mockResolvedValue('finish');

    await task.reconcileStatus();

    expect(task.status).toBe('finish');
    expect(task.getOption().uploadedChunk).toBe('');
  });

  it('服务端返回 merge 时本地进入 merge', async () => {
    const { task, api } = setupTask({ status: 'uploading' });
    api.fetchStatus.mockResolvedValue('merge');

    await task.reconcileStatus();

    expect(task.status).toBe('merge');
  });

  it('本地 merge 而服务端回滚为 uploading 时置错', async () => {
    const { task, api } = setupTask({ status: 'merge' });
    const errorSpy = vi.fn();
    task.on('error', errorSpy);
    api.fetchStatus.mockResolvedValue('uploading');

    await task.reconcileStatus();

    expect(task.status).toBe('error');
    expect(errorSpy).toHaveBeenCalledWith('服务端合并/转码失败，可以重试');
  });
});

describe('uploadChunkFinish 生命周期', () => {
  it('check-chunk 等待期间 pause 后不再调用 next-step', async () => {
    givenFile(1);
    const { task, api } = setupTask();
    const deferred = createDeferred<{ loseChunk: number[] }>();
    api.checkChunk.mockReturnValue(deferred.promise);

    task.start();
    await vi.advanceTimersByTimeAsync(300);

    expect(api.checkChunk).toHaveBeenCalledTimes(1);
    const signal = api.checkChunk.mock.calls[0]?.[1];
    expect(signal?.aborted).toBe(false);

    task.pause();
    expect(signal?.aborted).toBe(true);
    expect(task.status).toBe('pause');

    deferred.resolve({ loseChunk: [] });
    await vi.advanceTimersByTimeAsync(0);

    expect(api.nextStep).not.toHaveBeenCalled();
    expect(task.status).toBe('pause');
  });
});
