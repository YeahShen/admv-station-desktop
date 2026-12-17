import { type BrowserWindow, app } from 'electron';

let loginWindow: BrowserWindow | null = null;

export function createLoginWindow() {
  const win = (loginWindow = createFrameWindow({
    width: 715,
    height: 480,
  }));

  win.loadURL(buildWindowUrl('login'));

  win.once('ready-to-show', () => {
    win?.show();
  });

  // registerToCommRelay('login', win)

  win.on('closed', () => {
    // if (!configureAuth().getToken()) {
    //   app.quit()
    // }
  });
}

export function getLoginWindow(): BrowserWindow | null {
  return loginWindow;
}
