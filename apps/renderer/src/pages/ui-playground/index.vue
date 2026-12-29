<script setup lang="ts">
import type { CoverValue } from '~/utils/cover';
import type { VideoValue } from '~/utils/video';

definePageMeta({
  layout: 'empty',
});

const cover = ref<CoverValue>(null);
const video = ref<VideoValue>(null);
</script>

<template>
  <div class="w-full h-full px-4 py-4">
    <div class="flex w-full max-w-60 flex-col gap-3.5">
      <UFormField name="cover">
        <AvCoverPicker v-model="cover" label="封面" />
      </UFormField>
      <UFormField name="video">
        <AvVideoPicker v-model="video" label="视频文件" required />
      </UFormField>
    </div>
  </div>
</template>
