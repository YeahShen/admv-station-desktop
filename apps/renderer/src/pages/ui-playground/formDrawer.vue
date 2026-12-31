<script setup lang="ts">
definePageMeta({
  layout: 'empty',
  colorMode: 'dark',
});

const open1 = ref(false);
const open2 = ref(false);
const open3 = ref(false);
const open4 = ref(false);
const open5 = ref(false);
const open6 = ref(false);
const open7 = ref(false);
</script>

<template>
  <div>
    <div class="flex flex-col gap-y-2 w-25">
      <UButton @click="open1 = true">video tag</UButton>
      <UButton @click="open2 = true">mosaic</UButton>
      <UButton @click="open3 = true">publisher</UButton>
      <UButton @click="open4 = true">create movie</UButton>
      <UButton @click="open5 = true">create series</UButton>
      <UButton @click="open6 = true">create vlog</UButton>
      <UButton @click="open7 = true">create episode</UButton>
    </div>

    <FormModifyVideoTag v-model:open="open1" />
    <FormModifyVideoMosiac v-model:open="open2" />
    <FormModifyVideoPublisher v-model:open="open3" />
    <FormModifyVLog v-model:open="open6" />
    <FormCreateMovie v-model:open="open4" />
    <FormCreateSeries v-model:open="open5" />
    <FormModifyEpisode v-model:open="open7" />

    <FormModifySeries />
  </div>
</template>

<style lang="scss"></style>
