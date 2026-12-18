import { app } from 'electron';
import { enableCompileCache } from 'node:module';
import { v4 } from 'uuid';

app.commandLine.appendSwitch('--no-proxy-server');
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-certificate-errors');
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

enableCompileCache();

applyUserDataDir();

function registerIpcHandlers(): void {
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
}

const gotTheLock = setupSingleInstance();

app.whenReady().then(async () => {
  if (!getClientId()) {
    setClientId(v4());
  }

  initAppConfig();

  if (!gotTheLock) return;

  await initDB();
  await initColorMode();

  fullScreen().then((worker) => {
    worker.on('message', (msg) => {
      if (msg.fullScreen) {
        if (!isfloatWinHidden()) getFloatWindow()?.hide();
      } else {
        if (isfloatWinHidden()) getFloatWindow()?.show();
      }
    });
  });

  registerUpdaterIpc();
  initAutoUpdater();
  registerIpcHandlers();

  if (app.isPackaged) {
    initAppServer();

    if (configureAuth().getRestartStatus() && configureAuth().getToken()) {
      createMainWindow();
    } else {
      createLoginWindow();
    }

    return;
  }

  createLoginWindow();
  // createMainWindow()
});
