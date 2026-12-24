<script setup lang="ts">
import type { UploadTaskOptions } from '@admv-station/shared-types';
import TransmissionTaskItem from './TaskItem.vue';

const {
  tasks,
  emptyIcon,
  emptyTitle,
  emptyDescription = '',
  pendingId = null,
} = defineProps<{
  tasks: UploadTaskOptions[];
  emptyIcon: string;
  emptyTitle: string;
  emptyDescription?: string;
  pendingId?: string | null;
}>();

const emit = defineEmits<{
  pause: [id: string];
  start: [id: string];
  delete: [id: string];
}>();
</script>

<template>
  <ul v-if="tasks.length" class="transmission-list">
    <TransmissionTaskItem
      v-for="task in tasks"
      :key="task.id"
      :task="task"
      :pending="pendingId === task.id"
      @pause="emit('pause', $event)"
      @start="emit('start', $event)"
      @delete="emit('delete', $event)"
    />
  </ul>

  <div v-else class="transmission-empty">
    <span class="transmission-empty__icon" aria-hidden="true">
      <UIcon :name="emptyIcon" size="20" />
    </span>
    <p class="transmission-empty__title">{{ emptyTitle }}</p>
    <p v-if="emptyDescription" class="transmission-empty__desc">{{ emptyDescription }}</p>
  </div>
</template>

<style scoped lang="scss">
.transmission-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.transmission-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  padding: 32px 0 24px;
  text-align: center;

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 40px;
    height: 40px;
    margin-bottom: 4px;
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--ui-text) 4%, transparent);
    color: var(--ui-text-muted);
  }

  &__title {
    margin: 0;
    color: var(--ui-text);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
  }

  &__desc {
    margin: 0;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.6;
  }
}
</style>
