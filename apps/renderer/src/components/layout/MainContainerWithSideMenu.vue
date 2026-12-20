<script setup lang="ts"></script>

<template>
  <div class="w-full h-full flex gap-x-2">
    <div class="h-full w-55 shrink-0 bg-[#f6f7fb] dark:bg-[#18181b] rounded-xl overflow-hidden">
      <AvScrollbar>
        <slot name="side" />
      </AvScrollbar>
    </div>

    <div class="flex-1 h-full shrink-0 bg-[#f6f7fb] dark:bg-[#18181b] rounded-xl overflow-hidden">
      <AvScrollbar>
        <slot />
      </AvScrollbar>
    </div>
  </div>
</template>

<style lang="scss"></style>
