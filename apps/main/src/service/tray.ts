import { app, Menu, nativeImage, Tray } from 'electron'
import log from 'electron-log'
import path from 'node:path'

let tray: Tray | null = null
let isQuitting = false

// app.quit() 同样会走主窗口的 close 事件；先标记退出中，避免被「最小化到托盘」拦下。
app.on('before-quit', () => {
  isQuitting = true
})

/**
 * 托盘图标在 resources 下的相对路径（由 electron-builder 的 extraResources 复制过去）。
 * Windows 用多尺寸 .ico，任务栏 100%–200% 缩放都清晰；Linux 的 AppIndicator 只认 PNG，取 24×24。
 */
const TRAY_ICON_FILE = process.platform === 'win32' ? 'icons/tray.ico' : 'icons/tray.png'

/**
 * 获取托盘图标
 * - 打包后从 process.resourcesPath 读：图标是 extraResources 复制出来的真实文件。
 *   asar 内的路径 nativeImage.createFromPath 读不到，build/ 又是 buildResources 目录、
 *   默认不会被打进包，所以不能直接指向 build/icons。
 * - 开发模式直接读 build/icons 下的源文件（开发时 app.getAppPath() 就是 apps/main-process）。
 */
function getTrayIcon() {
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, TRAY_ICON_FILE)
    : path.join(
        app.getAppPath(),
        'build/icons',
        process.platform === 'win32' ? 'win/favicon.ico' : 'png/24x24.png'
      )

  const image = nativeImage.createFromPath(iconPath)

  // createFromPath 在文件缺失或格式不对时返回空图，托盘上就是一块透明区域。
  // 静默失败最难查，至少把实际尝试过的路径记下来。
  if (image.isEmpty()) {
    log.error(`[tray] 托盘图标加载失败，路径：${iconPath}`)
  }

  return image
}

/** 显示主窗口（无主窗口时回退到登录窗口） */
function showMainWindow() {
  const home = getMainWindow()
  if (home) {
    if (home.isMinimized()) {
      home.restore()
    }
    home.show()
    home.focus()
    return
  }

  const loginWindow = getLoginWindow()
  if (loginWindow) {
    if (loginWindow.isMinimized()) {
      loginWindow.restore()
    }
    loginWindow.show()
    loginWindow.focus()
  }
}

/** 切换主窗口显示/隐藏 */
function toggleMainWindow() {
  const home = getMainWindow()
  if (home?.isVisible()) {
    home.hide()
    return
  }
  showMainWindow()
}

/** 应用是否正在退出（用于窗口 close 事件判断是否放行） */
export function isAppQuitting() {
  return isQuitting
}

/** 从托盘退出应用 */
export function quitApp() {
  isQuitting = true
  app.quit()
}

/** 创建系统托盘 */
export function createTray() {
  if (tray) {
    return tray
  }

  tray = new Tray(getTrayIcon())
  tray.setToolTip(APP_NAME)

  const contextMenu = Menu.buildFromTemplate([
    { label: '显示主窗口', click: showMainWindow },
    { type: 'separator' },
    { label: '退出', click: quitApp }
  ])
  tray.setContextMenu(contextMenu)

  // Windows: 左键单击切换主窗口显隐
  // Linux: AppIndicator 不支持 click 事件，依赖右键菜单操作
  if (process.platform === 'win32') {
    tray.on('click', toggleMainWindow)
  }

  return tray
}
