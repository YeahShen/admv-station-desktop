<script setup lang="ts">
import type { VideoEpisodeVo } from '~/types/episode';

const { row } = defineProps<{ row: VideoEpisodeVo }>();

const stillFailed = ref(false);
const showStill = computed(() => Boolean(row.stillUrl) && !stillFailed.value);

watch(
  () => row.stillUrl,
  () => {
    stillFailed.value = false;
  },
);
</script>

<template>
  <div class="video-episode-title-cell">
    <span class="video-episode-title-cell__still" :class="{ 'is-empty': !showStill }">
      <img
        v-if="showStill"
        :src="row.stillUrl"
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        @error="stillFailed = true"
      />
      <NuxtIcon v-else name="solar:video-library-broken" :size="20" aria-hidden="true" />
    </span>
    <span class="video-episode-title-cell__title" :title="row.title">{{ row.title }}</span>
  </div>
</template>

<style scoped lang="scss">
.video-episode-title-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__still {
    display: inline-flex;
    flex: 0 0 64px;
    align-items: center;
    justify-content: center;
    width: 64px;
    aspect-ratio: 1.77;
    overflow: hidden;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 34%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-text-highlighted));

    &.is-empty {
      background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
      box-shadow: inset 0 0 0 1px var(--ui-border);
      color: var(--ui-text-dimmed);
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
