<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import { createVideoTag, updateVideoTag } from '~/apis/videoAddition';
import type { CreateVideoTagDto, UpdateVideoTagDto, VideoTag } from '~/types/videoAddition';

type VideoTagSavedPayload = {
  item: VideoTag;
  mode: 'create' | 'edit';
};

type VideoTagFormState = {
  title: string;
  description: string;
  color: string;
  sortOrder: number | null;
};

const FORM_ID = 'video-tag-form';
const VIDEO_TAG_TITLE_MAX_LENGTH = 255;
const VIDEO_TAG_DESCRIPTION_MAX_LENGTH = 500;
const VIDEO_TAG_COLOR_MAX_LENGTH = 20;
const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

const open = defineModel<boolean>('open', {
  default: false,
});
const { target = null } = defineProps<{
  /** 为空时新建标签，传入已有标签时编辑标签。 */
  target?: VideoTag | null;
}>();
const emit = defineEmits<{
  saved: [payload: VideoTagSavedPayload];
}>();

const titleInput = useTemplateRef<{ inputRef?: HTMLInputElement }>('titleInput');

const state = reactive<VideoTagFormState>({
  title: '',
  description: '',
  color: '',
  sortOrder: 0,
});

const submitting = ref(false);
const submitError = ref('');

const isEditing = computed(() => Boolean(target?.id));
const drawerTitle = computed(() => (isEditing.value ? '编辑视频标签' : '新建视频标签'));

const colorPreview = computed(() => state.color.trim());
const swatchStyle = computed(() =>
  colorPreview.value ? { backgroundColor: colorPreview.value } : undefined,
);

const drawerUi = {
  content: 'w-[440px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  // 默认 h2 的 margin-bottom 会把标题顶偏，清掉后才能和右侧关闭按钮垂直居中对齐。
  title: 'm-0 text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const fieldUi = {
  // label: 'text-[13px] font-medium text-muted',
  // container: 'mt-2',
  // error: 'relative start-auto top-auto mt-1 text-[12px] leading-[18px] whitespace-normal',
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
function getVideoTagErrorMessage(error: unknown, fallback: string): string {
  if (isRecord(error)) {
    if (error.statusCode === 401 || error.status === 401) {
      return '登录已失效，请重新登录';
    }

    const body = error.data;
    if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }

    if (typeof error.statusCode === 'number' || typeof error.status === 'number') {
      return fallback;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

function validate(nextState: Partial<VideoTagFormState>): FormError[] {
  const errors: FormError[] = [];
  const title = (nextState.title ?? '').trim();
  const description = (nextState.description ?? '').trim();
  const color = (nextState.color ?? '').trim();
  const sortOrder = nextState.sortOrder;

  if (!title) {
    errors.push({ name: 'title', message: '请输入标签名称' });
  } else if (title.length > VIDEO_TAG_TITLE_MAX_LENGTH) {
    errors.push({
      name: 'title',
      message: `标签名称不能超过 ${VIDEO_TAG_TITLE_MAX_LENGTH} 个字符`,
    });
  }

  if (description.length > VIDEO_TAG_DESCRIPTION_MAX_LENGTH) {
    errors.push({
      name: 'description',
      message: `标签描述不能超过 ${VIDEO_TAG_DESCRIPTION_MAX_LENGTH} 个字符`,
    });
  }

  if (color.length > VIDEO_TAG_COLOR_MAX_LENGTH) {
    errors.push({
      name: 'color',
      message: `标签颜色不能超过 ${VIDEO_TAG_COLOR_MAX_LENGTH} 个字符`,
    });
  }

  if (sortOrder !== null && sortOrder !== undefined) {
    if (!Number.isInteger(sortOrder)) {
      errors.push({ name: 'sortOrder', message: '排序值需为整数' });
    } else if (sortOrder < INT32_MIN || sortOrder > INT32_MAX) {
      errors.push({ name: 'sortOrder', message: '排序值超出范围' });
    }
  }

  return errors;
}

function resetForm(): void {
  state.title = target?.title ?? '';
  state.description = target?.description ?? '';
  state.color = target?.color ?? '';
  state.sortOrder = target?.sortOrder ?? 0;
  submitError.value = '';
}

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
}

watch(
  () => [state.title, state.description, state.color, state.sortOrder],
  () => {
    if (submitError.value) submitError.value = '';
  },
);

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
  if (submitting.value) return;

  const title = state.title.trim();
  if (!title) return;

  const description = state.description.trim();
  const color = state.color.trim();
  const sortOrder = state.sortOrder ?? 0;

  submitting.value = true;
  submitError.value = '';

  try {
    const current = target;
    let item: VideoTag;
    let mode: 'create' | 'edit';

    if (current?.id) {
      const payload: UpdateVideoTagDto = {
        id: current.id,
        title,
        description,
        color,
        sortOrder,
      };
      item = await updateVideoTag(payload);
      mode = 'edit';
    } else {
      const payload: CreateVideoTagDto = { title, sortOrder };
      if (description) payload.description = description;
      if (color) payload.color = color;
      item = await createVideoTag(payload);
      mode = 'create';
    }

    emit('saved', { item, mode });
    open.value = false;
  } catch (error: unknown) {
    submitError.value = getVideoTagErrorMessage(error, '保存失败，请稍后重试');
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <!-- 不要加 no-body-styles：当前 Nuxt UI 的该模式会让抽屉内容 pointer-events: none，点击穿透到遮罩即关闭。 -->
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
              :min="INT32_MIN"
              :max="INT32_MAX"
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
