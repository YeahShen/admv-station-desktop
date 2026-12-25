<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import type { PhotobookVo } from '~/types/photobook';
import type { PhotobookFormSavedPayload } from '~/composables/usePhotobookForm';
import { PHOTOBOOK_TITLE_MAX_LENGTH, usePhotobookForm } from '~/composables/usePhotobookForm';
import { NO_PHOTOBOOK_ACTRESS_VALUE } from '~/utils/photobook';
import PhotobookCoverField from './PhotobookCoverField.vue';

const formId = useId();

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  actresses,
  optionsLoading = false,
  optionsError = '',
} = defineProps<{
  target: PhotobookVo | null;
  actresses: ActressVo[];
  optionsLoading?: boolean;
  optionsError?: string;
}>();

const emit = defineEmits<{
  saved: [payload: PhotobookFormSavedPayload];
  retryOptions: [];
}>();

const {
  state,
  submitting,
  submitError,
  coverError,
  coverFileName,
  previewUrl,
  hasCover,
  drawerTitle,
  resetForm,
  validate,
  acceptCoverFile,
  clearCoverError,
  submit,
} = usePhotobookForm(() => target);

const actressItems = computed(() => {
  const items = [
    { label: '请选择演员', value: NO_PHOTOBOOK_ACTRESS_VALUE },
    ...actresses.map((actress) => ({ label: actress.name, value: actress.id })),
  ];
  const currentActressId = state.actressId;

  // 当前已关联的演员不在选项列表里时仍保留，避免编辑时下拉显示为空。
  if (
    currentActressId &&
    currentActressId !== NO_PHOTOBOOK_ACTRESS_VALUE &&
    !items.some((item) => item.value === currentActressId)
  ) {
    items.push({ label: `演员 #${currentActressId}`, value: currentActressId });
  }

  return items;
});

const drawerUi = {
  content:
    'photobook-drawer__content w-[560px] max-w-[calc(100vw-2rem)] h-full max-h-screen rounded-none',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'photobook-drawer__header shrink-0 border-b border-default px-6 py-4',
  title: 'text-[17px] font-semibold',
  body: 'photobook-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5',
  footer:
    'photobook-drawer__footer shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  container: 'mt-1.5',
  // 错误文案对齐到标签行右端：不占用表单高度，也不会压到下一项。
  error: 'absolute end-0 -top-6 mt-0 text-[12px] leading-[18px] whitespace-nowrap',
};

const inputUi = {
  base: 'text-[13px] rounded-lg',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.photobook-form__title input')?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    void nextTick(() => {
      if (!import.meta.client) return;
      // Reka UI 只负责焦点陷阱并把外部内容 aria-hidden，不会补 aria-modal。
      document
        .querySelector<HTMLElement>('.photobook-drawer__content')
        ?.setAttribute('aria-modal', 'true');
      focusTitleInput();
    });
  },
  { immediate: true },
);

async function handleSubmit(): Promise<void> {
  if (submitting.value) return;

  const result = await submit();

  if (!result) {
    if (coverError.value) {
      document.querySelector<HTMLElement>('.photobook-cover-field__choose')?.focus();
    }
    return;
  }

  emit('saved', result);
  open.value = false;
}
</script>

<template>
  <UDrawer
    v-model:open="open"
    direction="right"
    :title="drawerTitle"
    :handle="false"
    :handle-only="true"
    :close="!submitting"
    :dismissible="!submitting"
    :ui="drawerUi"
    @after:enter="focusTitleInput"
  >
    <template #title>
      <span class="photobook-drawer__title">
        <span class="photobook-drawer__title-mark" aria-hidden="true" />
        {{ drawerTitle }}
      </span>
    </template>

    <template #body>
      <div v-if="submitError" class="photobook-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="photobook-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <div v-if="optionsError" class="photobook-drawer__warning" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="photobook-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="photobook-drawer__warning-text">{{ optionsError }}</span>
        <UButton
          label="重试"
          color="neutral"
          variant="outline"
          size="xs"
          :disabled="optionsLoading"
          @click="emit('retryOptions')"
        />
      </div>

      <UForm
        :id="formId"
        :state="state"
        :validate="validate"
        :disabled="submitting"
        :loading-auto="false"
        class="photobook-form"
        @submit="handleSubmit"
      >
        <PhotobookCoverField
          :preview-url="previewUrl"
          :has-cover="hasCover"
          :required="!target"
          :disabled="submitting"
          :error="coverError"
          :file-name="coverFileName"
          @pick="clearCoverError"
          @file="acceptCoverFile"
        />

        <UFormField label="标题" name="title" required :ui="fieldUi">
          <UInput
            v-model="state.title"
            class="photobook-form__title w-full"
            name="title"
            autocomplete="off"
            :maxlength="PHOTOBOOK_TITLE_MAX_LENGTH"
            aria-required="true"
            autofocus
            size="md"
            :ui="inputUi"
          />
        </UFormField>

        <UFormField label="演员" name="actressId" required :ui="fieldUi">
          <USelect
            v-model="state.actressId"
            name="actressId"
            :items="actressItems"
            :loading="optionsLoading"
            aria-label="选择演员"
            size="md"
            class="w-full"
            :ui="selectUi"
          />
        </UFormField>

        <USwitch
          v-model="state.isFeatured"
          class="photobook-form__featured"
          label="设为精选"
          :disabled="submitting"
        />
      </UForm>
    </template>

    <template #footer>
      <UButton
        label="取消"
        color="neutral"
        variant="outline"
        size="md"
        :disabled="submitting"
        @click="open = false"
      />
      <UButton
        type="submit"
        :form="formId"
        label="保存"
        color="primary"
        size="md"
        class="av-primary-button"
        :loading="submitting"
        :disabled="submitting"
      />
    </template>
  </UDrawer>
</template>

<style scoped lang="scss">
:global(.photobook-drawer__header) {
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg));
}

:global(.photobook-drawer__footer) {
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--ui-bg));
}

:global(.photobook-drawer__body) {
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.photobook-drawer__body::-webkit-scrollbar) {
  width: 8px;
}

:global(.photobook-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background-color: var(--ui-scrollbar-muted);
}

:global(.photobook-drawer__body::-webkit-scrollbar-thumb:hover) {
  background-color: var(--ui-scrollbar-toned);
}

.photobook-drawer__title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.photobook-drawer__title-mark {
  flex: none;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background-color: var(--ui-primary);
}

.photobook-drawer__error,
.photobook-drawer__warning {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 12px 14px;
  border-radius: 10px;
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.photobook-drawer__error {
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
}

.photobook-drawer__warning {
  align-items: center;
  background-color: color-mix(in srgb, var(--ui-warning) 10%, transparent);
  color: color-mix(in srgb, var(--ui-warning) 75%, var(--ui-text-highlighted));
}

.photobook-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.photobook-drawer__warning-text {
  flex: 1;
  min-width: 0;
}

.photobook-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
</style>
