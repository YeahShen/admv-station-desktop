<script setup lang="ts"></script>

<template>
  <div class="w-full h-full">
    <layout-navbar />

    <div class="w-full h-[calc(100vh-var(--navbar-height))] flex">
      <layout-sidebar />

      <div class="h-full w-[calc(100vw-var(--sidebar-width))] pr-2 py-2">
        <NuxtPage />
      </div>
    </div>
  </div>
</template>
