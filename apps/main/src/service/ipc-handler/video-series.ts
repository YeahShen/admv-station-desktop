import type { OpenCreateSeriesPayload } from '@admv-station/shared-types';
import fs from 'node:fs';

/** 接收悬浮窗的上传至合集请求，显示主窗口并让默认布局里的剧集抽屉接管。 */
export function registerVideoSeriesHandler() {
  ipcMain.on(ON_EVENT.OPEN_CREATE_SERIES, (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !filePath.trim()) return;

    try {
      if (!fs.statSync(filePath).isFile()) return;
    } catch {
      return;
    }

    const window = getMainWindow();
    if (!window || window.isDestroyed()) return;

    if (window.isMinimized()) window.restore();
    window.show();
    window.focus();
    window.webContents.send(SEND_EVENT.OPEN_CREATE_SERIES, {
      filePath,
    } satisfies OpenCreateSeriesPayload);
  });
}
