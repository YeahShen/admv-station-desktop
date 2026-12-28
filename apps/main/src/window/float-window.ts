import { BrowserWindow, screen } from 'electron';
import path from 'node:path';

import { debounce } from 'lodash-es';
let floatWindow: BrowserWindow | null = null;

let isHiden = false;

export function createFloatWindow() {
  if (floatWindow != null) return;

  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  const x = getAppConfig('floatWindow.position.x') ?? screenWidth * 0.8;
  const y = getAppConfig('floatWindow.position.y') ?? screenHeight * 0.1 - 100;

  const win = (floatWindow = new BrowserWindow({
    width: 500,
    height: 500,
    // 无边框
    frame: false,
    // 透明背景
    transparent: true,
    // 窗口始终置顶
    alwaysOnTop: true,
    // 不显示在任务栏（根据需求可选）
    skipTaskbar: true,
    x, // 设置窗口的初始位置
    y, // 设置窗口的初始位置
    // 失去焦点时自动隐藏（如不需要可忽略）
    autoHideMenuBar: false,
    webPreferences: {
      // 与 electron.vite.config.ts 的 [name].cjs 输出保持一致
      preload: path.join(__dirname, '../preload/index.cjs'),
      contextIsolation: true, // 必须关闭上下文隔离
      nodeIntegration: true, // 启用Node.js集成
    },
  }));

  win.loadURL(buildWindowUrl('float'));

  win.once('ready-to-show', () => {
    win?.show();
    // win.webContents.openDevTools({ mode: 'detach' })
  });

  win.on('hide', () => {
    isHiden = true;
  });

  win.on('show', () => {
    isHiden = false;
  });

  win.once('closed', () => {
    floatWindow = null;
    isHiden = false;
  });

  // registerToCommRelay('float', win)
}

export function getFloatWindow() {
  return floatWindow;
}

/** 设置变化时立即同步悬浮窗：开启则创建/显示，关闭则销毁；下次登录仍以配置为准。 */
export function setFloatWindowVisible(visible: boolean) {
  if (visible) {
    const win = getFloatWindow();

    if (win) {
      win.show();
      return;
    }

    createFloatWindow();
    return;
  }

  const win = getFloatWindow();
  if (!win) return;

  // 先清空引用，避免关闭动画/事件尚未结束时又读取到正在销毁的窗口
  floatWindow = null;
  win.destroy();
}

export function isfloatWinHidden() {
  return isHiden;
}

export function storePositions(x: number, y: number) {
  setAppConfig('floatWindow.position.x', x);
  setAppConfig('floatWindow.position.y', y);
}

export const debouncedStorePositions = debounce((x: number, y: number) => {
  storePositions(x, y);
}, 500);
