<script setup lang="ts">
import type { MovieChipItem } from '~/types/movie';

const { items, maxVisible = 2 } = defineProps<{
  items: MovieChipItem[];
  maxVisible?: number;
}>();

const visible = computed(() => items.slice(0, Math.max(0, maxVisible)));
const hiddenCount = computed(() => Math.max(0, items.length - visible.value.length));
const fullTitle = computed(() => items.map((item) => item.label).join('、'));

function chipStyle(color?: string): Record<string, string> | undefined {
  const value = color?.trim();
  return value ? { '--video-movie-chip-color': value } : undefined;
}
</script>

<template>
  <div class="video-movie-chips" :title="fullTitle || undefined">
    <template v-if="items.length">
      <span
        v-for="item in visible"
        :key="item.id"
        class="video-movie-chips__chip"
        :style="chipStyle(item.color)"
        :title="item.label"
      >
        {{ item.label }}
      </span>
      <span v-if="hiddenCount > 0" class="video-movie-chips__more" :title="fullTitle">
        +{{ hiddenCount }}
      </span>
    </template>
    <span v-else class="video-movie-chips__empty">—</span>
  </div>
</template>

<style scoped lang="scss">
.video-movie-chips {
  display: flex;
  align-items: center;
  gap: 3px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__chip {
    display: inline-block;
    flex: 0 1 auto;
    max-width: 86px;
    overflow: hidden;
    padding: 2px 6px;
    border-radius: 6px;
    background-color: color-mix(
      in srgb,
      var(--video-movie-chip-color, var(--ui-text-muted)) 10%,
      transparent
    );
    box-shadow: inset 0 0 0 1px
      color-mix(in srgb, var(--video-movie-chip-color, var(--ui-text-muted)) 30%, transparent);
    color: color-mix(
      in srgb,
      var(--video-movie-chip-color, var(--ui-text-muted)) 55%,
      var(--ui-text-highlighted)
    );
    font-size: 11px;
    line-height: 16px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__more {
    flex: none;
    color: var(--ui-text-muted);
    font-size: 11px;
    line-height: 16px;
    font-variant-numeric: tabular-nums;
  }

  &__empty {
    color: var(--ui-text-dimmed);
    font-size: 12px;
  }
}
</style>
