<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import dayjs from 'dayjs';
import { fetchActressPage } from '~/apis/actress';
import { createVlog, updateVlog } from '~/apis/vlog';
import type { Actress } from '~/types/actress';
import type { PageVo } from '~/types/pager';
import type { CreateVlogDto, UpdateVlogDto, VlogVo } from '~/types/vlog';
import { validateCoverFile, type CoverValue } from '~/utils/cover';

type VlogSavedPayload = {
  id: string;
  title: string;
  mode: 'create' | 'edit';
};

type VlogFormState = {
  title: string;
  description: string;
  coverFile: CoverValue;
  actressId: string;
  durationSeconds: number | null;
  publishedAt: string;
};

type VlogSelectItem = {
  label: string;
  value: string;
};

const FORM_ID = 'vlog-form';
const VLOG_TITLE_MAX_LENGTH = 200;
const VLOG_DESCRIPTION_MAX_LENGTH = 16383;
const INT32_MAX = 2147483647;
const OPTIONS_PAGE_SIZE = 100;
const OPTIONS_MAX_PAGES = 20;
// Reka UI 的 SelectItem 不接受空字符串值，空值用固定占位值表示。
const NO_VLOG_ACTRESS_VALUE = '__no_vlog_actress__';

const open = defineModel<boolean>('open', {
  default: false,
});
const { target = null } = defineProps<{
  /** 为空时新建 Vlog，传入已有 Vlog 时编辑。 */
  target?: VlogVo | null;
}>();
const emit = defineEmits<{
  saved: [payload: VlogSavedPayload];
}>();

const titleInput = useTemplateRef<{ inputRef?: HTMLInputElement }>('titleInput');

const state = reactive<VlogFormState>({
  title: '',
  description: '',
  coverFile: null,
  actressId: NO_VLOG_ACTRESS_VALUE,
  durationSeconds: null,
  publishedAt: '',
});

const submitting = ref(false);
const submitError = ref('');

const actresses = ref<Actress[]>([]);
const optionsLoading = ref(false);
const optionsError = ref('');
let optionsRequestId = 0;

const isEditing = computed(() => Boolean(target?.id));
const drawerTitle = computed(() => (isEditing.value ? '编辑 Vlog' : '新建 Vlog'));

const durationTimecode = computed(() => {
  const value = state.durationSeconds;
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) return '--:--';

  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = String(value % 60).padStart(2, '0');

  if (hours > 0) return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`;
  return `${String(minutes).padStart(2, '0')}:${seconds}`;
});

const hasDurationTimecode = computed(() => durationTimecode.value !== '--:--');

const drawerUi = {
  content: 'w-[720px] max-w-[calc(100vw-2rem)]',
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

const descriptionUi = {
  root: 'vlog-form__description-input',
  base: 'h-full resize-none text-[13px] rounded-lg',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};

const numberUi = {
  base: 'text-[13px] rounded-lg',
};

const actressItems = computed<VlogSelectItem[]>(() => {
  const items: VlogSelectItem[] = [
    { label: '选择演员', value: NO_VLOG_ACTRESS_VALUE },
    ...toOptionItems(
      actresses.value,
      (actress) => actress.id,
      (actress) => actress.name,
    ),
  ];
  const currentActressId = target?.actressId?.trim();

  // 当前已关联的演员不在选项列表里时仍保留，避免编辑时下拉显示为空。
  if (currentActressId && !items.some((item) => item.value === currentActressId)) {
    items.push({ label: `演员 #${currentActressId}`, value: currentActressId });
  }

  return items;
});

function toOptionItems<T>(
  records: readonly T[],
  getValue: (record: T) => string | undefined,
  getLabel: (record: T) => string | undefined,
): VlogSelectItem[] {
  const items: VlogSelectItem[] = [];
  for (const record of records) {
    const value = getValue(record)?.trim();
    if (!value) continue;
    items.push({ label: getLabel(record)?.trim() || value, value });
  }
  return items;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
function getVlogErrorMessage(error: unknown, fallback: string): string {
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

/** 后端 LocalDateTime 字符串转 datetime-local 输入框使用的分钟精度值。 */
function toVlogDateTimeInput(value: string): string {
  if (!value) return '';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DDTHH:mm') : '';
}

/** datetime-local 只给到分钟，提交前补秒以匹配后端 ISO LocalDateTime。 */
function toVlogDateTimeApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
}

function validate(nextState: Partial<VlogFormState>): FormError[] {
  const errors: FormError[] = [];
  const title = (nextState.title ?? '').trim();
  const description = (nextState.description ?? '').trim();
  const actressId = (nextState.actressId ?? '').trim();
  const durationSeconds = nextState.durationSeconds;
  const coverFile = nextState.coverFile ?? null;

  if (!title) {
    errors.push({ name: 'title', message: '请输入 Vlog 标题' });
  } else if (title.length > VLOG_TITLE_MAX_LENGTH) {
    errors.push({
      name: 'title',
      message: `Vlog 标题不能超过 ${VLOG_TITLE_MAX_LENGTH} 个字符`,
    });
  }

  if (description.length > VLOG_DESCRIPTION_MAX_LENGTH) {
    errors.push({
      name: 'description',
      message: `Vlog 描述不能超过 ${VLOG_DESCRIPTION_MAX_LENGTH} 个字符`,
    });
  }

  if (!actressId || actressId === NO_VLOG_ACTRESS_VALUE) {
    errors.push({ name: 'actressId', message: '请选择演员' });
  }

  if (!(coverFile instanceof File)) {
    if (!isEditing.value) {
      errors.push({ name: 'coverFile', message: '请选择封面文件' });
    }
  } else {
    const message = validateCoverFile(coverFile);
    if (message) errors.push({ name: 'coverFile', message });
  }

  if (durationSeconds !== null && durationSeconds !== undefined) {
    if (!Number.isInteger(durationSeconds)) {
      errors.push({ name: 'durationSeconds', message: '时长需为整数' });
    } else if (durationSeconds < 0 || durationSeconds > INT32_MAX) {
      errors.push({ name: 'durationSeconds', message: '时长超出范围' });
    }
  }

  return errors;
}

function resetForm(): void {
  state.title = target?.title ?? '';
  state.description = target?.description ?? '';
  state.coverFile = target?.coverUrl ?? null;
  state.actressId = target?.actressId?.trim() || NO_VLOG_ACTRESS_VALUE;
  state.durationSeconds = target?.durationSeconds ?? null;
  state.publishedAt = toVlogDateTimeInput(target?.publishedAt ?? '');
  submitError.value = '';
}

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
}

async function collectOptionPages<T>(
  loadPage: (query: { pageNumber: number; pageSize: number }) => Promise<PageVo<T>>,
): Promise<T[]> {
  const collected: T[] = [];
  let pageNumber = 1;
  let totalPage = 0;

  while (pageNumber === 1 || pageNumber <= totalPage) {
    const page = await loadPage({ pageNumber, pageSize: OPTIONS_PAGE_SIZE });
    collected.push(...page.records);
    totalPage = Math.min(page.totalPage, OPTIONS_MAX_PAGES);
    pageNumber += 1;
  }

  return collected;
}

async function loadActressOptions(): Promise<void> {
  const requestId = ++optionsRequestId;
  const isCurrent = () => requestId === optionsRequestId;
  optionsLoading.value = true;
  optionsError.value = '';

  try {
    const list = await collectOptionPages(fetchActressPage);
    if (!isCurrent()) return;
    actresses.value = list;
  } catch (error: unknown) {
    if (!isCurrent()) return;
    optionsError.value = getVlogErrorMessage(error, '演员加载失败，请稍后重试');
  } finally {
    if (isCurrent()) optionsLoading.value = false;
  }
}

onScopeDispose(() => {
  optionsRequestId += 1;
});

watch(
  () => [
    state.title,
    state.description,
    state.coverFile,
    state.actressId,
    state.durationSeconds,
    state.publishedAt,
  ],
  () => {
    if (submitError.value) submitError.value = '';
  },
);

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    void loadActressOptions();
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
  const description = state.description.trim();
  const actressId = state.actressId === NO_VLOG_ACTRESS_VALUE ? '' : state.actressId.trim();
  const durationSeconds =
    typeof state.durationSeconds === 'number' && Number.isFinite(state.durationSeconds)
      ? state.durationSeconds
      : null;
  const publishedAt = toVlogDateTimeApi(state.publishedAt);
  const coverFile = state.coverFile;

  if (!title || !actressId) return;
  if (!isEditing.value && !(coverFile instanceof File)) return;

  submitting.value = true;
  submitError.value = '';

  try {
    const current = target;

    if (current?.id) {
      const payload: UpdateVlogDto = {
        id: current.id,
        actressId,
        title,
        description,
      };
      if (coverFile instanceof File) payload.coverFile = coverFile;
      if (durationSeconds !== null) payload.durationSeconds = durationSeconds;
      if (publishedAt) payload.publishedAt = publishedAt;

      const item = await updateVlog(payload);
      emit('saved', {
        id: item.id ?? current.id,
        title: item.title ?? title,
        mode: 'edit',
      });
    } else {
      if (!(coverFile instanceof File)) return;

      const payload: CreateVlogDto = {
        actressId,
        title,
        coverFile,
      };
      if (description) payload.description = description;
      if (durationSeconds !== null) payload.durationSeconds = durationSeconds;
      if (publishedAt) payload.publishedAt = publishedAt;

      const id = await createVlog(payload);
      emit('saved', { id, title, mode: 'create' });
    }

    open.value = false;
  } catch (error: unknown) {
    submitError.value = getVlogErrorMessage(error, '保存失败，请稍后重试');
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
      <div class="vlog-drawer__content">
        <div v-if="submitError" class="vlog-drawer__error" role="alert">
          <UIcon
            name="solar:danger-circle-outline"
            size="18"
            class="vlog-drawer__error-icon"
            aria-hidden="true"
          />
          <span class="vlog-drawer__error-text">{{ submitError }}</span>
        </div>

        <div v-if="optionsError" class="vlog-drawer__error" role="alert">
          <UIcon
            name="solar:danger-circle-outline"
            size="18"
            class="vlog-drawer__error-icon"
            aria-hidden="true"
          />
          <span class="vlog-drawer__error-text">{{ optionsError }}</span>
          <UButton
            label="重试"
            color="neutral"
            variant="outline"
            size="xs"
            :loading="optionsLoading"
            @click="loadActressOptions"
          />
        </div>

        <UForm
          :id="FORM_ID"
          :state="state"
          :validate="validate"
          :disabled="submitting"
          :loading-auto="false"
          class="vlog-form"
          @submit="handleSubmit"
        >
          <div class="vlog-form__top">
            <div class="vlog-form__cover">
              <UFormField label="封面" name="coverFile" :required="!isEditing">
                <AvCoverPicker v-model="state.coverFile" />
              </UFormField>
            </div>

            <div class="vlog-form__basics">
              <UFormField label="Vlog 标题" name="title" required>
                <UInput
                  ref="titleInput"
                  v-model="state.title"
                  name="title"
                  placeholder="请输入 Vlog 标题"
                  autocomplete="off"
                  :maxlength="VLOG_TITLE_MAX_LENGTH"
                  aria-required="true"
                  autofocus
                  size="md"
                  class="w-full"
                  :ui="inputUi"
                />
              </UFormField>

              <div class="vlog-form__row vlog-form__row--actress">
                <UFormField label="演员" name="actressId" required>
                  <USelect
                    v-model="state.actressId"
                    :items="actressItems"
                    :loading="optionsLoading"
                    size="md"
                    class="w-full"
                    :ui="selectUi"
                  />
                </UFormField>

                <UFormField label="时长（秒）" name="durationSeconds">
                  <div class="vlog-runtime">
                    <UInputNumber
                      v-model="state.durationSeconds"
                      name="durationSeconds"
                      :min="0"
                      :max="INT32_MAX"
                      :step="1"
                      placeholder="例如：120"
                      size="md"
                      class="vlog-runtime__input"
                      :ui="numberUi"
                    />
                    <span
                      class="vlog-runtime__timecode"
                      :class="{ 'is-empty': !hasDurationTimecode }"
                    >
                      <span class="sr-only">换算时长</span>
                      {{ durationTimecode }}
                    </span>
                  </div>
                </UFormField>
              </div>

              <UFormField label="发布时间" name="publishedAt">
                <UInput
                  v-model="state.publishedAt"
                  type="datetime-local"
                  name="publishedAt"
                  autocomplete="off"
                  size="md"
                  class="w-full"
                  :ui="inputUi"
                />
              </UFormField>
            </div>
          </div>

          <UFormField
            label="描述"
            name="description"
            class="vlog-form__description"
            :ui="{ container: 'flex min-h-0 flex-1 flex-col' }"
          >
            <UTextarea
              v-model="state.description"
              name="description"
              autocomplete="off"
              :maxlength="VLOG_DESCRIPTION_MAX_LENGTH"
              :rows="4"
              size="md"
              :ui="descriptionUi"
            />
          </UFormField>
        </UForm>
      </div>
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
.vlog-drawer__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 100%;
}

.vlog-drawer__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 12px 14px;
  border-radius: 10px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.vlog-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.vlog-drawer__error-text {
  flex: 1;
  min-width: 0;
}

.vlog-form {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;

  &__top {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    align-items: stretch;
    gap: 24px;
  }

  &__cover {
    min-width: 0;
  }

  &__basics {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
  }

  &__row {
    display: grid;
    gap: 16px;

    &--actress {
      grid-template-columns: minmax(0, 1fr) 224px;
    }
  }

  &__description {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    min-height: 220px;
  }

  &__description-input {
    display: flex;
    flex: 1;
    align-items: stretch;
    width: 100%;
    min-height: 0;
  }
}

.vlog-runtime {
  display: flex;
  align-items: center;
  gap: 8px;

  &__input {
    flex: 1;
    min-width: 0;
  }

  &__timecode {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    min-width: 60px;
    height: 32px;
    padding: 0 8px;
    border: 1px solid color-mix(in srgb, var(--ui-primary) 38%, var(--ui-border));
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--ui-primary) 10%, var(--ui-bg));
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    line-height: 1;
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease;

    &.is-empty {
      border-color: var(--ui-border);
      background-color: var(--ui-bg-muted);
      color: var(--ui-text-dimmed);
      font-weight: 500;
    }
  }
}

.vlog-runtime:focus-within .vlog-runtime__timecode {
  border-color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-border));
}

@media (max-width: 640px) {
  .vlog-form {
    &__top {
      grid-template-columns: minmax(0, 1fr);
    }

    &__cover {
      max-width: 260px;
    }

    &__row--actress {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .vlog-runtime__timecode {
    transition: none;
  }
}
</style>
