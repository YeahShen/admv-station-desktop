export const useAppStore = defineStore('appStore', () => {
  const route = useRoute();
  const routeHistoryCache = reactive(new Map<string, string>());

  function setRouteHistoryCache(key: string, path: string) {
    routeHistoryCache.set(key, path);
  }

  watch(
    route,
    (r) => {
      if (r.meta.nameSpace) setRouteHistoryCache(r.meta.nameSpace, r.fullPath);
    },
    { immediate: true, deep: true },
  );

  return {
    routeHistoryCache,
    setRouteHistoryCache,
  };
});
