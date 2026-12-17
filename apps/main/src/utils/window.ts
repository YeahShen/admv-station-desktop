import type { BaseWindowConstructorOptions } from 'electron'
import { BrowserWindow } from 'electron'
import { join } from 'node:path'

export const windowArgs: BaseWindowConstructorOptions = {
  frame: false,
  show: false,
  resizable: false,
  fullscreenable: false,
  maximizable: false
}

export function createFrameWindow(args: BaseWindowConstructorOptions = {}) {
  return new BrowserWindow({
    ...windowArgs,
    ...args,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true, // 必须关闭上下文隔离
      nodeIntegration: true // 启用Node.js集成
    }
  })
}

export function buildWindowUrl(page: string) {
  return BASE_URL_PATH + page
}
