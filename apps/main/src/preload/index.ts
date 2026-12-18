import type { IpcRendererEvent } from 'electron';
import { contextBridge, ipcRenderer, webUtils } from 'electron';

import type {
  UpdateState,
  HandleEventChannels,
  OnEventChannels,
  SendEventChannels,
} from '@admv-station/shared-types';

// import fs from 'node:fs'
// import path from 'node:path'

/**
 * 暴露给渲染进程的受控 API。
 *
 * 渲染进程不直接接触 ipcRenderer / Node，所有系统能力都必须经过这里
 * 转交给主进程，由 `ipc-event/on.ts`、`ipc-event/handle.ts` 中的处理器执行。
 */
const electronAPI = {
  /** 渲染进程 → 主进程（单向，对应主进程的 ipcMain.on） */
  send(channel: OnEventChannels, ...args: unknown[]) {
    ipcRenderer.send(channel, ...args);
  },

  /** 主进程 → 渲染进程（对应 webContents.send），返回取消订阅函数 */
  on<T = unknown>(channel: SendEventChannels, func: (payload: T) => void) {
    const subscription = (_event: IpcRendererEvent, ...args: unknown[]) => func(args[0] as T);
    ipcRenderer.on(channel, subscription);

    return () => ipcRenderer.removeListener(channel, subscription);
  },

  /** 渲染进程 → 主进程（请求 / 响应，对应主进程的 ipcMain.handle） */
  invoke<T = unknown>(channel: HandleEventChannels, ...args: unknown[]): Promise<T> {
    return ipcRenderer.invoke(channel, ...args) as Promise<T>;
  },

  /** 把渲染进程中的 File 转成真实磁盘路径（沙箱下获取本地路径的唯一方式） */
  getPathForFile(file: File) {
    return webUtils.getPathForFile(file);
  },

  closeDialog: (id: string, result: any) => {
    ipcRenderer.send(`close_dialog:${id}`, result);
  },

  parseFilePath: (_fPath: string) => {
    return ipcRenderer.invoke('app:parser-file-path', _fPath);
  },

  /** 悬浮窗抽帧得到的视频海报暂存到主进程，key 为视频文件路径 */
  setVideoPoster: (_fPath: string, data: ArrayBuffer) => {
    return ipcRenderer.invoke('app:set-video-poster', _fPath, data);
  },

  /** 弹窗取出并按路径清除暂存的视频海报 */
  takeVideoPoster: (_fPath: string) => {
    return ipcRenderer.invoke('app:take-video-poster', _fPath);
  },

  getAppInfo: () => ipcRenderer.invoke('app:get-info'),
  ping: () => ipcRenderer.invoke('app:ping'),

  getUpdateState: () => ipcRenderer.invoke('updates:get-state'),
  checkForUpdates: () => ipcRenderer.invoke('updates:check'),
  installUpdate: () => ipcRenderer.invoke('updates:install'),
  onUpdateState: (callback: any) => {
    const listener = (_event: IpcRendererEvent, state: UpdateState): void => {
      callback(state);
    };

    ipcRenderer.on('updates:state', listener);

    return () => {
      ipcRenderer.removeListener('updates:state', listener);
    };
  },
};

contextBridge.exposeInMainWorld('electronAPI', electronAPI);
