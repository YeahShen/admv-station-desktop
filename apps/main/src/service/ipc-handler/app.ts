import { app, screen } from 'electron';
import fs from 'node:fs';
import path from 'node:path';
import type { AppConfigKeys } from '@admv-station/shared-types';
import { setFloatWindowVisible } from '../../window/float-window';

export function registerAppEventHandler() {
  ipcMain.handle(HANDLE_EVENT.GET_APP_CLIENT_ID, getClientId);

  ipcMain.on(ON_EVENT.OPEN_DEV_TOOLS, function (e) {
    BrowserWindow.fromWebContents(e.sender)?.webContents.openDevTools({ mode: 'detach' });
  });

  ipcMain.handle('app:get-info', () => {
    return {
      name: app.getName(),
      version: app.getVersion(),
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
      platform: process.platform,
      arch: process.arch,
    };
  });

  ipcMain.handle('app:ping', () => {
    return {
      message: 'pong',
      timestamp: new Date().toISOString(),
    };
  });

  ipcMain.on(ON_EVENT.CLOSE_WINDOW, (_e) => {
    // 走 close() 才会触发窗口的 close 事件，主窗口才能按「关闭主窗口时」的设置隐藏或退出；
    // destroy() 会绕过该事件，设置就失效了。
    BrowserWindow.fromWebContents(_e.sender)?.close();
  });

  ipcMain.on(ON_EVENT.MIN_WINDOW, (_e) => {
    BrowserWindow.fromWebContents(_e.sender)?.minimize();
  });

  ipcMain.on(ON_EVENT.SET_IGNORE_MOUSE_EVENTS, (_e, ignore: boolean) => {
    const window = BrowserWindow.fromWebContents(_e.sender);
    if (window) {
      window.setIgnoreMouseEvents(ignore, { forward: true });
    }
  });

  ipcMain.on(ON_EVENT.SET_RUNTIME_CONFIG, (_e, key, value) => {
    setAppConfig(key, value);

    if (key === 'floatWindow.show') {
      setFloatWindowVisible(value === true);
    }
  });

  ipcMain.handle(HANDLE_EVENT.GET_RUNTIME_CONFIG, (_e, key: AppConfigKeys) =>
    getAppConfig(key),
  );

  ipcMain.on(
    ON_EVENT.SET_FLOAT_WINDOW_POSITIONS,
    (_e, position: { x: number; y: number; window: string }) => {
      const _window = BrowserWindow.fromWebContents(_e.sender);
      if (_window) {
        _window.setBounds({
          x: position.x,
          y: position.y,
          width: _window.getBounds().width,
          height: _window.getBounds().height,
        });

        debouncedStorePositions(position.x, position.y);
      }
    },
  );

  ipcMain.on(ON_EVENT.OPEM_MAIN_WINDOW, () => {
    getMainWindow()?.show();
  });

  ipcMain.on(ON_EVENT.HID_WINDOW, (_e) => {
    BrowserWindow.fromWebContents(_e.sender)?.hide();
  });

  ipcMain.handle(HANDLE_EVENT.GET_SCREEN_RECT, () => {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    return {
      primary: { width, height },
    };
  });

  ipcMain.handle(HANDLE_EVENT.GET_WINDOW_POSITIONS, (_e) => {
    const window = BrowserWindow.fromWebContents(_e.sender);
    return window?.getBounds();
  });

  ipcMain.handle('app:parser-file-path', (_e, fp: string) => {
    const size = fs.statSync(fp).size;
    return { ...path.parse(fp), size, path: fp };
  });
}
