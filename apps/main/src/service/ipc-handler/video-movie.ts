import type { OpenCreateMoviePayload } from '@admv-station/shared-types';
import fs from 'node:fs';
import { setVideoPoster, takeVideoPoster } from '../../utils/video-poster';

function toPosterBytes(value: unknown): Uint8Array | null {
  if (value instanceof Uint8Array) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  return null;
}

/** 接收悬浮窗的上传视频请求，显示主窗口并让默认布局里的电影抽屉接管。 */
export function registerVideoMovieHandler() {
  ipcMain.handle(HANDLE_EVENT.SET_VIDEO_POSTER, (_event, filePath: unknown, data: unknown) => {
    if (typeof filePath !== 'string') return false;
    const bytes = toPosterBytes(data);
    return bytes ? setVideoPoster(filePath, bytes) : false;
  });

  ipcMain.handle(HANDLE_EVENT.TAKE_VIDEO_POSTER, (_event, filePath: unknown) => {
    if (typeof filePath !== 'string') return null;
    return takeVideoPoster(filePath);
  });

  ipcMain.on(ON_EVENT.OPEN_CREATE_MOVIE, (_event, filePath: unknown) => {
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
    window.webContents.send(SEND_EVENT.OPEN_CREATE_MOVIE, {
      filePath,
    } satisfies OpenCreateMoviePayload);
  });
}
