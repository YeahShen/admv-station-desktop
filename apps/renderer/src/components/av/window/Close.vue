<script setup lang="ts">
// icon = ''
withDefaults(
  defineProps<{
    close?: () => any
  }>(),
  {
    close: () => {
      window.electronAPI.send('app:close-window')
    }
  }
)
</script>

<template>
  <!-- 点击必须落到 close 上：默认实现关闭当前窗口，弹窗场景由调用方传 useDialog().close 交回结果 -->
  <UButton
    class="no-drag"
    variant="ghost"
    icon="solar:close-bold"
    color="neutral"
    aria-label="关闭窗口"
    @click="close"
  />
</template>

<style lang="scss"></style>
