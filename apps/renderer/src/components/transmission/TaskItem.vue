<script setup lang="ts">
import type { UploadTaskOptions } from '@admv-station/shared-types';
import {
  canPauseTask,
  canStartTask,
  formatBytes,
  formatTaskTime,
  getUploadFileIcon,
  getUploadedSize,
  getUploadProgress,
  getUploadStatusMeta,
} from '~/utils/transmission';

const { task, pending = false } = defineProps<{
  task: UploadTaskOptions;
  pending?: boolean;
}>();

const emit = defineEmits<{
  pause: [id: string];
  start: [id: string];
  delete: [id: string];
}>();

const meta = computed(() => getUploadStatusMeta(task.status));
const progress = computed(() => getUploadProgress(task));
const uploadedSize = computed(() => getUploadedSize(task));
const isFinished = computed(() => task.status === 'finish');
const isActive = computed(
  () => task.status === 'uploading' || task.status === 'checkChunk' || task.status === 'merge',
);
const fileIcon = computed(() => getUploadFileIcon(task));
const canPause = computed(() => canPauseTask(task.status));
const canStart = computed(() => canStartTask(task.status));
const displayTime = computed(() =>
  isFinished.value ? (task.finishTime ?? task.createdTime) : task.createdTime,
);

const progressTone = computed(() => {
  switch (task.status) {
    case 'uploading':
    case 'checkChunk':
      return 'info';
    case 'merge':
      return 'warning';
    case 'error':
      return 'error';
    default:
      return 'muted';
  }
});

const progressStyle = computed(() => ({ transform: `scaleX(${progress.value / 100})` }));
const percentClass = computed(() =>
  progressTone.value === 'muted' ? 'transmission-task__percent--muted' : '',
);
</script>

<template>
  <li class="transmission-task" :class="{ 'is-active': isActive }">
    <span class="transmission-task__icon" aria-hidden="true">
      <UIcon :name="fileIcon" size="18" />
    </span>

    <div class="transmission-task__main">
      <div class="transmission-task__head">
        <span class="transmission-task__title" :title="task.title">{{ task.title }}</span>
        <UBadge :label="meta.label" :color="meta.color" variant="subtle" size="sm" />
      </div>

      <div v-if="!isFinished" class="transmission-task__progress">
        <div
          class="transmission-task__track"
          role="progressbar"
          aria-valuemin="0"
          aria-valuemax="100"
          :aria-valuenow="progress"
          :aria-label="`${task.title} 上传进度`"
        >
          <span
            class="transmission-task__fill"
            :class="`transmission-task__fill--${progressTone}`"
            :style="progressStyle"
          />
        </div>
        <span class="transmission-task__percent" :class="percentClass">{{ progress }}%</span>
      </div>

      <p v-if="task.errorCause" class="transmission-task__error" role="alert">
        <span class="transmission-task__error-icon" aria-hidden="true">
          <UIcon name="solar:danger-circle-broken" size="14" />
        </span>
        <span class="transmission-task__error-text">{{ task.errorCause }}</span>
      </p>

      <div class="transmission-task__meta">
        <span v-if="isFinished">{{ formatBytes(task.size) }}</span>
        <span v-else>{{ formatBytes(uploadedSize) }} / {{ formatBytes(task.size) }}</span>
        <span :title="formatTaskTime(displayTime, 'YYYY-MM-DD HH:mm:ss')">
          {{ formatTaskTime(displayTime) }}
        </span>
      </div>
    </div>

    <div class="transmission-task__actions">
      <UTooltip v-if="canPause" text="暂停">
        <UButton
          icon="solar:pause-outline"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          class="transmission-task__action"
          :disabled="pending"
          :aria-label="`暂停 ${task.title}`"
          @click="emit('pause', task.id)"
        />
      </UTooltip>

      <UTooltip v-if="canStart" :text="task.status === 'error' ? '重试上传' : '继续上传'">
        <UButton
          icon="solar:play-outline"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          class="transmission-task__action"
          :disabled="pending"
          :aria-label="`${task.status === 'error' ? '重试上传' : '继续上传'} ${task.title}`"
          @click="emit('start', task.id)"
        />
      </UTooltip>

      <UTooltip text="删除">
        <UButton
          icon="solar:trash-bin-minimalistic-outline"
          color="neutral"
          variant="ghost"
          size="xs"
          square
          class="transmission-task__action transmission-task__action--danger"
          :disabled="pending"
          :aria-label="`删除 ${task.title}`"
          @click="emit('delete', task.id)"
        />
      </UTooltip>
    </div>
  </li>
</template>

<style scoped lang="scss">
.transmission-task {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  background-color: color-mix(in srgb, var(--ui-text) 4%, transparent);
  transition: background-color 140ms ease;

  &.is-active {
    background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
  }

  &.is-active .transmission-task__icon {
    color: var(--ui-text-highlighted);
  }

  &__icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 20px;
    height: 20px;
    margin-top: 1px;
    color: var(--ui-text-muted);
    transition: color 140ms ease;
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__title {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__progress {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 8px;
  }

  &__track {
    flex: 1;
    min-width: 0;
    height: 4px;
    border-radius: 999px;
    background-color: color-mix(in srgb, var(--ui-text) 8%, transparent);
    overflow: hidden;
  }

  &__fill {
    display: block;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    transform-origin: left center;
    transition: transform 160ms ease;

    &--info {
      background-color: var(--ui-info);
    }

    &--warning {
      background-color: var(--ui-warning);
    }

    &--error {
      background-color: var(--ui-error);
    }

    &--muted {
      background-color: color-mix(in srgb, var(--ui-text) 35%, transparent);
    }
  }

  &__percent {
    flex: none;
    min-width: 36px;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.4;
    text-align: right;
    font-variant-numeric: tabular-nums;
    transition: color 120ms ease;

    &--muted {
      color: var(--ui-text-muted);
      font-weight: 500;
    }
  }

  &__error {
    display: flex;
    align-items: flex-start;
    gap: 6px;
    margin: 8px 0 0;
    padding: 6px 8px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
    color: var(--ui-error);
    font-size: 11px;
    line-height: 1.5;
    user-select: text;
  }

  &__error-icon {
    display: inline-flex;
    flex: none;
    margin-top: 1px;
  }

  &__error-text {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 10px;
    margin-top: 6px;
    color: var(--ui-text-muted);
    font-size: 11px;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }

  &__actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 2px;
    margin-top: -2px;
  }

  &__action {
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

@media (prefers-reduced-motion: reduce) {
  .transmission-task,
  .transmission-task__icon,
  .transmission-task__fill,
  .transmission-task__percent {
    transition: none;
  }
}
</style>
