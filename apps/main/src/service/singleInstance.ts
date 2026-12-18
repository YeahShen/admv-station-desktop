import { app } from 'electron'

export function setupSingleInstance(): boolean {
  const gotLock = app.requestSingleInstanceLock()
  if (!gotLock) {
    app.quit()
    return false
  }
  app.on('second-instance', (_e, _argv) => {
    // 聚焦已有窗口 / 处理命令行参数

    const mainWindow = getMainWindow()

    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore()
      mainWindow.show()
      mainWindow.focus()
    } else {
      const loginWindow = getLoginWindow()

      if (loginWindow) {
        if (loginWindow.isMinimized()) loginWindow.restore()
        loginWindow.show()
        loginWindow.focus()
      } else {
        createLoginWindow()
      }
    }
  })
  return true
}
