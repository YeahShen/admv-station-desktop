<script setup lang="ts">
const route = useRoute();

function toSetting() {
  navigateTo('/login/settings');
}

function back() {
  navigateTo('/login');
}
</script>

<template>
  <div class="w-full h-full">
    <div class="w-full absolute flex justify-between items-center drag z-20">
      <div></div>

      <div class="w-fit items-center flex py-2.5 px-3 gap-x-4 no-drag z-999">
        <UButton
          class="no-drag"
          icon="solar:settings-minimalistic-broken"
          variant="ghost"
          color="neutral"
          aria-label="设置"
          @click="toSetting"
        />

        <AvWindowMinSize />

        <AvWindowClose />
      </div>
    </div>

    <NuxtPage />
  </div>
</template>

<style lang="scss"></style>
