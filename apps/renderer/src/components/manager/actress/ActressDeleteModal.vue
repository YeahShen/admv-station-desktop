<script setup lang="ts">
import type { ActressVo } from '~/api/actress';

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  pending,
  error = '',
} = defineProps<{
  target: ActressVo | null;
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
      document
        .querySelector<HTMLElement>('[role="dialog"][data-slot="content"]')
        ?.setAttribute('aria-modal', 'true');
      document.querySelector<HTMLButtonElement>('.actress-delete__cancel')?.focus();
    });
  },
  { immediate: true },
);
</script>

<template>
  <UModal
    v-model:open="open"
    title="删除演员"
    :close="!pending"
    :dismissible="!pending"
    :ui="modalUi"
  >
    <template #body>
      <p class="actress-delete__confirm">
        确定删除“<strong>{{ target?.name ?? '' }}</strong
        >”吗？
      </p>
      <p class="actress-delete__warning">删除后不可恢复，演员的视频关联与头像也会一并清除。</p>

      <div v-if="error" class="actress-delete__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="actress-delete__error-icon"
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
        class="actress-delete__cancel"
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
.actress-delete__confirm {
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

.actress-delete__warning {
  margin: 8px 0 0;
  color: var(--ui-text-muted);
  font-size: 12px;
  line-height: 1.6;
}

.actress-delete__error {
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

.actress-delete__error-icon {
  flex: none;
  margin-top: 1px;
}
</style>
