import 'vue-router'

declare module 'vue-router' {
  interface RouteMeta {
    dialog: DialogMeta
    requiresAuth?: boolean
    title?: string
    nameSpace?: string
    navbarTitleComponent?: Component
  }
}

declare module '#app' {
  // 扩展 PageMeta 接口
  interface PageMeta {
    colorMode?: 'light' | 'dark'
    immersiveSidebar?: boolean
    immersiveHeader?: boolean
    title?: string
    nameSpace?: string
    navbarTitleComponent?: Component
  }
}

// 必须导出，使类型扩展生效
export {}
