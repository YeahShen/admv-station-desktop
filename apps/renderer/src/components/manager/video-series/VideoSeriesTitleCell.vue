<script setup lang="ts">
import type { VideoSeriesVo } from '~/types/series';

const { row } = defineProps<{ row: VideoSeriesVo }>();

const coverFailed = ref(false);
const showCover = computed(() => Boolean(row.coverUrl) && !coverFailed.value);
const secondaryText = computed(() => row.description || row.serialNumber);

watch(
  () => row.coverUrl,
  () => {
    coverFailed.value = false;
  },
);
</script>

<template>
  <div class="video-series-title-cell">
    <span class="video-series-title-cell__cover" :class="{ 'is-empty': !showCover }">
      <img
        v-if="showCover"
        :src="row.coverUrl"
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        @error="coverFailed = true"
      />
      <NuxtIcon v-else name="solar:gallery-circle-broken" :size="20" aria-hidden="true" />
    </span>
    <span class="video-series-title-cell__text">
      <span class="video-series-title-cell__title" :title="row.title">{{ row.title }}</span>
      <span
        v-if="secondaryText"
        class="video-series-title-cell__description"
        :title="secondaryText"
      >
        {{ secondaryText }}
      </span>
    </span>
  </div>
</template>

<style scoped lang="scss">
.video-series-title-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__cover {
    display: inline-flex;
    flex: 0 0 42px;
    align-items: center;
    justify-content: center;
    width: 42px;
    height: 56px;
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

  &__text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  &__title {
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__description {
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
