<script setup lang="ts">
import type { VideoPublisherVo } from '~/api/video-publisher';
import type { VideoPublisherFormSavedPayload } from '~/composables/useVideoPublisherForm';
import {
  useVideoPublisherForm,
  VIDEO_PUBLISHER_DESCRIPTION_MAX_LENGTH,
  VIDEO_PUBLISHER_NAME_MAX_LENGTH,
} from '~/composables/useVideoPublisherForm';

const FORM_ID = 'video-publisher-form';

const open = defineModel<boolean>('open', { required: true });
const { target } = defineProps<{ target: VideoPublisherVo | null }>();

const emit = defineEmits<{
  saved: [payload: VideoPublisherFormSavedPayload];
}>();

const nameInput = useTemplateRef('nameInput');
const { state, submitting, submitError, drawerTitle, resetForm, validate, submit } =
  useVideoPublisherForm(() => target);

const drawerUi = {
  content: 'w-[500px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  title: 'text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  container: 'mt-2',
  // 错误文案绝对定位到字段下方的留白里：出现/消失都不会改变字段高度，后续字段不跳动。
  error: 'absolute start-0 top-full mt-1 text-[12px] leading-[18px] whitespace-nowrap',
};

const inputUi = {
  base: 'text-[13px] rounded-lg',
};

const textareaUi = {
  base: 'text-[13px] rounded-lg',
};

function focusNameInput(): void {
  nameInput.value?.inputRef?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    void nextTick(() => {
      // Reka UI 用焦点陷阱和 aria-hidden 把背景移出无障碍树，但不输出 aria-modal。
      document
        .querySelector<HTMLElement>('[role="dialog"][data-slot="content"]')
        ?.setAttribute('aria-modal', 'true');
      focusNameInput();
    });
  },
  { immediate: true },
);

async function handleSubmit(): Promise<void> {
  const result = await submit();
  if (!result) return;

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
    @after:enter="focusNameInput"
  >
    <template #body>
      <div v-if="submitError" class="video-publisher-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-publisher-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <UForm
        :id="FORM_ID"
        :state="state"
        :validate="validate"
        :disabled="submitting"
        :loading-auto="false"
        class="video-publisher-form"
        @submit="handleSubmit"
      >
        <UFormField label="发行商名称" name="name" required :ui="fieldUi">
          <UInput
            ref="nameInput"
            v-model="state.name"
            name="name"
            placeholder="请输入发行商名称"
            autocomplete="off"
            :maxlength="VIDEO_PUBLISHER_NAME_MAX_LENGTH"
            aria-required="true"
            autofocus
            size="md"
            class="w-full"
            :ui="inputUi"
          />
        </UFormField>

        <UFormField label="描述" name="description" :ui="fieldUi">
          <UTextarea
            v-model="state.description"
            name="description"
            placeholder="发行商简介或备注"
            autocomplete="off"
            :maxlength="VIDEO_PUBLISHER_DESCRIPTION_MAX_LENGTH"
            :rows="4"
            size="md"
            class="w-full"
            :ui="textareaUi"
          />
        </UFormField>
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
        :form="FORM_ID"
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
.video-publisher-drawer__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 20px;
  padding: 12px 14px;
  border-radius: 10px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.video-publisher-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-publisher-form {
  display: flex;
  flex-direction: column;
  gap: 24px;
}
</style>
