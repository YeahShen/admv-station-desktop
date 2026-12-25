<script setup lang="ts">
import type { PhotobookFeatured } from '~/types/photobook';

const { value } = defineProps<{ value: PhotobookFeatured }>();
</script>

<template>
  <span class="photobook-featured-cell" :class="{ 'is-featured': value === 1 }">
    <NuxtIcon v-if="value === 1" name="solar:star-bold" :size="12" aria-hidden="true" />
    {{ value === 1 ? '精选' : '普通' }}
  </span>
</template>

<style scoped lang="scss">
.photobook-featured-cell {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 100%;
  color: var(--ui-text-muted);
  font-size: 12px;
  line-height: 1;
  white-space: nowrap;

  &.is-featured {
    height: auto;
    padding: 5px 8px;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--ui-primary) 14%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 32%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 70%, var(--ui-text-highlighted));
    font-weight: 500;
  }
}
</style>
