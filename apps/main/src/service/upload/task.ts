import fs from 'node:fs';
import { debounce } from 'lodash-es';

import { TaskScheduler } from '@admv-station/shared';
import {
  isUploadStatus,
  type UploadStatus,
  type UploadTaskOptions,
} from '@admv-station/shared-types';
import { UPLOAD_CHUNK_SIZE } from '../../utils/constants';
import { fileChunk } from '../../utils/file';
import { getDefaultUploadApi, type UploadApi } from './api';

/** 单个任务内同时上传的分片数；全局并发 = 该值 × `uploadHugeFile.sameTimeUploadCount` */
const SAME_TIME_CHUNK = 10;
/** 单分片最大重试次数，耗尽后任务直接置错 */
const CHUNK_MAX_RETRIES = 10;
/** 状态上报防抖间隔（ms） */
const STATUS_REPORT_DELAY = 100;

const SERVER_FAILED_CAUSE = '服务端合并/转码失败，可以重试';

type UploadChunkResult = {
  chunkIndex: number;
};

type ChunkSource = ReturnType<typeof fileChunk>;

type TaskEvent = {
  record?: () => void;
  error?: (message: string) => void;
  status?: (option: UploadTaskOptions) => void;
  finish?: () => void;
};

function toError(value: unknown): Error {
  return value instanceof Error ? value : new Error(String(value));
}

function parseUploadedChunks(raw: string): Set<number> {
  const indexes = raw
    .split(',')
    .map((item) => Number(item))
    .filter((index) => Number.isInteger(index) && index >= 1);

  return new Set(indexes);
}

export class Task {
  id: string;
  private title: string;
  private filePath: string;
  private creator: string;
  private size: number;
  private createdTime: number;
  private finishTime?: number;
  private fileType: string;
  private uploadedChunk = new Set<number>();
  private errorCause?: string;

  private totalChunk = 0;
  private progressRate = 0;
  private events: TaskEvent = {};

  private _status: UploadStatus;

  private scheduler = new TaskScheduler<UploadChunkResult>({
    sameTimeTask: SAME_TIME_CHUNK,
    loopInterval: 100,
    retries: CHUNK_MAX_RETRIES,
  });

  /** 当前会话中在途的请求（分片 / 控制请求）；暂停 / 出错 / 销毁 / 完成时统一 abort */
  private inflight = new Set<AbortController>();

  /** 生命周期代次：start / pause / error / destroy / finish 时递增，异步回调据此丢弃过期结果 */
  private lifecycle = 0;

  private api: UploadApi;

  private reportStatus = debounce(() => {
    this.events['status']?.(this.getOption());
  }, STATUS_REPORT_DELAY);

  constructor(options: UploadTaskOptions, api: UploadApi = getDefaultUploadApi()) {
    this.id = options.id;
    this.title = options.title;
    this.filePath = options.filePath;
    this.size = options.size;
    this.createdTime = options.createdTime;
    this.finishTime = options.finishTime ?? undefined;
    this._status = options.status;
    this.creator = options.creator;
    this.fileType = options.fileType ?? '';
    this.api = api;

    this.uploadedChunk = parseUploadedChunks(options.uploadedChunk);

    // 事件只在这里绑定一次；后面的 reset() 保留回调，只有 destroy() 才清空
    this.bindSchedulerEvents();
  }

  private bindSchedulerEvents(): void {
    this.scheduler.on('successTask', (result) => {
      if (!result) return;

      this.uploadedChunk.add(result.chunkIndex);
      this.events['record']?.();
    });

    // 单分片重试耗尽：整任务置错。error() 里统一停表 + 中断在途请求；
    // 继续把剩余分片传下去没有意义，还会在 over 之后把 error 状态冲成 checkChunk
    this.scheduler.on('failTask', () => {
      this.error('分片上传失败，请检查网络后重试');
    });

    this.scheduler.on('over', () => {
      void this.uploadChunkFinish();
    });

    this.scheduler.on('progressRate', () => {
      if (this.totalChunk <= 0) return;

      this.progressRate = Number((this.uploadedChunk.size / this.totalChunk).toFixed(2));
      this.reportStatus();
    });
  }

  /**
   * 校验分片参数与原文件并解析分片源，失败时置错并返回 null。
   * `fileChunk` 内部是同步 statSync，文件可能在任务挂起期间被删除 / 改名，
   * 所以必须在这里拦住：从 startNextTask 触发时，抛出去的异常会落进 scheduler 的
   * setInterval 回调，变成主进程未捕获异常。
   */
  private resolveChunks(): ChunkSource | null {
    if (!Number.isInteger(UPLOAD_CHUNK_SIZE) || UPLOAD_CHUNK_SIZE <= 0) {
      this.error('分片大小配置异常，无法继续上传');
      return null;
    }

    if (!fs.existsSync(this.filePath)) {
      this.error('原文件不存在！');
      return null;
    }

    try {
      const chunked = fileChunk(this.filePath, UPLOAD_CHUNK_SIZE);

      if (chunked.totalChunk <= 0) {
        this.error('文件内容为空，无法上传');
        return null;
      }

      return chunked;
    } catch (e) {
      this.error(e instanceof Error ? e.message : '读取原文件失败！');
      return null;
    }
  }

  /** 丢弃超出当前分片总数的历史分片记录，避免进度 > 1 或跳过不存在的分片 */
  private pruneUploadedChunks(totalChunk: number): void {
    for (const index of this.uploadedChunk) {
      if (index > totalChunk) this.uploadedChunk.delete(index);
    }
  }

  init(): void {
    // 已完成的任务不再关心源文件在不在（传完就删本地文件是常态），
    // 恢复时不做存在性校验，否则每次重启都会把 finish 翻成 error
    if (this._status === 'finish') {
      this.progressRate = 1;
      this.reportStatus();
      return;
    }

    const chunked = this.resolveChunks();
    if (!chunked) return;

    this.totalChunk = chunked.totalChunk;
    this.pruneUploadedChunks(chunked.totalChunk);
    this.progressRate = Number((this.uploadedChunk.size / chunked.totalChunk).toFixed(2));

    this.reportStatus();
  }

  set status(value: UploadStatus) {
    // 幂等：服务端重复推同一个状态（STOMP 重连重放）时不能重复触发 finish
    if (this._status === value) return;

    this._status = value;
    this.lifecycle += 1;

    if (value === 'finish') {
      this.finish();
    }

    this.reportStatus();
  }

  get status(): UploadStatus {
    return this._status;
  }

  on<K extends keyof TaskEvent>(event: K, fn: NonNullable<TaskEvent[K]>): void {
    this.events[event] = fn;
  }

  start(): void {
    // 重复启动会重置调度器并重发全部分片；已有任务在跑时直接忽略
    if (this._status === 'uploading') return;

    const chunked = this.resolveChunks();
    if (!chunked) return;

    const { totalChunk, getChunk } = chunked;
    const { id, scheduler, inflight, api } = this;

    // 新一轮会话：让上一轮尚未回调的异步结果失效，并中断仍在途的请求
    this.lifecycle += 1;
    this.abortInflight();
    // 清掉上一轮（暂停 / 失败）留在调度器队列里的分片；
    // 不清的话恢复时同一分片会被再入队一次，重复上传且并发翻倍
    scheduler.reset();

    this.totalChunk = totalChunk;
    this.pruneUploadedChunks(totalChunk);
    this.errorCause = undefined;
    this.progressRate = Number((this.uploadedChunk.size / totalChunk).toFixed(2));

    for (let i = 1; i <= totalChunk; i++) {
      if (this.uploadedChunk.has(i)) continue;

      scheduler.addTask(function (resolve, reject) {
        const controller = new AbortController();
        let activeStream: ReturnType<typeof getChunk> | undefined;

        inflight.add(controller);

        try {
          const chunkStream = getChunk(i);
          activeStream = chunkStream;

          api
            .uploadChunk({
              id,
              index: i,
              stream: chunkStream,
              signal: controller.signal,
            })
            .then(() => resolve({ chunkIndex: i }))
            .catch((error: unknown) => reject(toError(error)))
            .finally(() => {
              inflight.delete(controller);
              chunkStream.close();
            });
        } catch (error) {
          inflight.delete(controller);
          activeStream?.close();
          reject(toError(error));
        }
      });
    }

    this.status = 'uploading';

    scheduler.startScheduler();
  }

  pause(): void {
    this.lifecycle += 1;
    this.scheduler.stop();
    this.abortInflight();
    this.status = 'pause';
  }

  destroy(): void {
    this.lifecycle += 1;
    this.scheduler.destroy();
    this.abortInflight();
    // 防抖里可能还压着一条状态，销毁后补发会让渲染侧把已删任务又写回列表
    this.reportStatus.cancel();
    this.uploadedChunk.clear();
  }

  error(cause: string): void {
    // 同一个失败被重复推送（STOMP 重连重放）时不要重复停表、重复通知渲染进程
    if (this._status === 'error' && this.errorCause === cause) return;

    // 失败后必须停表 + 中断在途分片：否则请求还会继续传完，
    // settle 之后甚至会把刚置上的 error 冲成 checkChunk
    this.lifecycle += 1;
    this.scheduler.stop();
    this.abortInflight();

    this.errorCause = cause;
    this.status = 'error';
    // 状态本来就停在 error 时 setter 不会重复广播，这里补一次，保证换过的失败原因也能到界面
    this.reportStatus();

    this.events['error']?.(cause);
  }

  /** 中断所有在途请求，读流会在各自请求 settle 的 finally 里关闭 */
  private abortInflight(): void {
    for (const controller of this.inflight) {
      controller.abort();
    }

    this.inflight.clear();
  }

  /** 在途控制请求的登记 / 注销，生命周期结束时由 abortInflight 统一中断 */
  private async runControlRequest<T>(request: (signal: AbortSignal) => Promise<T>): Promise<T> {
    const controller = new AbortController();
    this.inflight.add(controller);

    try {
      return await request(controller.signal);
    } finally {
      this.inflight.delete(controller);
    }
  }

  private isCurrentCheck(lifecycle: number): boolean {
    return lifecycle === this.lifecycle && this.status === 'checkChunk';
  }

  private isFinished(): boolean {
    return this._status === 'finish';
  }

  private async uploadChunkFinish(): Promise<void> {
    // failTask / 服务端提前推送 finish 已结束任务时，不要再往下走合并流程
    if (this.status === 'error' || this.status === 'finish') return;

    this.status = 'checkChunk';
    const lifecycle = this.lifecycle;

    try {
      const { loseChunk } = await this.runControlRequest((signal) =>
        this.api.checkChunk(this.id, signal),
      );

      if (!this.isCurrentCheck(lifecycle)) return;

      if (loseChunk.length > 0) {
        // 缺片时必须中止：继续调 next-step 会让服务端合并出一个残缺文件
        this.error('上传失败！');
        return;
      }

      this.scheduler.reset();

      // 服务端已异步化：202 只表示「已受理」，合并进度/失败通过 STOMP 的 uploadStatus 推送，
      // 这里不再等待合并结束；重复调用是幂等的（已 merge/finish 直接返回当前状态）
      await this.runControlRequest((signal) => this.api.nextStep(this.id, signal));

      if (!this.isCurrentCheck(lifecycle)) return;

      // merge 结束后由服务端推送 finish 表示上传完成；期间若已推 finish，别覆盖回 merge
      this.status = 'merge';
    } catch (e) {
      if (!this.isCurrentCheck(lifecycle)) return;

      const message = e instanceof Error && e.message ? e.message : '上传失败，网络错误！';
      this.error(message);
    }
  }

  private finish(): void {
    this.lifecycle += 1;

    // 新完成的本次会话任务也需要 finishTime，否则渲染进程只能等重启后读库
    this.finishTime = this.finishTime ?? Date.now();
    this.progressRate = 1;
    // 服务端可能先于本地分片传完就推 finish，在途请求必须中断，
    // 否则它们 settle 后会把刚清空的 uploadedChunk 又写回去
    this.abortInflight();

    try {
      this.events['finish']?.();
    } finally {
      this.uploadedChunk.clear();
      // 用 reset 而不是 destroy：任务可能被重新启动（重试），destroy 会连事件回调一起清掉
      this.scheduler.reset();
    }
  }

  /**
   * 服务端推送的 `rate` 归一化成本地约定的 0~1。
   *
   * 契约上 `rate` 就是 0~1 的小数（websocket-integration.md §4.3：`rate * fileSize` 才是字节数），
   * 但转码的内部口径是整数百分比，服务端漏了折算时会下发 0~100，大于 1 的值按百分数兜底。
   */
  private normalizeRate(rate: number): number {
    if (!Number.isFinite(rate)) return this.progressRate;

    const normalized = rate > 1 ? rate / 100 : rate;

    return Math.min(1, Math.max(0, normalized));
  }

  syncStatus(status: UploadStatus, rate?: number): void {
    // finish 是链路终点：迟到的进度推送（重连重放 / 乱序）不能把已完成的任务推回进行中
    if (this.status === 'finish') return;

    // 运行时兜底：推送内容不可信，非法状态直接忽略
    if (!isUploadStatus(status)) return;

    // 服务端推 `uploading` 但本地调度器没在跑时不能照单全收：
    // 否则任务会被算成「运行中」占住并发额度，而 startTask 看到 uploading 直接 return，
    // 用户再点开始也没反应
    if (status === 'uploading' && this.scheduler.status !== 'executing') return;

    // 失败：服务端已把任务回滚成 uploading 且保留分片，本地落成 error 交给用户重试。
    // 走 markServerFailed() 而不是直接改状态，停表 / 中断在途分片 / 通知渲染进程都在 error() 里
    if (status === 'error') {
      this.markServerFailed();
      return;
    }

    this.status = status;

    if (rate !== undefined && this.status !== 'finish') {
      this.progressRate = this.normalizeRate(rate);
    }

    this.reportStatus();
  }

  /** 读服务端当前状态（/huge-upload/check-status）；适配层负责校验返回值 */
  private async fetchServerStatus(): Promise<UploadStatus> {
    return this.runControlRequest((signal) => this.api.fetchStatus(this.id, signal));
  }

  async makeSureStatus(): Promise<void> {
    if (this.isFinished()) return;

    const lifecycle = this.lifecycle;
    let status: UploadStatus;

    try {
      status = await this.fetchServerStatus();
    } catch (e) {
      if (lifecycle !== this.lifecycle) return;
      throw toError(e);
    }

    if (lifecycle !== this.lifecycle || this.isFinished()) return;

    this.status = status;
  }

  /** 服务端侧已经判定失败（合并 / 转码回滚成 uploading），本地落成 error 并给出可重试的提示 */
  markServerFailed(): void {
    this.error(this.errorCause ?? SERVER_FAILED_CAUSE);
  }

  /**
   * 重连 / 恢复时用 check-status 校正停在服务端阶段的任务。
   *
   * websocket-integration.md §4.3 的三条约束决定了这里的取舍：
   * 1. 进度不补发，断线期间错过的 finish / error 只能靠这次查询补回来；
   * 2. merge 结束代表上传完成（服务端随后返回 finish），合并期间 check-status 仍返回 merge；
   * 3. 合并失败后服务端把状态回滚成 uploading（分片保留），本地却停在 merge，
   *    说明链路已经失败，落成 error 让用户重新触发 next-step。
   */
  async reconcileStatus(): Promise<void> {
    if (this.isFinished()) return;

    const lifecycle = this.lifecycle;
    let data: UploadStatus;

    try {
      data = await this.fetchServerStatus();
    } catch (e) {
      if (lifecycle !== this.lifecycle) return;
      throw toError(e);
    }

    // 查询期间任务可能已经完成或被重新启动，旧结果一律丢弃
    if (lifecycle !== this.lifecycle || this.isFinished()) return;

    if (data === 'finish') {
      this.status = 'finish';
      return;
    }

    if (data === 'merge') {
      this.status = 'merge';

      return;
    }

    // checkChunk 是本地正在拉 next-step 的中间态，这期间服务端返回 uploading 是正常的，不能判失败
    const rolledBack = data === 'uploading' && this.status === 'merge';

    if (rolledBack) this.markServerFailed();
  }

  getOption(): UploadTaskOptions {
    return {
      id: this.id,
      title: this.title,
      filePath: this.filePath,
      size: this.size,
      createdTime: this.createdTime,
      finishTime: this.finishTime,
      status: this.status,
      creator: this.creator,
      uploadedChunk: [...this.uploadedChunk].join(','),
      progressRate: this.progressRate,
      uploadedSize: this.progressRate * this.size,
      fileType: this.fileType,
      errorCause: this.errorCause,
    };
  }
}
