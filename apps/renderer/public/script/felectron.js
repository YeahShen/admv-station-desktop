/**
 * 非 Electron 环境的 window.electronAPI 垫片。
 *
 * 直接访问 Nuxt dev server（浏览器里打开）或用静态产物脱离 Electron 托管时，preload 不会执行，
 * window.electronAPI 不存在；而渲染进程里不少代码在 setup / onMounted 阶段就调用它，
 * 页面一加载就会抛 "Cannot read properties of undefined (reading 'invoke')" 之类的错误。
 *
 * 这个文件由 nuxt.config.ts 的 app.head.script 同步加载，在 Nuxt 入口之前执行，
 * 只补一份形状与 preload（apps/main-process/src/preload/index.ts）一致的空实现：
 * 调用不会抛错，异步方法返回形状正确的空值，并在控制台按「方法 + 通道」打一次警告，
 * 方便定位哪些能力只在桌面端可用。
 *
 * Electron 里 preload 已经通过 contextBridge 注入了真实现，这里检测到就直接返回，不覆盖。
 */
;(function () {
  'use strict'

  if (typeof window === 'undefined') return
  if (window.electronAPI) return

  var warned = Object.create(null)

  function warn(name) {
    if (warned[name]) return
    warned[name] = true
    console.warn('[felectron] 非 Electron 环境，已忽略 ' + name + '（该能力仅在桌面端可用）')
  }

  /**
   * invoke 里有少数通道的返回值在加载阶段就会被解构 / 遍历，
   * 这里给出形状正确的空值，避免占位实现再引出新的报错。
   */
  var invokeFallbacks = {
    // pages/float：拿主屏尺寸算菜单位置，浏览器里用视口近似
    'app:get-screen-rect': function () {
      return { primary: { width: window.innerWidth, height: window.innerHeight } }
    },
    'app:get-window-position': function () {
      return { x: 0, y: 0 }
    },
    'app:get-client-id': function () {
      return ''
    },
    'app:open-dialog': function () {
      return null
    },
    // stores/user：解构 token / info，返回 undefined 会二次抛错
    'user:get-user-detail': function () {
      return { token: '', info: undefined }
    },
    // stores/transmission：直接 forEach
    'upload:get-upload-tasks': function () {
      return []
    }
  }

  /** components/login/updater.vue 在拿不到 API 时展示的就是这份状态 */
  function disabledUpdateState() {
    return {
      status: 'disabled',
      currentVersion: '',
      message: '静态预览模式：更新功能仅在 Electron 桌面应用中可用。'
    }
  }

  function parseFilePath(target) {
    var text = String(target || '').replace(/\\/g, '/')
    var slash = text.lastIndexOf('/')
    var dir = slash >= 0 ? text.slice(0, slash) : ''
    var base = slash >= 0 ? text.slice(slash + 1) : text
    var dot = base.lastIndexOf('.')

    return {
      root: '',
      dir: dir,
      base: base,
      ext: dot > 0 ? base.slice(dot) : '',
      name: dot > 0 ? base.slice(0, dot) : base,
      size: 0,
      path: text
    }
  }

  window.electronAPI = {
    // ---- 渲染进程 → 主进程（单向）----
    send: function (channel) {
      warn('send(' + channel + ')')
    },

    // ---- 主进程 → 渲染进程（webContents.send），返回取消订阅函数 ----
    on: function (channel) {
      warn('on(' + channel + ')')
      return function () {}
    },

    // ---- 渲染进程 → 主进程（请求 / 响应）----
    invoke: function (channel) {
      warn('invoke(' + channel + ')')
      var fallback = invokeFallbacks[channel]
      return Promise.resolve(typeof fallback === 'function' ? fallback() : undefined)
    },

    // ---- 文件相关 ----
    getPathForFile: function (file) {
      warn('getPathForFile')
      return file && file.name ? file.name : ''
    },
    parseFilePath: function (file) {
      warn('parseFilePath')
      return Promise.resolve(parseFilePath(file))
    },

    // ---- 对话框 ----
    closeDialog: function (id) {
      warn('closeDialog(' + id + ')')
    },

    // ---- 悬浮窗抽帧海报暂存 ----
    setVideoPoster: function () {
      warn('setVideoPoster')
      return Promise.resolve(false)
    },
    takeVideoPoster: function () {
      warn('takeVideoPoster')
      return Promise.resolve(null)
    },

    // ---- 应用信息 / 存活探测 ----
    getAppInfo: function () {
      warn('getAppInfo')
      return Promise.resolve({
        name: 'Amy Station',
        version: '0.0.0',
        electron: '',
        chrome: '',
        node: '',
        platform: 'browser',
        arch: ''
      })
    },
    ping: function () {
      warn('ping')
      return Promise.resolve({ message: 'pong', timestamp: new Date().toISOString() })
    },

    // ---- 自动更新 ----
    getUpdateState: function () {
      warn('getUpdateState')
      return Promise.resolve(disabledUpdateState())
    },
    checkForUpdates: function () {
      warn('checkForUpdates')
      return Promise.resolve()
    },
    installUpdate: function () {
      warn('installUpdate')
      return Promise.resolve()
    },
    onUpdateState: function () {
      warn('onUpdateState')
      return function () {}
    }
  }
})()
