<script setup lang="ts">
import type { ActressTypeVo } from '~/api/actress-type';

const { row } = defineProps<{ row: ActressTypeVo }>();

const emit = defineEmits<{
  edit: [row: ActressTypeVo];
  delete: [row: ActressTypeVo];
}>();
</script>

<template>
  <div class="actress-type-row-actions">
    <UTooltip text="编辑">
      <UButton
        icon="solar:pen-new-square-broken"
        color="neutral"
        variant="ghost"
        size="xs"
        square
        class="actress-type-row-actions__button"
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
        class="actress-type-row-actions__button actress-type-row-actions__button--danger"
        :aria-label="`删除 ${row.title}`"
        @click.stop="emit('delete', row)"
      />
    </UTooltip>
  </div>
</template>

<style scoped lang="scss">
.actress-type-row-actions {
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
