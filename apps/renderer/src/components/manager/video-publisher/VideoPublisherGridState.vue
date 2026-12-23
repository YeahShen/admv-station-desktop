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
      title: '没有匹配的发行商',
      description: '换个关键词试试。',
      action: '清空筛选',
    };
  }

  if (state === 'empty') {
    return {
      icon: 'solar:tag-outline',
      tone: 'primary',
      title: '还没有发行商',
      description: '先建一个发行商，供电影和剧集关联。',
      action: '新建发行商',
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
    class="video-publisher-grid-state"
    :class="`video-publisher-grid-state--${state}`"
    :role="isError ? 'alert' : 'status'"
    :aria-live="isError ? 'assertive' : 'polite'"
    :aria-busy="state === 'loading' || state === 'refreshing' ? 'true' : undefined"
  >
    <template v-if="state === 'loading'">
      <div class="video-publisher-grid-state__skeleton" aria-hidden="true">
        <div v-for="rowIndex in 6" :key="rowIndex" class="video-publisher-grid-state__skeleton-row">
          <span class="video-publisher-grid-state__skeleton-badge" />
          <span
            class="video-publisher-grid-state__skeleton-bar video-publisher-grid-state__skeleton-bar--name"
          />
          <span
            class="video-publisher-grid-state__skeleton-bar video-publisher-grid-state__skeleton-bar--description"
          />
          <span
            class="video-publisher-grid-state__skeleton-bar video-publisher-grid-state__skeleton-bar--creator"
          />
          <span
            class="video-publisher-grid-state__skeleton-bar video-publisher-grid-state__skeleton-bar--time"
          />
          <span
            class="video-publisher-grid-state__skeleton-bar video-publisher-grid-state__skeleton-bar--actions"
          />
        </div>
      </div>
      <span class="sr-only">正在加载发行商…</span>
    </template>

    <template v-else-if="state === 'refreshing'">
      <UIcon
        name="solar:refresh-outline"
        size="20"
        class="video-publisher-grid-state__spinner"
        aria-hidden="true"
      />
      <span class="sr-only">正在刷新发行商…</span>
    </template>

    <div v-else-if="copy" class="video-publisher-grid-state__message">
      <span
        class="video-publisher-grid-state__icon"
        :class="`video-publisher-grid-state__icon--${copy.tone}`"
        aria-hidden="true"
      >
        <NuxtIcon :name="copy.icon" :size="26" />
      </span>
      <h2 class="video-publisher-grid-state__title">{{ copy.title }}</h2>
      <p class="video-publisher-grid-state__description">{{ copy.description }}</p>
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
.video-publisher-grid-state {
  position: absolute;
  inset: 36px 0 0;
  z-index: 5;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  background-color: var(--video-publisher-surface);

  &--refreshing {
    align-items: center;
    justify-content: center;
    background-color: color-mix(in srgb, var(--video-publisher-surface) 62%, transparent);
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
    height: 46px;
    padding: 0 16px;
    border-top: 1px solid var(--ui-border);
    animation: video-publisher-skeleton-pulse 1.6s ease-in-out infinite;

    &:first-child {
      border-top: 0;
    }
  }

  &__skeleton-badge,
  &__skeleton-bar {
    display: block;
    flex: none;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-text) 9%, transparent);
  }

  &__skeleton-badge {
    width: 26px;
    height: 26px;
    border-radius: 8px;
  }

  &__skeleton-bar {
    height: 12px;

    &--name {
      width: 14%;
      min-width: 64px;
      max-width: 140px;
    }

    &--description {
      width: 22%;
      min-width: 80px;
      max-width: 180px;
    }

    &--creator {
      width: 88px;
      margin-inline-start: auto;
    }

    &--time {
      width: 104px;
    }

    &--actions {
      width: 56px;
    }
  }

  &__spinner {
    color: var(--ui-text-muted);
    animation: video-publisher-spin 900ms linear infinite;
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

@keyframes video-publisher-skeleton-pulse {
  0%,
  100% {
    opacity: 0.5;
  }
  50% {
    opacity: 1;
  }
}

@keyframes video-publisher-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-publisher-grid-state__skeleton-row {
    animation: none;
    opacity: 0.8;
  }

  .video-publisher-grid-state__spinner {
    animation: none;
  }
}
</style>
