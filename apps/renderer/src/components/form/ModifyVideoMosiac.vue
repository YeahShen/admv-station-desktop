<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import { createVideoMosaicType, updateVideoMosaicType } from '~/apis/videoAddition';
import type {
  CreateVideoMosaicTypeDto,
  UpdateVideoMosaicTypeDto,
  VideoMosaicType,
} from '~/types/videoAddition';

type VideoMosaicSavedPayload = {
  item: VideoMosaicType;
  mode: 'create' | 'edit';
};

type VideoMosaicFormState = {
  title: string;
};

const FORM_ID = 'video-mosaic-type-form';
const VIDEO_MOSAIC_TITLE_MAX_LENGTH = 255;

const open = defineModel<boolean>('open', {
  default: false,
});
const { target = null } = defineProps<{
  /** 为空时新建马赛克类型，传入已有类型时编辑。 */
  target?: VideoMosaicType | null;
}>();
const emit = defineEmits<{
  saved: [payload: VideoMosaicSavedPayload];
}>();

const titleInput = useTemplateRef<{ inputRef?: HTMLInputElement }>('titleInput');

const state = reactive<VideoMosaicFormState>({
  title: '',
});

const submitting = ref(false);
const submitError = ref('');

const isEditing = computed(() => Boolean(target?.id));
const drawerTitle = computed(() => (isEditing.value ? '编辑马赛克类型' : '新建马赛克类型'));

const drawerUi = {
  content: 'w-[440px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  // 默认 h2 的 margin-bottom 会把标题顶偏，清掉后才能和右侧关闭按钮垂直居中对齐。
  title: 'm-0 text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const inputUi = {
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
function getVideoMosaicErrorMessage(error: unknown, fallback: string): string {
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

function validate(nextState: Partial<VideoMosaicFormState>): FormError[] {
  const errors: FormError[] = [];
  const title = (nextState.title ?? '').trim();

  if (!title) {
    errors.push({ name: 'title', message: '请输入类型名称' });
  } else if (title.length > VIDEO_MOSAIC_TITLE_MAX_LENGTH) {
    errors.push({
      name: 'title',
      message: `类型名称不能超过 ${VIDEO_MOSAIC_TITLE_MAX_LENGTH} 个字符`,
    });
  }

  return errors;
}

function resetForm(): void {
  state.title = target?.title ?? '';
  submitError.value = '';
}

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
}

watch(
  () => state.title,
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

  submitting.value = true;
  submitError.value = '';

  try {
    const current = target;
    let item: VideoMosaicType;
    let mode: 'create' | 'edit';

    if (current?.id) {
      const payload: UpdateVideoMosaicTypeDto = {
        id: current.id,
        title,
      };
      item = await updateVideoMosaicType(payload);
      mode = 'edit';
    } else {
      const payload: CreateVideoMosaicTypeDto = { title };
      item = await createVideoMosaicType(payload);
      mode = 'create';
    }

    emit('saved', { item, mode });
    open.value = false;
  } catch (error: unknown) {
    submitError.value = getVideoMosaicErrorMessage(error, '保存失败，请稍后重试');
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
      <div v-if="submitError" class="video-mosaic-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-mosaic-drawer__error-icon"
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
        @submit="handleSubmit"
      >
        <UFormField label="类型名称" name="title" required>
          <UInput
            ref="titleInput"
            v-model="state.title"
            name="title"
            placeholder="例如：薄码"
            autocomplete="off"
            :maxlength="VIDEO_MOSAIC_TITLE_MAX_LENGTH"
            aria-required="true"
            autofocus
            size="md"
            class="w-full"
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
.video-mosaic-drawer__error {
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

.video-mosaic-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}
</style>
