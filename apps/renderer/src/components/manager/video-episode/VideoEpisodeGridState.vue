<script setup lang="ts">
type GridState = 'loading' | 'refreshing' | 'empty' | 'filtered-empty' | 'error';

const { state, message = '' } = defineProps<{
  state: GridState;
  message?: string;
}>();

const emit = defineEmits<{
  retry: [];
  create: [];
  clearFilter: [];
}>();

interface StateCopy {
  icon: string;
  tone: 'primary' | 'error';
  title: string;
  description: string;
  action: string;
}

const copy = computed<StateCopy | null>(() => {
  if (state === 'error') {
    return {
      icon: 'solar:danger-circle-outline',
      tone: 'error',
      title: '列表加载失败',
      description: message || '请稍后重试。',
      action: '重试',
    };
  }

  if (state === 'filtered-empty') {
    return {
      icon: 'solar:magnifier-outline',
      tone: 'primary',
      title: '没有匹配的分集',
      description: '调整筛选条件后再试。',
      action: '清空筛选',
    };
  }

  if (state === 'empty') {
    return {
      icon: 'solar:video-library-broken',
      tone: 'primary',
      title: '还没有分集',
      description: '先创建一个分集，完善标题与集号。',
      action: '新建分集',
    };
  }

  return null;
});

const isError = computed(() => state === 'error');

function handleAction(): void {
  if (state === 'error') {
    emit('retry');
  } else if (state === 'empty') {
    emit('create');
  } else if (state === 'filtered-empty') {
    emit('clearFilter');
  }
}
</script>

<template>
  <div
    class="video-episode-grid-state"
    :class="`video-episode-grid-state--${state}`"
    :role="isError ? 'alert' : 'status'"
    :aria-live="isError ? 'assertive' : 'polite'"
    :aria-busy="state === 'loading' || state === 'refreshing' ? 'true' : undefined"
  >
    <template v-if="state === 'loading'">
      <div class="video-episode-grid-state__skeleton" aria-hidden="true">
        <div v-for="rowIndex in 5" :key="rowIndex" class="video-episode-grid-state__skeleton-row">
          <span class="video-episode-grid-state__skeleton-still" />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--name"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--number"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--wide"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--meta"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--meta"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--time"
          />
          <span
            class="video-episode-grid-state__skeleton-bar video-episode-grid-state__skeleton-bar--actions"
          />
        </div>
      </div>
      <span class="sr-only">正在加载分集…</span>
    </template>

    <template v-else-if="state === 'refreshing'">
      <UIcon
        name="solar:refresh-outline"
        size="20"
        class="video-episode-grid-state__spinner"
        aria-hidden="true"
      />
      <span class="sr-only">正在刷新分集…</span>
    </template>

    <div v-else-if="copy" class="video-episode-grid-state__message">
      <span
        class="video-episode-grid-state__icon"
        :class="`video-episode-grid-state__icon--${copy.tone}`"
        aria-hidden="true"
      >
        <NuxtIcon :name="copy.icon" :size="26" />
      </span>
      <h2 class="video-episode-grid-state__title">{{ copy.title }}</h2>
      <p class="video-episode-grid-state__description">{{ copy.description }}</p>
      <UButton
        :label="copy.action"
        size="md"
        :color="state === 'empty' ? 'primary' : 'neutral'"
        :variant="state === 'empty' ? 'solid' : 'outline'"
        :class="state === 'empty' ? 'av-primary-button' : undefined"
        @click="handleAction"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-episode-grid-state {
  position: absolute;
  inset: 36px 0 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background-color: var(--video-episode-surface);

  &--refreshing {
    align-items: center;
    justify-content: center;
    background-color: color-mix(in srgb, var(--video-episode-surface) 62%, transparent);
    backdrop-filter: blur(1px);
  }

  &__skeleton {
    flex: 1;
    overflow: hidden;
  }

  &__skeleton-row {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 66px;
    padding: 0 16px;
    border-top: 1px solid var(--ui-border);
    animation: video-episode-skeleton-pulse 1.6s ease-in-out infinite;

    &:first-child {
      border-top: 0;
    }
  }

  &__skeleton-still,
  &__skeleton-bar {
    display: block;
    flex: none;
    background-color: color-mix(in srgb, var(--ui-text) 9%, transparent);
  }

  &__skeleton-still {
    width: 64px;
    aspect-ratio: 1.77;
    border-radius: 8px;
  }

  &__skeleton-bar {
    height: 12px;
    border-radius: 10px;

    &--name {
      width: 16%;
      min-width: 76px;
      max-width: 150px;
    }

    &--number {
      width: 32px;
    }

    &--wide {
      width: 14%;
      min-width: 64px;
      max-width: 130px;
    }

    &--meta {
      width: 54px;
    }

    &--time {
      width: 76px;
    }

    &--actions {
      width: 56px;
      margin-inline-start: auto;
    }
  }

  &__spinner {
    color: var(--ui-text-muted);
    animation: video-episode-spin 900ms linear infinite;
  }

  &__message {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    padding: 24px;
    text-align: center;
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 52px;
    height: 52px;
    margin-bottom: 6px;
    border-radius: 999px;

    &--primary {
      background-color: color-mix(in srgb, var(--ui-primary) 12%, transparent);
      color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    }

    &--error {
      background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
      color: var(--ui-error);
    }
  }

  &__title {
    margin: 0;
    color: var(--ui-text-highlighted);
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
  }

  &__description {
    max-width: 340px;
    margin: 0 0 10px;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.6;
  }
}

@keyframes video-episode-skeleton-pulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

@keyframes video-episode-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-episode-grid-state__skeleton-row {
    animation: none;
    opacity: 0.8;
  }

  .video-episode-grid-state__spinner {
    animation: none;
  }
}
</style>
