<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import {
  createVideoMosaicType,
  getVideoMosaicTypeErrorMessage,
  updateVideoMosaicType,
} from '~/api/video-mosaic-type';

const TITLE_MAX_LENGTH = 255;
const FORM_ID = 'video-mosaic-type-form';

interface FormState {
  title: string;
}

const open = defineModel<boolean>('open', { required: true });
const { target } = defineProps<{ target: VideoMosaicTypeVo | null }>();

const emit = defineEmits<{
  saved: [payload: { item: VideoMosaicTypeVo; mode: 'create' | 'edit' }];
}>();

const titleInput = useTemplateRef('titleInput');
const state = reactive<FormState>({ title: '' });
const submitting = ref(false);
const submitError = ref('');

const isEditing = computed(() => target !== null);
const drawerTitle = computed(() => (isEditing.value ? '编辑马赛克类型' : '新建马赛克类型'));

const drawerUi = {
  content: 'w-[440px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  title: 'text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  error: 'mt-2 text-[12px]',
};

const inputUi = {
  base: 'text-[13px] rounded-lg',
};

function validate(nextState: Partial<FormState>): FormError[] {
  const title = (nextState.title ?? '').trim();

  if (!title) return [{ name: 'title', message: '请输入类型名称' }];
  if (title.length > TITLE_MAX_LENGTH) {
    return [{ name: 'title', message: `类型名称不能超过 ${TITLE_MAX_LENGTH} 个字符` }];
  }

  return [];
}

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    state.title = target?.title ?? '';
    submitError.value = '';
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

watch(
  () => state.title,
  () => {
    if (submitError.value) submitError.value = '';
  },
);

async function submit(): Promise<void> {
  if (submitting.value) return;

  const title = state.title.trim();
  if (!title) return;

  submitting.value = true;
  submitError.value = '';

  try {
    const item =
      isEditing.value && target
        ? await updateVideoMosaicType({ id: target.id, title })
        : await createVideoMosaicType({ title });

    emit('saved', { item, mode: isEditing.value ? 'edit' : 'create' });
    open.value = false;
  } catch (error: unknown) {
    submitError.value = getVideoMosaicTypeErrorMessage(error, '保存失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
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
      <div v-if="submitError" class="video-mosaic-type-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-mosaic-type-drawer__error-icon"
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
        @submit="submit"
      >
        <UFormField label="类型名称" name="title" required :ui="fieldUi">
          <UInput
            ref="titleInput"
            v-model="state.title"
            name="title"
            placeholder="请输入类型名称"
            autocomplete="off"
            :maxlength="TITLE_MAX_LENGTH"
            aria-required="true"
            autofocus
            size="md"
            :ui="inputUi"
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
.video-mosaic-type-drawer__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 16px;
  padding: 10px 12px;
  border-radius: 8px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.video-mosaic-type-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}
</style>
