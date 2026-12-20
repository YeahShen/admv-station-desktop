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

  registerAppEventHandler();
  registerUserEventHandler();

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
