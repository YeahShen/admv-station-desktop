<script setup lang="ts">
import type { PhotobookVo } from '~/types/photobook';
import ImagePreview from '~/components/av/ImagePreview.vue';

const { photobook, actressName } = defineProps<{
  photobook: PhotobookVo;
  actressName: string;
}>();

const coverFailed = ref(false);
const previewOpen = ref(false);
const showCover = computed(() => Boolean(photobook.coverUrl) && !coverFailed.value);
const coverAlt = computed(() => (photobook.title ? `${photobook.title} 封面` : '封面预览'));

watch(
  () => photobook.coverUrl,
  () => {
    coverFailed.value = false;
  },
);
</script>

<template>
  <section class="photobook-info" aria-label="写真集信息">
    <button
      v-if="showCover"
      type="button"
      class="photobook-info__cover photobook-info__cover--preview"
      aria-label="预览封面"
      @click="previewOpen = true"
    >
      <img :src="photobook.coverUrl" alt="" draggable="false" @error="coverFailed = true" />
    </button>
    <span v-else class="photobook-info__cover is-empty" aria-hidden="true">
      <NuxtIcon name="solar:gallery-circle-broken" :size="28" />
    </span>

    <div class="photobook-info__body">
      <h2 class="photobook-info__title">{{ photobook.title }}</h2>
      <p class="photobook-info__meta">
        <span>{{ actressName || '—' }}</span>
        <span aria-hidden="true">·</span>
        <span>{{ photobook.imageCount }} 张图片</span>
      </p>
      <span v-if="photobook.isFeatured === 1" class="photobook-info__badge">
        <NuxtIcon name="solar:star-bold" :size="12" aria-hidden="true" />
        精选
      </span>
    </div>

    <ImagePreview v-model:open="previewOpen" :src="photobook.coverUrl" :alt="coverAlt" />
  </section>
</template>

<style scoped lang="scss">
.photobook-info {
  display: flex;
  align-items: center;
  gap: 16px;
  min-width: 0;

  &__cover {
    display: inline-flex;
    flex: 0 0 84px;
    align-items: center;
    justify-content: center;
    width: 84px;
    height: 112px;
    overflow: hidden;
    border-radius: 10px;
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

  &__body {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;
  }

  &__title {
    max-width: 100%;
    margin: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__meta {
    display: flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
  }

  &__badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 8px;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--ui-primary) 14%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 32%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 70%, var(--ui-text-highlighted));
    font-size: 12px;
    font-weight: 500;
    line-height: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .photobook-info__cover {
    transition: none;
  }
}
</style>
