import { app, BrowserWindow, ipcMain } from 'electron';
import { autoUpdater, type ProgressInfo, type UpdateInfo } from 'electron-updater';

import type { UpdateState, UpdateProgress } from '@admv-station/shared-types';

const AUTO_CHECK_DELAY_MS = 3000;

let initialized = false;
let fullDownloadSize = 0;
let updateState: UpdateState = {
  status: app.isPackaged ? 'idle' : 'disabled',
  currentVersion: app.getVersion(),
};

function broadcast(): void {
  for (const window of BrowserWindow.getAllWindows()) {
    if (!window.isDestroyed()) {
      window.webContents.send('updates:state', updateState);
    }
  }
}

function toProgress(info: ProgressInfo): UpdateProgress {
  const differential = fullDownloadSize > 0 && info.total > 0 && info.total < fullDownloadSize;

  return {
    percent: Math.min(100, Math.max(0, Math.round(info.percent * 10) / 10)),
    transferred: info.transferred,
    total: info.total,
    bytesPerSecond: info.bytesPerSecond,
    fullSize: fullDownloadSize,
    differential,
  };
}

function setUpdateState(patch: Partial<UpdateState>): void {
  updateState = { ...updateState, ...patch };
  broadcast();
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function setUpdateError(error: unknown): void {
  console.error('[updater]', error);
  setUpdateState({
    status: 'error',
    progress: undefined,
    error: getErrorMessage(error),
  });
}

export function getUpdateState(): UpdateState {
  return updateState;
}

export async function checkForUpdates(): Promise<void> {
  if (!app.isPackaged) return;

  if (['checking', 'available', 'downloading', 'downloaded'].includes(updateState.status)) {
    return;
  }

  try {
    await autoUpdater.checkForUpdates();
  } catch (error) {
    setUpdateError(error);
  }
}

function getInstallerSize(info: UpdateInfo): number {
  const installer = info.files.find((file) => file.url.endsWith('.exe'));
  return installer?.size ?? info.files[0]?.size ?? 0;
}

export function installUpdate(): void {
  if (updateState.status !== 'downloaded') return;

  setImmediate(() => {
    autoUpdater.quitAndInstall(true, true);
  });
}

export function registerUpdaterIpc(): void {
  ipcMain.handle('updates:get-state', (): UpdateState => getUpdateState());
  ipcMain.handle('updates:check', async (): Promise<void> => {
    await checkForUpdates();
  });
  ipcMain.handle('updates:install', (): void => {
    installUpdate();
  });
}

export function initAutoUpdater(): void {
  if (initialized) return;
  initialized = true;

  if (!app.isPackaged) {
    setUpdateState({
      status: 'disabled',
      message: '开发模式不检查更新，安装包中自动生效。',
    });
    return;
  }

  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.autoRunAppAfterInstall = true;
  autoUpdater.disableDifferentialDownload = false;
  autoUpdater.disableWebInstaller = true;
  autoUpdater.allowDowngrade = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.logger = {
    info: () => undefined,
    warn: (message) => console.warn('[updater]', message),
    error: (message) => console.error('[updater]', message),
  };

  autoUpdater.on('checking-for-update', () => {
    fullDownloadSize = 0;
    setUpdateState({
      status: 'checking',
      availableVersion: undefined,
      progress: undefined,
      error: undefined,
    });
  });

  autoUpdater.on('update-available', (info) => {
    fullDownloadSize = getInstallerSize(info);
    setUpdateState({
      status: 'available',
      availableVersion: info.version,
      progress: undefined,
      error: undefined,
    });
  });

  autoUpdater.on('update-not-available', () => {
    fullDownloadSize = 0;
    setUpdateState({
      status: 'not-available',
      availableVersion: undefined,
      progress: undefined,
      error: undefined,
    });
  });

  autoUpdater.on('download-progress', (info) => {
    setUpdateState({
      status: 'downloading',
      progress: toProgress(info),
      error: undefined,
    });
  });

  autoUpdater.on('update-downloaded', (info) => {
    const previous = updateState.progress;

    setUpdateState({
      status: 'downloaded',
      availableVersion: info.version,
      progress: previous
        ? {
            ...previous,
            percent: 100,
            transferred: previous.total,
            bytesPerSecond: 0,
          }
        : undefined,
      error: undefined,
    });
  });

  autoUpdater.on('error', (error) => {
    setUpdateError(error);
  });

  setUpdateState({
    status: 'idle',
    availableVersion: undefined,
    progress: undefined,
    error: undefined,
    message: undefined,
  });

  const timer = setTimeout(() => {
    void checkForUpdates();
  }, AUTO_CHECK_DELAY_MS);
  timer.unref();
}
