/**
 * @v-c/select、@v-c/overflow 等 antdv 底层依赖用 MessageChannel 调度宏任务，
 * 每次调用都新建端口且从不关闭。Node 下挂着 onmessage 的 MessagePort 会一直
 * 按住事件循环，导致 `nuxt generate` 输出完 prerender 结果后进程无法退出
 * （Nuxt CLI 会提示 "1 worker thread"）。
 *
 * 这里把服务端（prerender / dev SSR）全局 MessageChannel 的端口 unref：
 * 消息仍会正常投递，只是不再阻止进程退出。
 */
interface UnrefPort {
  unref?: () => void
}

export default defineNitroPlugin(() => {
  const NativeMessageChannel = globalThis.MessageChannel

  if (!NativeMessageChannel) return

  globalThis.MessageChannel = class extends NativeMessageChannel {
    constructor() {
      super()
      // 给 port.onmessage 赋值会把端口重新 ref，等到调用方的同步逻辑
      //（onmessage = ...; postMessage(...)）执行完后再 unref 才有效
      queueMicrotask(() => {
        ;(this.port1 as unknown as UnrefPort).unref?.()
        ;(this.port2 as unknown as UnrefPort).unref?.()
      })
    }
  }
})
