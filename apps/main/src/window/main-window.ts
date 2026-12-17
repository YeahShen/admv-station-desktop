import { type BrowserWindow, app } from 'electron';

let mainWindow: BrowserWindow | null = null;

export async function createMainWindow() {
  const dark = await isDark();

  const win = (mainWindow = createFrameWindow({
    width: getRuntimeConfig('mainWindowSize.width'),
    height: getRuntimeConfig('mainWindowSize.height'),
    minHeight: HOME_WINDOW_BASE_SIZE.height,
    minWidth: HOME_WINDOW_BASE_SIZE.width,
    resizable: true,
    fullscreenable: true,
    maximizable: true,
    backgroundColor: dark ? '#17181a' : '#fff',
  }));

  win.loadURL(buildWindowUrl('home'));

  win.once('ready-to-show', () => {
    win?.show();
  });

  win.on('close', () => {
    app.quit();
  });

  win.on('resized', () => {
    const bounds = win.getBounds();
    setRuntimeConfig('mainWindowSize.height', bounds.height);
    setRuntimeConfig('mainWindowSize.width', bounds.width);
  });

  // initLongConnector();

  // registerToCommRelay('main', win);
  // uploadManager.init();

  return mainWindow;
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow;
}
