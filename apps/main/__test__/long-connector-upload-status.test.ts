import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  syncTask: vi.fn(),
  logDebug: vi.fn(),
  logWarn: vi.fn(),
}));

vi.mock('electron-log', () => ({
  default: {
    debug: mocks.logDebug,
    warn: mocks.logWarn,
    info: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock('../src/service/upload/manager', () => ({
  UploadManager: {
    syncTask: mocks.syncTask,
    refreshServerSideTasks: vi.fn(),
  },
}));

import { handleUploadStatusMessage, parseUploadStatusPush } from '../src/service/longConnector';

beforeEach(() => {
  mocks.syncTask.mockReset();
  mocks.logWarn.mockReset();
});

describe('STOMP 上传状态推送回调', () => {
  it('解析后端 MergeProgressDto，把进度字符串转为数值并同步到 UploadManager', () => {
    const body = JSON.stringify({
      taskId: 'upload-1',
      status: 'merge',
      progress: '45',
      principal: 'test:client-1',
    });

    expect(parseUploadStatusPush(body)).toEqual({
      id: 'upload-1',
      status: 'merge',
      rate: 45,
    });

    handleUploadStatusMessage(body);

    expect(mocks.syncTask).toHaveBeenCalledWith('upload-1', 'merge', 45);
  });

  it('finish / error 消息没有合法进度时仍正常同步状态', () => {
    handleUploadStatusMessage(
      JSON.stringify({ taskId: 'upload-1', status: 'finish', progress: '100' }),
    );
    handleUploadStatusMessage(
      JSON.stringify({ taskId: 'upload-2', status: 'error', progress: null }),
    );

    expect(mocks.syncTask).toHaveBeenNthCalledWith(1, 'upload-1', 'finish', 100);
    expect(mocks.syncTask).toHaveBeenNthCalledWith(2, 'upload-2', 'error', undefined);
  });

  it('兼容 type=uploadStatus 的旧包裹格式', () => {
    handleUploadStatusMessage(
      JSON.stringify({
        type: 'uploadStatus',
        data: { id: 'upload-3', status: 'merge', rate: 0.35 },
      }),
    );

    expect(mocks.syncTask).toHaveBeenCalledWith('upload-3', 'merge', 0.35);
  });

  it('非法 JSON 或缺少任务 ID 时丢弃消息，不触发状态同步', () => {
    expect(parseUploadStatusPush('not-json')).toBeNull();
    expect(parseUploadStatusPush(JSON.stringify({ status: 'merge', progress: '20' }))).toBeNull();
    expect(
      parseUploadStatusPush(JSON.stringify({ taskId: '  ', status: 'merge', progress: '20' })),
    ).toBeNull();

    handleUploadStatusMessage('not-json');
    handleUploadStatusMessage(JSON.stringify({ taskId: '', status: 'merge', progress: '20' }));

    expect(mocks.syncTask).not.toHaveBeenCalled();
    expect(mocks.logWarn).toHaveBeenCalledTimes(2);
  });
});
