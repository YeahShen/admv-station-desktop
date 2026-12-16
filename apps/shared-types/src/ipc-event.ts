/**
 * 主进程 / preload / 渲染进程共用的 IPC 通道契约。
 * 只放常量与类型，不要引入 Electron / Vue 等运行时依赖。
 */

/** 渲染进程 → 主进程：单向事件（ipcMain.on） */
export enum ON_EVENT {}

/** 渲染进程 → 主进程：请求 / 响应（ipcMain.handle） */
export enum HANDLE_EVENT {}

/** 主进程 → 渲染进程：单向事件（webContents.send） */
export enum SEND_EVENT {}

export type OnEventChannels = `${ON_EVENT}`;

export type HandleEventChannels = `${HANDLE_EVENT}`;

export type SendEventChannels = `${SEND_EVENT}`;
