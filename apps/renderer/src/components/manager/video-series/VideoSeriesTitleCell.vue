<script setup lang="ts">
import type { VideoSeriesVo } from '~/types/series';
import ImagePreview from '~/components/av/ImagePreview.vue';

const { row } = defineProps<{ row: VideoSeriesVo }>();

const coverFailed = ref(false);
const previewOpen = ref(false);
const showCover = computed(() => Boolean(row.coverUrl) && !coverFailed.value);
const secondaryText = computed(() => row.description || row.serialNumber);
const coverAlt = computed(() => (row.title ? `${row.title} 封面` : '封面预览'));
const previewLabel = computed(() => (row.title ? `预览 ${row.title} 的封面` : '预览封面'));

watch(
  () => row.coverUrl,
  () => {
    coverFailed.value = false;
  },
);
</script>

<template>
  <div class="video-series-title-cell">
    <button
      v-if="showCover"
      type="button"
      class="video-series-title-cell__cover video-series-title-cell__cover--preview"
      :aria-label="previewLabel"
      @click="previewOpen = true"
    >
      <img
        :src="row.coverUrl"
        alt=""
        loading="lazy"
        decoding="async"
        draggable="false"
        @error="coverFailed = true"
      />
    </button>
    <span v-else class="video-series-title-cell__cover is-empty">
      <NuxtIcon name="solar:gallery-circle-broken" :size="20" aria-hidden="true" />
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
    <ImagePreview v-model:open="previewOpen" :src="row.coverUrl" :alt="coverAlt" />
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
    transition: box-shadow 140ms ease;

    &.is-empty {
      background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
      box-shadow: inset 0 0 0 1px var(--ui-border);
      color: var(--ui-text-dimmed);
    }

    &--preview {
      padding: 0;
      border: 0;
      cursor: zoom-in;

      &:hover {
        box-shadow:
          inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 60%, transparent),
          0 0 0 2px color-mix(in srgb, var(--ui-primary) 16%, transparent);
      }

      &:focus-visible {
        outline: 2px solid var(--ui-primary);
        outline-offset: 2px;
      }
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

@media (prefers-reduced-motion: reduce) {
  .video-series-title-cell__cover {
    transition: none;
  }
}
</style>
