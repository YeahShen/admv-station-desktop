<script setup lang="ts">
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';

const { row } = defineProps<{ row: VideoMosaicTypeVo }>();

const initial = computed(() => Array.from(row.title.trim())[0]?.toUpperCase() ?? '?');
</script>

<template>
  <div class="video-mosaic-type-name">
    <span class="video-mosaic-type-name__badge" aria-hidden="true">{{ initial }}</span>
    <span class="video-mosaic-type-name__text" :title="row.title">{{ row.title }}</span>
  </div>
</template>

<style scoped lang="scss">
.video-mosaic-type-name {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__badge {
    display: inline-flex;
    flex: 0 0 26px;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--ui-primary) 14%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 38%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    font-size: 12px;
    font-weight: 600;
    line-height: 1;
  }

  &__text {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
