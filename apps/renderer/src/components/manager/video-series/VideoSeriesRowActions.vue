<script setup lang="ts">
import type { VideoSeriesVo } from '~/types/series';

const { row, loading = false } = defineProps<{
  row: VideoSeriesVo;
  loading?: boolean;
}>();

const emit = defineEmits<{
  viewEpisodes: [row: VideoSeriesVo];
  edit: [row: VideoSeriesVo];
  delete: [row: VideoSeriesVo];
}>();
</script>

<template>
  <div class="video-series-row-actions">
    <UTooltip text="查看分集">
      <UButton
        icon="solar:playlist-minimalistic-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="video-series-row-actions__button"
        :disabled="loading"
        :aria-label="`查看 ${row.title} 的分集`"
        @click.stop="emit('viewEpisodes', row)"
      />
    </UTooltip>

    <UTooltip text="编辑">
      <UButton
        icon="solar:pen-new-square-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="video-series-row-actions__button"
        :loading="loading"
        :aria-label="`编辑 ${row.title}`"
        @click.stop="emit('edit', row)"
      />
    </UTooltip>

    <UTooltip text="删除">
      <UButton
        icon="solar:trash-bin-trash-outline"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="video-series-row-actions__button video-series-row-actions__button--danger"
        :disabled="loading"
        :aria-label="`删除 ${row.title}`"
        @click.stop="emit('delete', row)"
      />
    </UTooltip>
  </div>
</template>

<style scoped lang="scss">
.video-series-row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  width: 100%;
  height: 100%;

  &__button {
    width: 28px;
    height: 28px;
    padding: 0;
    border-radius: 8px;
    justify-content: center;

    &:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
      outline-offset: 1px;
    }

    &--danger:hover,
    &--danger:focus-visible {
      background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
      color: var(--ui-error);
    }
  }
}
</style>
