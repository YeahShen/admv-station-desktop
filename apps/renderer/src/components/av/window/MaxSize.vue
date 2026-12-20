<script setup lang="ts">
const isFullScreen = ref(false)
let offMaxSize: (() => void) | undefined

onMounted(() => {
  offMaxSize = window.electronAPI.on('app:main-window-is-max-size', (isFull: boolean) => {
    isFullScreen.value = isFull
  })
})

onUnmounted(() => {
  offMaxSize?.()
})

function setWindow() {
  if (!isFullScreen.value) {
    window.electronAPI.send('app:max-window')
  } else {
    window.electronAPI.send('app:restore-window')
  }
}
</script>

<template>
  <UButton
    class="no-drag"
    variant="ghost"
    :icon="isFullScreen ? 'amy:restore' : 'amy:full-screen'"
    color="neutral"
    aria-label="关闭窗口"
    @click="setWindow"
  />
</template>

<style lang="scss"></style>
