<script setup lang="ts">
import type { VideoVlogVo } from '~/types/vlog';

const { row, loading = false } = defineProps<{
  row: VideoVlogVo;
  loading?: boolean;
}>();

const emit = defineEmits<{
  edit: [row: VideoVlogVo];
  delete: [row: VideoVlogVo];
}>();
</script>

<template>
  <div class="video-vlog-row-actions">
    <UTooltip text="编辑">
      <UButton
        icon="solar:pen-new-square-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="video-vlog-row-actions__button"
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
        class="video-vlog-row-actions__button video-vlog-row-actions__button--danger"
        :disabled="loading"
        :aria-label="`删除 ${row.title}`"
        @click.stop="emit('delete', row)"
      />
    </UTooltip>
  </div>
</template>

<style scoped lang="scss">
.video-vlog-row-actions {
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
