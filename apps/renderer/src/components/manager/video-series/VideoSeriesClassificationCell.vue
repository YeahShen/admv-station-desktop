<script setup lang="ts">
import type { VideoSeriesVo } from '~/types/series';

const { row } = defineProps<{ row: VideoSeriesVo }>();

const primaryText = computed(() =>
  [row.language?.name, row.country?.name].filter((text) => Boolean(text)).join(' · '),
);
const secondaryText = computed(() =>
  [row.mosaicType?.title, row.publisher?.name].filter((text) => Boolean(text)).join(' · '),
);
const fullTitle = computed(
  () => [primaryText.value, secondaryText.value].filter(Boolean).join(' ｜ ') || '—',
);
</script>

<template>
  <div class="video-series-classification" :title="fullTitle">
    <span v-if="primaryText" class="video-series-classification__primary">
      {{ primaryText }}
    </span>
    <span
      v-if="secondaryText"
      :class="
        primaryText
          ? 'video-series-classification__secondary'
          : 'video-series-classification__primary'
      "
    >
      {{ secondaryText }}
    </span>
    <span v-if="!primaryText && !secondaryText" class="video-series-classification__empty">
      —
    </span>
  </div>
</template>

<style scoped lang="scss">
.video-series-classification {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__primary {
    overflow: hidden;
    color: var(--ui-text-toned);
    font-size: 12px;
    font-weight: 500;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__secondary {
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 11px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__empty {
    color: var(--ui-text-dimmed);
    font-size: 12px;
  }
}
</style>
