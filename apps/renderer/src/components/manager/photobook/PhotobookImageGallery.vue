<script setup lang="ts">
import type { PhotobookImageVo } from '~/types/photobook';
import ImagePreview from '~/components/av/ImagePreview.vue';

const { images } = defineProps<{
  images: PhotobookImageVo[];
}>();

const previewOpen = ref(false);
const previewImage = ref<PhotobookImageVo | null>(null);
const previewSrc = computed(() => previewImage.value?.imageUrl ?? '');
const previewAlt = computed(() => previewImage.value?.caption || '写真集图片');

function openPreview(image: PhotobookImageVo): void {
  previewImage.value = image;
  previewOpen.value = true;
}
</script>

<template>
  <section class="photobook-image-gallery" aria-labelledby="photobook-image-gallery-title">
    <div class="photobook-image-gallery__head">
      <h2 id="photobook-image-gallery-title" class="photobook-image-gallery__title">本次上传</h2>
      <span class="photobook-image-gallery__count">{{ images.length }} 张</span>
    </div>

    <ul class="photobook-image-gallery__list">
      <li v-for="image in images" :key="image.id" class="photobook-image-gallery__item">
        <button
          type="button"
          class="photobook-image-gallery__card"
          :aria-label="`预览 ${image.caption || '图片'}`"
          @click="openPreview(image)"
        >
          <span class="photobook-image-gallery__thumb">
            <img
              :src="image.thumbUrl || image.imageUrl"
              alt=""
              loading="lazy"
              decoding="async"
              draggable="false"
            />
          </span>
          <span class="photobook-image-gallery__caption" :title="image.caption">
            {{ image.caption || '未命名图片' }}
          </span>
        </button>
      </li>
    </ul>

    <ImagePreview v-model:open="previewOpen" :src="previewSrc" :alt="previewAlt" />
  </section>
</template>

<style scoped lang="scss">
.photobook-image-gallery {
  display: flex;
  flex-direction: column;
  gap: 12px;

  &__head {
    display: flex;
    align-items: baseline;
    gap: 8px;
  }

  &__title {
    margin: 0;
    color: var(--ui-text-highlighted);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }

  &__count {
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
  }

  &__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__item {
    min-width: 0;
  }

  &__card {
    display: flex;
    flex-direction: column;
    gap: 6px;
    width: 100%;
    padding: 0;
    border: 0;
    background-color: transparent;
    text-align: left;
    cursor: zoom-in;

    &:focus-visible {
      outline: 2px solid var(--ui-primary);
      outline-offset: 2px;
      border-radius: 10px;
    }
  }

  &__thumb {
    display: block;
    width: 100%;
    aspect-ratio: 3 / 4;
    overflow: hidden;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
    box-shadow: inset 0 0 0 1px var(--ui-border);
    transition: box-shadow 140ms ease;

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__card:hover &__thumb {
    box-shadow:
      inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 45%, transparent),
      0 0 0 2px color-mix(in srgb, var(--ui-primary) 16%, transparent);
  }

  &__caption {
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .photobook-image-gallery__thumb {
    transition: none;
  }
}
</style>
