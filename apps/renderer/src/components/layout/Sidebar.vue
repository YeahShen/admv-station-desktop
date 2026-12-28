<script setup lang="ts">
const route = useRoute();
const appStore = useAppStore();
const transmission = useTransmissionStore();

const uploadBadge = computed(() => {
  const count = transmission.uploadList.length;
  if (!count) return '';
  return count > 99 ? '99+' : String(count);
});

type MenuItem = {
  icon: string;
  title: string;
  path: string;
  workspace: string;
  onclick?: () => void;
};

const topMenu: MenuItem[] = [
  {
    icon: 'solar:home-angle-2-broken',
    title: 'home',
    path: '/home',
    workspace: 'home',
    onclick: function () {
      navigateTo(this.path);
    },
  },
  {
    icon: 'solar:playback-speed-bold',
    title: 'film',
    path: '/film',
    workspace: 'film',
  },
  {
    icon: 'solar:camera-square-broken',
    title: 'photograph',
    path: '/photograph',
    workspace: 'photograph',
  },
  {
    icon: 'solar:map-arrow-square-broken',
    title: 'artist',
    path: '/artist',
    workspace: 'artist',
  },
  {
    icon: 'solar:incognito-broken',
    title: 'manager',
    path: '/manager',
    workspace: 'manager',
    onclick: function () {
      const path = appStore.routeHistoryCache.get('manager');
      if (path) navigateTo(path);
      else navigateTo('/manager');
    },
  },
];
</script>

<template>
  <div class="h-full w-(--sidebar-width) shrink-0 flex flex-col items-center justify-between drag">
    <div class="flex flex-col items-center mt-6">
      <div id="sidebar-top-menu" class="flex items-center flex-col gap-y-6">
        <UButton
          v-for="item in topMenu"
          :key="item.path"
          :icon="item.icon"
          variant="ghost"
          class="rounded-full cursor-pointer no-drag"
          :color="route.fullPath.startsWith(item.path) ? 'primary' : 'neutral'"
          @click="item.onclick?.()"
        ></UButton>
      </div>
    </div>

    <div class="flex flex-col pb-4 gap-y-4">
      <AvSwitchColorMode />

      <div class="relative">
        <UButton
          icon="solar:upload-square-broken"
          variant="ghost"
          color="neutral"
          class="rounded-full cursor-pointer no-drag"
          aria-label="上传任务"
          @click="transmission.setDrawerOpen(true)"
        ></UButton>
        <span v-if="uploadBadge" class="sidebar-upload-badge" aria-hidden="true">
          {{ uploadBadge }}
        </span>
      </div>

      <div>
        <UButton
          icon="solar:settings-broken"
          variant="ghost"
          :color="route.path === '/settings' ? 'primary' : 'neutral'"
          class="rounded-full cursor-pointer no-drag"
          aria-label="设置"
          @click="navigateTo('/settings')"
        ></UButton>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.sidebar-upload-badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 14px;
  height: 14px;
  padding: 0 4px;
  border-radius: 999px;
  background-color: var(--ui-primary);
  color: #3f2109;
  font-size: 9px;
  font-weight: 600;
  line-height: 14px;
  text-align: center;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
</style>
