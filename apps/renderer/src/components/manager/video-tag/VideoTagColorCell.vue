<script setup lang="ts">
import type { VideoTagVo } from '~/api/video-tag';

const { row } = defineProps<{ row: VideoTagVo }>();

const colorText = computed(() => row.color.trim());

const swatchStyle = computed(() =>
  colorText.value ? { backgroundColor: colorText.value } : undefined,
);
</script>

<template>
  <div class="video-tag-color">
    <template v-if="colorText">
      <span class="video-tag-color__swatch" :style="swatchStyle" aria-hidden="true" />
      <span class="video-tag-color__value" :title="colorText">{{ colorText }}</span>
    </template>
    <span v-else class="video-tag-color__empty">—</span>
  </div>
</template>

<style scoped lang="scss">
.video-tag-color {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__swatch {
    display: block;
    flex: 0 0 14px;
    width: 14px;
    height: 14px;
    border-radius: 4px;
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-text) 18%, transparent);
  }

  &__value {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  &__empty {
    color: var(--ui-text-dimmed);
    font-size: 12px;
  }
}
</style>
