<script setup lang="ts">
import type { VideoTagVo } from '~/api/video-tag';

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  pending,
  error = '',
} = defineProps<{
  target: VideoTagVo | null;
  pending: boolean;
  error?: string;
}>();

const emit = defineEmits<{
  confirm: [];
}>();

const modalUi = {
  content: 'w-[460px] max-w-[calc(100vw-2rem)] rounded-2xl',
};

// Reka UI 只负责焦点陷阱并把外部内容 aria-hidden，不会补 aria-modal。
watch(
  open,
  (isOpen) => {
    if (!isOpen) return;
    void nextTick(() => {
      // Reka UI 用焦点陷阱和 aria-hidden 把背景移出无障碍树，但不输出 aria-modal。
      document
        .querySelector<HTMLElement>('[role="dialog"][data-slot="content"]')
        ?.setAttribute('aria-modal', 'true');
      document.querySelector<HTMLButtonElement>('.video-tag-delete__cancel')?.focus();
    });
  },
  { immediate: true },
);
</script>

<template>
  <UModal
    v-model:open="open"
    title="删除视频标签"
    :close="!pending"
    :dismissible="!pending"
    :ui="modalUi"
  >
    <template #body>
      <p class="video-tag-delete__confirm">
        确定删除“<strong>{{ target?.title ?? '' }}</strong
        >”吗？
      </p>
      <p class="video-tag-delete__warning">仍被视频引用的标签无法删除，删除后不可恢复。</p>

      <div v-if="error" class="video-tag-delete__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-tag-delete__error-icon"
          aria-hidden="true"
        />
        <span>{{ error }}</span>
      </div>
    </template>

    <template #footer>
      <UButton
        label="取消"
        color="neutral"
        variant="outline"
        size="md"
        class="video-tag-delete__cancel"
        :disabled="pending"
        @click="open = false"
      />
      <UButton
        label="删除"
        color="error"
        size="md"
        :loading="pending"
        :disabled="pending"
        @click="emit('confirm')"
      />
    </template>
  </UModal>
</template>

<style scoped lang="scss">
.video-tag-delete__confirm {
  margin: 0;
  color: var(--ui-text);
  font-size: 13px;
  line-height: 1.7;
  word-break: break-word;

  strong {
    color: var(--ui-text-highlighted);
    font-weight: 600;
  }
}

.video-tag-delete__warning {
  margin: 8px 0 0;
  color: var(--ui-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.video-tag-delete__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.video-tag-delete__error-icon {
  flex: none;
  margin-top: 1px;
}
</style>
