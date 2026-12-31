import { app, protocol } from 'electron';
import log from 'electron-log';
import { enableCompileCache } from 'node:module';
import { v4 } from 'uuid';
import { registerUploadHandler } from './service/ipc-handler/upload';
import { registerVideoMovieHandler } from './service/ipc-handler/video-movie';
import { registerVideoSeriesHandler } from './service/ipc-handler/video-series';
import { registerVideoVlogHandler } from './service/ipc-handler/video-vlog';
import { UploadManager } from './service/upload/manager';
import { registerMediaProtocol } from './service/mediaProtocol';

app.commandLine.appendSwitch('--no-proxy-server');
app.commandLine.appendSwitch('enable-experimental-web-platform-features');
app.commandLine.appendSwitch('enable-accelerated-2d-canvas');
app.commandLine.appendSwitch('enable-gpu-rasterization');
app.commandLine.appendSwitch('ignore-certificate-errors');
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

enableCompileCache();

applyUserDataDir();

protocol.registerSchemesAsPrivileged([
  {
    scheme: 'media',
    privileges: {
      standard: true, // 让 URL 解析正常
      secure: true, // 视为安全上下文
      supportFetchAPI: true,
      stream: true, // 支持流式响应（video 必需）
      corsEnabled: true, // 允许 CORS
      bypassCSP: true,
    },
  },
]);

const gotTheLock = setupSingleInstance();

app.whenReady().then(async () => {
  if (!getClientId()) {
    setClientId(v4());
  }

  initAppConfig();

  if (!gotTheLock) return;

  await initDB();
  await initColorMode();

  try {
    await UploadManager.init();
  } catch (error) {
    log.error('[upload] 上传任务初始化失败：', error);
  }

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
  registerUploadHandler();
  registerVideoMovieHandler();
  registerVideoSeriesHandler();
  registerVideoVlogHandler();

  registerMediaProtocol();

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
