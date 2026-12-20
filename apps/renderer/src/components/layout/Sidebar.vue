<script setup lang="ts">
const route = useRoute();
const appStore = useAppStore();
// const transmission = useTransmissionStore()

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

      <div>
        <UButton
          icon="solar:upload-square-broken"
          variant="ghost"
          color="neutral"
          class="rounded-full cursor-pointer no-drag"
        ></UButton>
      </div>

      <div>
        <UButton
          icon="solar:settings-broken"
          variant="ghost"
          color="neutral"
          class="rounded-full cursor-pointer no-drag"
        ></UButton>
      </div>
    </div>
  </div>
</template>

<style lang="scss"></style>
