import type { NitroFetchOptions, NitroFetchRequest } from 'nitropack'
import type { UseFetchOptions } from 'nuxt/app'

// 这里转发的是 plugins/request.ts 里 $fetch.create() 出来的实例，只吃普通对象；
// UseFetchOptions 里的 method 等字段允许 Ref，$fetch 不接受，两者不能混用。
export function $request<T>(url: string, options: NitroFetchOptions<NitroFetchRequest> = {}) {
  return useNuxtApp().$request<T>(url, {
    ...options,
    onResponseError: ({ response }) => {}
  })
}

export function useRequest<T>(url: string | (() => string), options: UseFetchOptions<T> = {}) {
  return useFetch(url, {
    ...options,
    $fetch: useNuxtApp().$request
  })
}
