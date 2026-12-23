<script setup lang="ts">
import type { VideoPublisherVo } from '~/api/video-publisher';

const { row, loading = false } = defineProps<{
  row: VideoPublisherVo;
  loading?: boolean;
}>();

const emit = defineEmits<{
  edit: [row: VideoPublisherVo];
  delete: [row: VideoPublisherVo];
}>();
</script>

<template>
  <div class="video-publisher-row-actions">
    <UTooltip text="编辑">
      <UButton
        icon="solar:pen-new-square-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="video-publisher-row-actions__button"
        :loading="loading"
        :aria-label="`编辑 ${row.name}`"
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
        class="video-publisher-row-actions__button video-publisher-row-actions__button--danger"
        :disabled="loading"
        :aria-label="`删除 ${row.name}`"
        @click.stop="emit('delete', row)"
      />
    </UTooltip>
  </div>
</template>

<style scoped lang="scss">
.video-publisher-row-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;
  width: 100%;
  height: 100%;

  &__button {
    width: 26px;
    height: 26px;
    padding: 0;
    border-radius: 7px;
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
