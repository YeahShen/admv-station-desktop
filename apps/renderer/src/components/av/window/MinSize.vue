<script setup lang="ts">
function mini() {
  window.electronAPI.send('app:min-window')
}
</script>

<template>
  <UButton
    class="no-drag"
    variant="ghost"
    icon="solar:minus-bold"
    color="neutral"
    aria-label="最小化窗口"
    @click="mini"
  />
</template>

<style lang="scss"></style>
