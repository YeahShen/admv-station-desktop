<script setup lang="ts">
import type { VideoTagVo } from '~/api/video-tag';

const { row } = defineProps<{ row: VideoTagVo }>();

const initial = computed(() => Array.from(row.title.trim())[0]?.toUpperCase() ?? '?');

const badgeStyle = computed(() => {
  const color = row.color.trim();
  return color ? { '--video-tag-accent': color } : undefined;
});
</script>

<template>
  <div class="video-tag-name">
    <span class="video-tag-name__badge" :style="badgeStyle" aria-hidden="true">{{ initial }}</span>
    <span class="video-tag-name__text" :title="row.title">{{ row.title }}</span>
  </div>
</template>

<style scoped lang="scss">
.video-tag-name {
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
    background-color: color-mix(
      in srgb,
      var(--video-tag-accent, var(--ui-primary)) 16%,
      transparent
    );
    box-shadow: inset 0 0 0 1px
      color-mix(in srgb, var(--video-tag-accent, var(--ui-primary)) 42%, transparent);
    color: color-mix(
      in srgb,
      var(--video-tag-accent, var(--ui-primary)) 55%,
      var(--ui-text-highlighted)
    );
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
