import type {
  HandleEventChannels,
  OnEventChannels,
  SendEventChannels,
} from '@admv-station/shared-types';

import type { UpdateState } from '@admv-station/shared-types';

import type { ParsedPath } from 'node:path';

export {};

/** `app:get-info` 的返回结构，对应主进程 `main.ts` 里的处理器 */
interface AppInfo {
  name: string;
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  arch: string;
}

/** `app:ping` 的返回结构，用于探测主进程是否响应 */
interface PingResult {
  message: string;
  timestamp: string;
}

declare global {
  interface Window {
    /** preload 通过 contextBridge 暴露的受控 IPC API */
    electronAPI: {
      /** 渲染进程 → 主进程（单向，对应 ipcMain.on） */
      send(channel: OnEventChannels, ...args: unknown[]): void;
      /** 主进程 → 渲染进程（对应 webContents.send），返回取消订阅函数 */
      on<T>(channel: SendEventChannels, func: (payload: T) => void): () => void;
      /** 渲染进程 → 主进程（请求 / 响应，对应 ipcMain.handle） */
      invoke<T = any>(channel: HandleEventChannels, ...args: unknown[]): Promise<T>;
      /** 把渲染进程中的 File 转成真实磁盘路径 */
      getPathForFile(file: File): string;

      parseFilePath(file: string): Promise<ParsedPath & { size: number; path: string }>;
      closeDialog(id: string, result: any): void;

      /** 悬浮窗抽帧得到的视频海报暂存到主进程，key 为视频文件路径 */
      setVideoPoster(filePath: string, data: ArrayBuffer): Promise<boolean>;
      /** 弹窗取出并清除按路径暂存的视频海报；未暂存时返回 null */
      takeVideoPoster(filePath: string): Promise<Uint8Array | null>;

      getAppInfo: () => Promise<AppInfo>;
      ping: () => Promise<PingResult>;
      getUpdateState: () => Promise<UpdateState>;
      checkForUpdates: () => Promise<void>;
      installUpdate: () => Promise<void>;
      onUpdateState: (callback: (state: UpdateState) => void) => () => void;
    };
  }
}
