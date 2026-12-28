import { type BrowserWindow, app } from 'electron';

let mainWindow: BrowserWindow | null = null;

export async function createMainWindow() {
  const dark = await isDark();

  const win = (mainWindow = createFrameWindow({
    width: HOME_WINDOW_BASE_SIZE.width,
    height: HOME_WINDOW_BASE_SIZE.height,
    minHeight: HOME_WINDOW_BASE_SIZE.height,
    minWidth: HOME_WINDOW_BASE_SIZE.width,
    resizable: false,
    fullscreenable: false,
    maximizable: false,
    backgroundColor: dark ? '#17181a' : '#fff',
  }));

  win.loadURL(buildWindowUrl('home'));

  win.once('ready-to-show', () => {
    win?.show();
  });

  // 「关闭主窗口时」由设置决定隐藏到托盘还是退出；从托盘退出时 isAppQuitting() 为 true，必须放行。
  win.on('close', (event) => {
    if (!isAppQuitting() && getAppConfig('hideHomeWindowOrExit') === 'hide') {
      event.preventDefault();
      win.hide();
      return;
    }

    void disconnectLongConnector();
    if (!isAppQuitting()) app.quit();
  });

  void initLongConnector();

  // registerToCommRelay('main', win);
  // uploadManager.init();

  return mainWindow;
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}
