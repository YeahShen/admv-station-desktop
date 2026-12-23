<script setup lang="ts">
// 默认布局：主窗口的应用外壳，背景/文字跟随 Nuxt UI 的主题 token。
</script>

<template>
  <div class="w-full h-full">
    <layout-navbar />

    <div class="w-full h-[calc(100vh-var(--navbar-height))] flex">
      <layout-sidebar />

      <div class="h-full w-[calc(100vw-var(--sidebar-width))] pr-2 py-2">
        <NuxtPage />
      </div>
    </div>

    <TransmissionDrawer />
  </div>
</template>
