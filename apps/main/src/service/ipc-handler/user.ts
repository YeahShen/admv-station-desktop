import type { User } from '@admv-station/shared-types';

export function registerUserEventHandler() {
  ipcMain.on(ON_EVENT.SET_USER_INFO, (_e, info) => {
    configureAuth().setInfo(info);
  });

  ipcMain.on(ON_EVENT.LOGIN, async (_e, token: string, user: User) => {
    configureAuth().setToken(token);
    configureAuth().setInfo(user);
    await createMainWindow();

    createTray();

    if (getAppConfig('floatWindow.show')) createFloatWindow();
    BrowserWindow.fromWebContents(_e.sender)?.destroy();
  });

  ipcMain.handle(HANDLE_EVENT.GET_USER_DETAIL, async () => {
    return {
      token: configureAuth().getToken(),
      info: configureAuth().getInfo(),
    };
  });
}
