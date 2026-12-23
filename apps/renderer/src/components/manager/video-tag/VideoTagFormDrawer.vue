<script setup lang="ts">
import type { VideoTagVo } from '~/api/video-tag';
import type { VideoTagFormSavedPayload } from '~/composables/useVideoTagForm';
import {
  useVideoTagForm,
  VIDEO_TAG_COLOR_MAX_LENGTH,
  VIDEO_TAG_DESCRIPTION_MAX_LENGTH,
  VIDEO_TAG_TITLE_MAX_LENGTH,
} from '~/composables/useVideoTagForm';

const FORM_ID = 'video-tag-form';

const open = defineModel<boolean>('open', { required: true });
const { target } = defineProps<{ target: VideoTagVo | null }>();

const emit = defineEmits<{
  saved: [payload: VideoTagFormSavedPayload];
}>();

const titleInput = useTemplateRef('titleInput');
const { state, submitting, submitError, drawerTitle, resetForm, validate, submit } =
  useVideoTagForm(() => target);

const colorPreview = computed(() => state.color.trim());

const swatchStyle = computed(() =>
  colorPreview.value ? { backgroundColor: colorPreview.value } : undefined,
);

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

const numberUi = {
  base: 'text-[13px] rounded-lg',
};

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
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
      focusTitleInput();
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
    @after:enter="focusTitleInput"
  >
    <template #body>
      <div v-if="submitError" class="video-tag-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-tag-drawer__error-icon"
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
        class="video-tag-form"
        @submit="handleSubmit"
      >
        <UFormField label="标签名称" name="title" required :ui="fieldUi">
          <UInput
            ref="titleInput"
            v-model="state.title"
            name="title"
            placeholder="例如：4K"
            autocomplete="off"
            :maxlength="VIDEO_TAG_TITLE_MAX_LENGTH"
            aria-required="true"
            autofocus
            size="md"
            class="w-full"
            :ui="inputUi"
          />
        </UFormField>

        <div class="video-tag-form__row">
          <UFormField label="标签颜色" name="color" :ui="fieldUi">
            <template #hint>如 #FF6B6B，可留空</template>
            <UInput
              v-model="state.color"
              name="color"
              placeholder="#FF6B6B"
              autocomplete="off"
              :maxlength="VIDEO_TAG_COLOR_MAX_LENGTH"
              size="md"
              class="w-full"
              :ui="inputUi"
            >
              <template #leading>
                <span class="video-tag-form__swatch" :style="swatchStyle" aria-hidden="true" />
              </template>
            </UInput>
          </UFormField>

          <UFormField label="排序" name="sortOrder" :ui="fieldUi">
            <template #hint>越小越靠前</template>
            <UInputNumber
              v-model="state.sortOrder"
              name="sortOrder"
              :min="-2147483648"
              :max="2147483647"
              :step="1"
              size="md"
              class="w-full"
              :ui="numberUi"
            />
          </UFormField>
        </div>

        <UFormField label="描述" name="description" :ui="fieldUi">
          <UTextarea
            v-model="state.description"
            name="description"
            placeholder="标签用途或备注"
            autocomplete="off"
            :maxlength="VIDEO_TAG_DESCRIPTION_MAX_LENGTH"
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
.video-tag-drawer__error {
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

.video-tag-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-tag-form {
  display: flex;
  flex-direction: column;
  gap: 24px;

  &__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 148px;
    gap: 16px;
  }

  &__swatch {
    display: block;
    width: 14px;
    height: 14px;
    border-radius: 4px;
    background-color: var(--ui-bg-muted);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-text) 18%, transparent);
  }
}
</style>
