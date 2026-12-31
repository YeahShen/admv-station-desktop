<script setup lang="ts">
import type { FormError } from '@nuxt/ui';
import { fetchActressPage } from '~/apis/actress';
import { fetchAllCountries, fetchAllLanguages } from '~/apis/country';
import { createMovie } from '~/apis/movie';
import {
  fetchVideoMosaicTypePage,
  fetchVideoPublisherPage,
  fetchVideoTagPage,
} from '~/apis/videoAddition';
import type { Actress } from '~/types/actress';
import type { Country, Language } from '~/types/entity';
import type { CreateMovieDto } from '~/types/movie';
import type { PageVo } from '~/types/pager';
import type { VideoMosaicType, VideoPublisher, VideoTag } from '~/types/videoAddition';
import { validateCoverFile, type CoverValue } from '~/utils/cover';

type CreateMovieSavedPayload = {
  id: string;
  title: string;
  mode: 'create';
  videoPath: string;
};

type CreateMovieFormState = {
  title: string;
  serialNumber: string;
  description: string;
  coverFile: CoverValue;
  videoPath: string;
  languageId: string;
  countryId: string;
  rating: number | null;
  releaseAt: string;
  mosaicTypeId: string;
  publisherId: string;
  tagIds: string[];
  actresses: string[];
};

type MovieSelectItem = {
  label: string;
  value: string;
};

const FORM_ID = 'create-movie-form';
const MOVIE_TITLE_MAX_LENGTH = 255;
const MOVIE_SERIAL_NUMBER_MAX_LENGTH = 255;
const MOVIE_DESCRIPTION_MAX_LENGTH = 255;
const MOVIE_RATING_MAX = 9.99;
const OPTIONS_PAGE_SIZE = 100;
const OPTIONS_MAX_PAGES = 20;
// Reka UI 的 SelectItem 不接受空字符串值，空值用固定占位值表示。
const NO_MOVIE_LANGUAGE_VALUE = '__no_movie_language__';
const NO_MOVIE_COUNTRY_VALUE = '__no_movie_country__';
const NO_MOVIE_MOSAIC_TYPE_VALUE = '__no_movie_mosaic_type__';
const NO_MOVIE_PUBLISHER_VALUE = '__no_movie_publisher__';

const open = defineModel<boolean>('open', {
  default: false,
});
const emit = defineEmits<{
  saved: [payload: CreateMovieSavedPayload];
}>();

const titleInput = useTemplateRef<{ inputRef?: HTMLInputElement }>('titleInput');

const state = reactive<CreateMovieFormState>({
  title: '',
  serialNumber: '',
  description: '',
  coverFile: null,
  videoPath: '',
  languageId: NO_MOVIE_LANGUAGE_VALUE,
  countryId: NO_MOVIE_COUNTRY_VALUE,
  rating: null,
  releaseAt: '',
  mosaicTypeId: NO_MOVIE_MOSAIC_TYPE_VALUE,
  publisherId: NO_MOVIE_PUBLISHER_VALUE,
  tagIds: [],
  actresses: [],
});

const submitting = ref(false);
const submitError = ref('');

const languages = ref<Language[]>([]);
const countries = ref<Country[]>([]);
const mosaicTypes = ref<VideoMosaicType[]>([]);
const publishers = ref<VideoPublisher[]>([]);
const tags = ref<VideoTag[]>([]);
const actresses = ref<Actress[]>([]);
const optionsLoading = ref(false);
const optionsError = ref('');
let optionsRequestId = 0;

const drawerUi = {
  content: 'w-[760px] max-w-[calc(100vw-2rem)]',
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

const textareaUi = {
  base: 'text-[13px] rounded-lg',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};

const numberUi = {
  base: 'text-[13px] rounded-lg',
};

const tagSearchInput = { placeholder: '搜索标签' };
const actressSearchInput = { placeholder: '搜索演员' };

const languageItems = computed<MovieSelectItem[]>(() => [
  { label: '选择语言', value: NO_MOVIE_LANGUAGE_VALUE },
  ...toOptionItems(
    languages.value,
    (language) => language.id,
    (language) => language.name,
  ),
]);

const countryItems = computed<MovieSelectItem[]>(() => [
  { label: '选择国家/地区', value: NO_MOVIE_COUNTRY_VALUE },
  ...toOptionItems(
    countries.value,
    (country) => country.id,
    (country) => country.name,
  ),
]);

const mosaicTypeItems = computed<MovieSelectItem[]>(() => [
  { label: '未选择', value: NO_MOVIE_MOSAIC_TYPE_VALUE },
  ...toOptionItems(
    mosaicTypes.value,
    (mosaicType) => mosaicType.id,
    (mosaicType) => mosaicType.title,
  ),
]);

const publisherItems = computed<MovieSelectItem[]>(() => [
  { label: '未选择', value: NO_MOVIE_PUBLISHER_VALUE },
  ...toOptionItems(
    publishers.value,
    (publisher) => publisher.id,
    (publisher) => publisher.name,
  ),
]);

const tagItems = computed<MovieSelectItem[]>(() =>
  toOptionItems(
    tags.value,
    (tag) => tag.id,
    (tag) => tag.title,
  ),
);

const actressItems = computed<MovieSelectItem[]>(() =>
  toOptionItems(
    actresses.value,
    (actress) => actress.id,
    (actress) => actress.name,
  ),
);

function toOptionItems<T>(
  records: readonly T[],
  getValue: (record: T) => string | undefined,
  getLabel: (record: T) => string | undefined,
): MovieSelectItem[] {
  const items: MovieSelectItem[] = [];
  for (const record of records) {
    const value = getValue(record);
    if (!value) continue;
    items.push({ label: getLabel(record) || value, value });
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
function getMovieErrorMessage(error: unknown, fallback: string): string {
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

function validate(nextState: Partial<CreateMovieFormState>): FormError[] {
  const errors: FormError[] = [];
  const title = (nextState.title ?? '').trim();
  const serialNumber = (nextState.serialNumber ?? '').trim();
  const description = (nextState.description ?? '').trim();
  const languageId = (nextState.languageId ?? '').trim();
  const countryId = (nextState.countryId ?? '').trim();
  const rating = nextState.rating;
  const coverFile = nextState.coverFile ?? null;
  const videoPath = (nextState.videoPath ?? '').trim();

  if (!title) {
    errors.push({ name: 'title', message: '请输入电影标题' });
  } else if (title.length > MOVIE_TITLE_MAX_LENGTH) {
    errors.push({
      name: 'title',
      message: `电影标题不能超过 ${MOVIE_TITLE_MAX_LENGTH} 个字符`,
    });
  }

  if (!serialNumber) {
    errors.push({ name: 'serialNumber', message: '请输入番号' });
  } else if (serialNumber.length > MOVIE_SERIAL_NUMBER_MAX_LENGTH) {
    errors.push({
      name: 'serialNumber',
      message: `番号不能超过 ${MOVIE_SERIAL_NUMBER_MAX_LENGTH} 个字符`,
    });
  }

  if (description.length > MOVIE_DESCRIPTION_MAX_LENGTH) {
    errors.push({
      name: 'description',
      message: `电影描述不能超过 ${MOVIE_DESCRIPTION_MAX_LENGTH} 个字符`,
    });
  }

  if (!(coverFile instanceof File)) {
    errors.push({ name: 'coverFile', message: '请选择封面文件' });
  } else {
    const message = validateCoverFile(coverFile);
    if (message) errors.push({ name: 'coverFile', message });
  }

  if (!videoPath) {
    errors.push({ name: 'videoPath', message: '请选择视频文件' });
  }

  if (!languageId || languageId === NO_MOVIE_LANGUAGE_VALUE) {
    errors.push({ name: 'languageId', message: '请选择语言' });
  }

  if (!countryId || countryId === NO_MOVIE_COUNTRY_VALUE) {
    errors.push({ name: 'countryId', message: '请选择国家/地区' });
  }

  if (rating !== null && rating !== undefined) {
    if (!Number.isFinite(rating) || rating < 0 || rating > MOVIE_RATING_MAX) {
      errors.push({ name: 'rating', message: '评分需在 0.00 到 9.99 之间' });
    }
  }

  return errors;
}

function resetForm(): void {
  state.title = '';
  state.serialNumber = '';
  state.description = '';
  state.coverFile = null;
  state.videoPath = '';
  state.languageId = NO_MOVIE_LANGUAGE_VALUE;
  state.countryId = NO_MOVIE_COUNTRY_VALUE;
  state.rating = null;
  state.releaseAt = '';
  state.mosaicTypeId = NO_MOVIE_MOSAIC_TYPE_VALUE;
  state.publisherId = NO_MOVIE_PUBLISHER_VALUE;
  state.tagIds = [];
  state.actresses = [];
  submitError.value = '';
}

function focusTitleInput(): void {
  titleInput.value?.inputRef?.focus();
}

function normalizeIds(ids: readonly string[]): string[] {
  const result = new Set<string>();
  for (const id of ids) {
    const trimmed = id.trim();
    if (trimmed) result.add(trimmed);
  }
  return [...result];
}

/** datetime-local 只给到分钟，提交前补秒以匹配后端 ISO LocalDateTime。 */
function toMovieDateTimeApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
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

async function loadOptions(): Promise<void> {
  const requestId = ++optionsRequestId;
  const isCurrent = () => requestId === optionsRequestId;
  optionsLoading.value = true;
  optionsError.value = '';

  try {
    const [languageList, countryList, mosaicTypeList, publisherList, tagList, actressList] =
      await Promise.all([
        fetchAllLanguages(),
        fetchAllCountries(),
        collectOptionPages(fetchVideoMosaicTypePage),
        collectOptionPages(fetchVideoPublisherPage),
        collectOptionPages(fetchVideoTagPage),
        collectOptionPages(fetchActressPage),
      ]);

    if (!isCurrent()) return;

    languages.value = languageList;
    countries.value = countryList;
    mosaicTypes.value = mosaicTypeList;
    publishers.value = publisherList;
    tags.value = tagList;
    actresses.value = actressList;
  } catch (error: unknown) {
    if (!isCurrent()) return;
    optionsError.value = getMovieErrorMessage(error, '选项加载失败，请稍后重试');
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
    state.serialNumber,
    state.description,
    state.coverFile,
    state.videoPath,
    state.languageId,
    state.countryId,
    state.rating,
    state.releaseAt,
    state.mosaicTypeId,
    state.publisherId,
    state.tagIds.join('\u0000'),
    state.actresses.join('\u0000'),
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
    void loadOptions();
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
  const serialNumber = state.serialNumber.trim();
  const description = state.description.trim();
  const languageId = state.languageId === NO_MOVIE_LANGUAGE_VALUE ? '' : state.languageId.trim();
  const countryId = state.countryId === NO_MOVIE_COUNTRY_VALUE ? '' : state.countryId.trim();
  const mosaicTypeId =
    state.mosaicTypeId === NO_MOVIE_MOSAIC_TYPE_VALUE ? '' : state.mosaicTypeId.trim();
  const publisherId =
    state.publisherId === NO_MOVIE_PUBLISHER_VALUE ? '' : state.publisherId.trim();
  const coverFile = state.coverFile;
  const videoPath = state.videoPath.trim();

  if (!title || !serialNumber || !languageId || !countryId) return;
  if (!(coverFile instanceof File)) return;
  if (!videoPath) return;

  const rating =
    typeof state.rating === 'number' && Number.isFinite(state.rating) ? state.rating : null;
  const releaseAt = toMovieDateTimeApi(state.releaseAt);
  const tagIds = normalizeIds(state.tagIds);
  const actressIds = normalizeIds(state.actresses);

  submitting.value = true;
  submitError.value = '';

  try {
    const payload: CreateMovieDto = {
      title,
      serialNumber,
      coverFile,
      languageId,
      countryId,
    };
    if (description) payload.description = description;
    if (rating !== null) payload.rating = rating;
    if (mosaicTypeId) payload.mosaicTypeId = mosaicTypeId;
    if (publisherId) payload.publisherId = publisherId;
    if (releaseAt) payload.releaseAt = releaseAt;
    if (tagIds.length) payload.tagIds = tagIds;
    if (actressIds.length) payload.actresses = actressIds;

    const id = await createMovie(payload);

    emit('saved', { id, title, mode: 'create', videoPath });
    open.value = false;
  } catch (error: unknown) {
    submitError.value = getMovieErrorMessage(error, '保存失败，请稍后重试');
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
    title="新建电影"
    :handle="false"
    :handle-only="true"
    :close="!submitting"
    :dismissible="!submitting"
    :ui="drawerUi"
    @after:enter="focusTitleInput"
  >
    <template #body>
      <div v-if="submitError" class="create-movie-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="create-movie-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="create-movie-drawer__error-text">{{ submitError }}</span>
      </div>

      <div v-if="optionsError" class="create-movie-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="create-movie-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="create-movie-drawer__error-text">{{ optionsError }}</span>
        <UButton
          label="重试"
          color="neutral"
          variant="outline"
          size="xs"
          :loading="optionsLoading"
          @click="loadOptions"
        />
      </div>

      <UForm
        :id="FORM_ID"
        :state="state"
        :validate="validate"
        :disabled="submitting"
        :loading-auto="false"
        @submit="handleSubmit"
      >
        <div class="create-movie-form__layout">
          <div class="create-movie-form__media">
            <UFormField label="封面" name="coverFile" required>
              <AvCoverPicker v-model="state.coverFile" />
            </UFormField>

            <UFormField label="视频文件" name="videoPath" required>
              <AvVideoPicker v-model="state.videoPath" />
            </UFormField>
          </div>

          <div class="create-movie-form__detail">
            <UFormField label="电影标题" name="title" required>
              <UInput
                ref="titleInput"
                v-model="state.title"
                name="title"
                placeholder="请输入电影标题"
                autocomplete="off"
                :maxlength="MOVIE_TITLE_MAX_LENGTH"
                aria-required="true"
                autofocus
                size="md"
                class="w-full"
                :ui="inputUi"
              />
            </UFormField>

            <UFormField label="番号" name="serialNumber" required>
              <UInput
                v-model="state.serialNumber"
                name="serialNumber"
                placeholder="请输入番号"
                autocomplete="off"
                :maxlength="MOVIE_SERIAL_NUMBER_MAX_LENGTH"
                aria-required="true"
                size="md"
                class="w-full"
                :ui="inputUi"
              />
            </UFormField>

            <UFormField label="简介" name="description">
              <UTextarea
                v-model="state.description"
                name="description"
                autocomplete="off"
                :maxlength="MOVIE_DESCRIPTION_MAX_LENGTH"
                :rows="2"
                size="md"
                class="w-full"
                :ui="textareaUi"
              />
            </UFormField>

            <div class="create-movie-form__grid">
              <UFormField label="语言" name="languageId" required>
                <USelect
                  v-model="state.languageId"
                  :items="languageItems"
                  :loading="optionsLoading"
                  size="md"
                  class="w-full"
                  :ui="selectUi"
                />
              </UFormField>

              <UFormField label="国家/地区" name="countryId" required>
                <USelect
                  v-model="state.countryId"
                  :items="countryItems"
                  :loading="optionsLoading"
                  size="md"
                  class="w-full"
                  :ui="selectUi"
                />
              </UFormField>

              <UFormField label="评分" name="rating">
                <UInputNumber
                  v-model="state.rating"
                  name="rating"
                  :min="0"
                  :max="MOVIE_RATING_MAX"
                  :step="0.01"
                  placeholder="0.00 - 9.99"
                  size="md"
                  class="w-full"
                  :ui="numberUi"
                />
              </UFormField>

              <UFormField label="上映时间" name="releaseAt">
                <UInput
                  v-model="state.releaseAt"
                  type="datetime-local"
                  name="releaseAt"
                  autocomplete="off"
                  size="md"
                  class="w-full"
                  :ui="inputUi"
                />
              </UFormField>

              <UFormField label="马赛克类型" name="mosaicTypeId">
                <USelect
                  v-model="state.mosaicTypeId"
                  :items="mosaicTypeItems"
                  :loading="optionsLoading"
                  size="md"
                  class="w-full"
                  :ui="selectUi"
                />
              </UFormField>

              <UFormField label="发行商" name="publisherId">
                <USelect
                  v-model="state.publisherId"
                  :items="publisherItems"
                  :loading="optionsLoading"
                  size="md"
                  class="w-full"
                  :ui="selectUi"
                />
              </UFormField>
            </div>
          </div>
        </div>

        <UFormField label="标签" name="tagIds">
          <USelectMenu
            v-model="state.tagIds"
            :items="tagItems"
            value-key="value"
            :loading="optionsLoading"
            :search-input="tagSearchInput"
            multiple
            placeholder="选择标签"
            size="md"
            class="w-full"
            :ui="selectUi"
          />
        </UFormField>

        <UFormField label="演员" name="actresses">
          <USelectMenu
            v-model="state.actresses"
            :items="actressItems"
            value-key="value"
            :loading="optionsLoading"
            :search-input="actressSearchInput"
            multiple
            placeholder="选择演员"
            size="md"
            class="w-full"
            :ui="selectUi"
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
.create-movie-drawer__error {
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

.create-movie-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.create-movie-drawer__error-text {
  flex: 1;
  min-width: 0;
}

.create-movie-form {
  &__layout {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    align-items: stretch;
    gap: 24px;
  }

  &__media {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 20px;
    min-width: 0;
  }

  &__detail {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
}

@media (max-width: 700px) {
  .create-movie-form {
    &__layout {
      grid-template-columns: minmax(0, 1fr);
    }

    &__media {
      max-width: 320px;
    }
  }
}

@media (max-width: 520px) {
  .create-movie-form {
    &__grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
}
</style>
