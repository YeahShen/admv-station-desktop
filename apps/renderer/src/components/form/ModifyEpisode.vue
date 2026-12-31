<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import { useObjectUrl } from '@vueuse/core';
import { createVideoEpisode, fetchVideoSeriesPage, updateVideoEpisode } from '~/apis/videoSeries';
import type { PageVo } from '~/types/pager';
import type { CreateEpisodeDto, EpisodeVo, SeriesVo, UpdateEpisodeDto } from '~/types/videoSeries';
import { validateCoverFile, type CoverValue } from '~/utils/cover';

type EpisodeSavedPayload = {
  id: string;
  title: string;
  episodeNumber: string;
  mode: 'create' | 'edit';
};

type EpisodeFormState = {
  title: string;
  episodeNumber: string;
  seriesId: string;
  stillFile: CoverValue;
};

type SeriesSelectItem = {
  label: string;
  value: string;
};

const FORM_ID = 'episode-form';
const EPISODE_TITLE_MAX_LENGTH = 255;
const EPISODE_NUMBER_MAX_LENGTH = 255;
const OPTIONS_PAGE_SIZE = 100;
const OPTIONS_MAX_PAGES = 20;
// Reka UI 的 SelectItem 不接受空字符串值，空值用固定占位值表示。
const NO_EPISODE_SERIES_VALUE = '__no_episode_series__';

const open = defineModel<boolean>('open', {
  default: false,
});
const { target = null, defaultSeriesId = '' } = defineProps<{
  /** 为空时新建分集，传入已有分集时编辑。 */
  target?: EpisodeVo | null;
  /** 新建分集时预选的剧集 ID；剧集选项加载前会保留该值。 */
  defaultSeriesId?: string;
}>();
const emit = defineEmits<{
  saved: [payload: EpisodeSavedPayload];
}>();

const titleInput = useTemplateRef<{ inputRef?: HTMLInputElement }>('titleInput');

const state = reactive<EpisodeFormState>({
  title: '',
  episodeNumber: '',
  seriesId: NO_EPISODE_SERIES_VALUE,
  stillFile: null,
});

const submitting = ref(false);
const submitError = ref('');

const seriesList = ref<SeriesVo[]>([]);
const optionsLoading = ref(false);
const optionsError = ref('');
let optionsRequestId = 0;

const isEditing = computed(() => Boolean(target?.id));
const drawerTitle = computed(() => (isEditing.value ? '编辑分集' : '新建分集'));

const previewObjectUrl = useObjectUrl(() =>
  state.stillFile instanceof File ? state.stillFile : null,
);

const previewStillSrc = computed(() => {
  const value = state.stillFile;
  if (value instanceof File) return previewObjectUrl.value ?? '';
  return typeof value === 'string' ? value : '';
});

const previewTitle = computed(() => state.title.trim() || '分集标题');
const previewEpisodeNumber = computed(() => state.episodeNumber.trim() || '--');
const previewSeriesName = computed(() => {
  const seriesId = state.seriesId === NO_EPISODE_SERIES_VALUE ? '' : state.seriesId.trim();
  if (!seriesId) return '未选择剧集';

  const matched = seriesList.value.find(
    (series) => series.id !== undefined && String(series.id) === seriesId,
  );
  return matched?.title?.trim() || `剧集 #${seriesId}`;
});

const drawerUi = {
  content: 'w-[520px] max-w-[calc(100vw-2rem)]',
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

const selectUi = {
  base: 'text-[13px] rounded-lg',
};

const seriesItems = computed<SeriesSelectItem[]>(() => {
  const items: SeriesSelectItem[] = [{ label: '选择剧集', value: NO_EPISODE_SERIES_VALUE }];

  for (const series of seriesList.value) {
    if (series.id === undefined) continue;
    const value = String(series.id);
    items.push({ label: series.title?.trim() || `剧集 #${value}`, value });
  }

  // 当前值不在已加载的列表里时仍保留，避免编辑或预选时下拉显示为空。
  const currentSeriesId = state.seriesId === NO_EPISODE_SERIES_VALUE ? '' : state.seriesId.trim();
  if (currentSeriesId && !items.some((item) => item.value === currentSeriesId)) {
    items.push({ label: `剧集 #${currentSeriesId}`, value: currentSeriesId });
  }

  return items;
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
function getEpisodeErrorMessage(error: unknown, fallback: string): string {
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

function validate(nextState: Partial<EpisodeFormState>): FormError[] {
  const errors: FormError[] = [];
  const title = (nextState.title ?? '').trim();
  const episodeNumber = (nextState.episodeNumber ?? '').trim();
  const seriesId = (nextState.seriesId ?? '').trim();
  const stillFile = nextState.stillFile ?? null;

  if (!title) {
    errors.push({ name: 'title', message: '请输入分集标题' });
  } else if (title.length > EPISODE_TITLE_MAX_LENGTH) {
    errors.push({
      name: 'title',
      message: `分集标题不能超过 ${EPISODE_TITLE_MAX_LENGTH} 个字符`,
    });
  }

  if (!episodeNumber) {
    errors.push({ name: 'episodeNumber', message: '请输入分集集号' });
  } else if (episodeNumber.length > EPISODE_NUMBER_MAX_LENGTH) {
    errors.push({
      name: 'episodeNumber',
      message: `分集集号不能超过 ${EPISODE_NUMBER_MAX_LENGTH} 个字符`,
    });
  }

  if (!seriesId || seriesId === NO_EPISODE_SERIES_VALUE) {
    errors.push({ name: 'seriesId', message: '请选择所属剧集' });
  }

  if (stillFile instanceof File) {
    const message = validateCoverFile(stillFile, '剧照');
    if (message) errors.push({ name: 'stillFile', message });
  }

  return errors;
}

function resetForm(): void {
  state.title = target?.title ?? '';
  state.episodeNumber = target?.episodeNumber ?? '';
  state.seriesId = target?.seriesId?.trim() || defaultSeriesId.trim() || NO_EPISODE_SERIES_VALUE;
  state.stillFile = target?.stillUrl ?? null;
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

async function loadSeriesOptions(): Promise<void> {
  const requestId = ++optionsRequestId;
  const isCurrent = () => requestId === optionsRequestId;
  optionsLoading.value = true;
  optionsError.value = '';

  try {
    const list = await collectOptionPages(fetchVideoSeriesPage);
    if (!isCurrent()) return;
    seriesList.value = list;
  } catch (error: unknown) {
    if (!isCurrent()) return;
    optionsError.value = getEpisodeErrorMessage(error, '剧集加载失败，请稍后重试');
  } finally {
    if (isCurrent()) optionsLoading.value = false;
  }
}

onScopeDispose(() => {
  optionsRequestId += 1;
});

watch(
  () => [state.title, state.episodeNumber, state.seriesId, state.stillFile],
  () => {
    if (submitError.value) submitError.value = '';
  },
);

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    void loadSeriesOptions();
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
  const episodeNumber = state.episodeNumber.trim();
  const seriesId = state.seriesId === NO_EPISODE_SERIES_VALUE ? '' : state.seriesId.trim();
  const stillFile = state.stillFile;

  if (!title || !episodeNumber || !seriesId) return;

  submitting.value = true;
  submitError.value = '';

  try {
    const current = target;

    if (current?.id) {
      const payload: UpdateEpisodeDto = {
        id: current.id,
        seriesId,
        title,
        episodeNumber,
      };
      if (stillFile instanceof File) payload.stillFile = stillFile;

      const item = await updateVideoEpisode(payload);
      emit('saved', {
        id: item.id ?? current.id,
        title: item.title ?? title,
        episodeNumber: item.episodeNumber ?? episodeNumber,
        mode: 'edit',
      });
    } else {
      const payload: CreateEpisodeDto = { seriesId, title, episodeNumber };
      if (stillFile instanceof File) payload.stillFile = stillFile;

      const id = await createVideoEpisode(payload);
      emit('saved', { id, title, episodeNumber, mode: 'create' });
    }

    open.value = false;
  } catch (error: unknown) {
    submitError.value = getEpisodeErrorMessage(error, '保存失败，请稍后重试');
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
      <div class="episode-drawer__content">
        <div v-if="submitError" class="episode-drawer__error" role="alert">
          <UIcon
            name="solar:danger-circle-outline"
            size="18"
            class="episode-drawer__error-icon"
            aria-hidden="true"
          />
          <span class="episode-drawer__error-text">{{ submitError }}</span>
        </div>

        <div v-if="optionsError" class="episode-drawer__error" role="alert">
          <UIcon
            name="solar:danger-circle-outline"
            size="18"
            class="episode-drawer__error-icon"
            aria-hidden="true"
          />
          <span class="episode-drawer__error-text">{{ optionsError }}</span>
          <UButton
            label="重试"
            color="neutral"
            variant="outline"
            size="xs"
            :loading="optionsLoading"
            @click="loadSeriesOptions"
          />
        </div>

        <UForm
          :id="FORM_ID"
          :state="state"
          :validate="validate"
          :disabled="submitting"
          :loading-auto="false"
          class="episode-form"
          @submit="handleSubmit"
        >
          <UFormField label="分集标题" name="title" required>
            <UInput
              ref="titleInput"
              v-model="state.title"
              name="title"
              placeholder="请输入分集标题"
              autocomplete="off"
              :maxlength="EPISODE_TITLE_MAX_LENGTH"
              aria-required="true"
              autofocus
              size="md"
              class="w-full"
              :ui="inputUi"
            />
          </UFormField>

          <div class="episode-form__row">
            <UFormField label="所属剧集" name="seriesId" required>
              <USelect
                v-model="state.seriesId"
                :items="seriesItems"
                :loading="optionsLoading"
                size="md"
                class="w-full"
                :ui="selectUi"
              />
            </UFormField>

            <UFormField label="集号" name="episodeNumber" required>
              <UInput
                v-model="state.episodeNumber"
                name="episodeNumber"
                placeholder="例如：01"
                autocomplete="off"
                :maxlength="EPISODE_NUMBER_MAX_LENGTH"
                aria-required="true"
                size="md"
                class="w-full"
                :ui="inputUi"
              />
            </UFormField>
          </div>

          <UFormField label="剧照" name="stillFile">
            <AvCoverPicker v-model="state.stillFile" media-name="剧照" compact />
          </UFormField>
        </UForm>

        <div class="episode-preview" aria-hidden="true">
          <img
            v-if="previewStillSrc"
            class="episode-preview__image"
            :src="previewStillSrc"
            alt=""
          />
          <div v-else class="episode-preview__empty">
            <NuxtIcon name="solar:gallery-wide-outline" :size="28" />
          </div>

          <span class="episode-preview__badge">
            <span class="episode-preview__badge-label">EP</span>
            <span class="episode-preview__badge-number">{{ previewEpisodeNumber }}</span>
          </span>

          <div class="episode-preview__caption">
            <p class="episode-preview__title">{{ previewTitle }}</p>
            <p class="episode-preview__series">{{ previewSeriesName }}</p>
          </div>
        </div>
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
.episode-drawer__content {
  display: flex;
  flex-direction: column;
  gap: 20px;
  min-height: 100%;
}

.episode-drawer__error {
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

.episode-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.episode-drawer__error-text {
  flex: 1;
  min-width: 0;
}

.episode-preview {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 180px;
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 14px;
  /* 预览卡模拟播放器画布：固定深底白字，两套主题保持一致，避免图片上的文字失去对比度。 */
  background-color: #14161a;
  color: #ffffff;
  isolation: isolate;
}

.episode-preview__image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.episode-preview__empty {
  display: flex;
  flex: 1;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.35);
}

.episode-preview__badge {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 1;
  display: inline-flex;
  align-items: baseline;
  gap: 4px;
  padding: 4px 8px;
  border-radius: 6px;
  background-color: var(--ui-primary);
  color: #3f2109;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.2;
}

.episode-preview__badge-label {
  font-size: 10px;
  letter-spacing: 0.08em;
  opacity: 0.75;
}

.episode-preview__badge-number {
  font-size: 13px;
}

.episode-preview__caption {
  position: relative;
  z-index: 1;
  padding: 10px 14px 12px;
  background-color: rgba(15, 18, 24, 0.82);
}

.episode-preview__title {
  margin: 0;
  overflow: hidden;
  color: #ffffff;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.episode-preview__series {
  margin: 2px 0 0;
  overflow: hidden;
  color: rgba(255, 255, 255, 0.68);
  font-size: 12px;
  line-height: 1.5;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.episode-form {
  &__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 140px;
    gap: 16px;
  }
}

@media (max-width: 640px) {
  .episode-form__row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
