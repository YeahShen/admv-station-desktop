<script setup lang="ts">
import type { PhotobookVo } from '~/types/photobook';

const { row, loading = false } = defineProps<{
  row: PhotobookVo;
  loading?: boolean;
}>();

const emit = defineEmits<{
  manageImages: [row: PhotobookVo];
  edit: [row: PhotobookVo];
  delete: [row: PhotobookVo];
}>();
</script>

<template>
  <div class="photobook-row-actions">
    <UTooltip text="图片管理">
      <UButton
        icon="solar:gallery-wide-outline"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="photobook-row-actions__button"
        :aria-label="`管理 ${row.title} 的图片`"
        @click.stop="emit('manageImages', row)"
      />
    </UTooltip>

    <UTooltip text="编辑">
      <UButton
        icon="solar:pen-new-square-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="photobook-row-actions__button"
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
        class="photobook-row-actions__button photobook-row-actions__button--danger"
        :disabled="loading"
        :aria-label="`删除 ${row.title}`"
        @click.stop="emit('delete', row)"
      />
    </UTooltip>
  </div>
</template>

<style scoped lang="scss">
.photobook-row-actions {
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
