<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import type { CountryVo } from '~/api/country';
import type { LanguageVo } from '~/api/language';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import type { VideoTagVo } from '~/api/video-tag';
import type { VideoSeriesVo } from '~/types/series';
import type { VideoSeriesFormSavedPayload } from '~/composables/useVideoSeriesForm';
import { useVideoSeriesForm } from '~/composables/useVideoSeriesForm';
import { useVideoSeriesFormItems } from '~/composables/useVideoSeriesFormItems';
import VideoSeriesBasicFields from './VideoSeriesBasicFields.vue';
import VideoSeriesTaxonomyFields from './VideoSeriesTaxonomyFields.vue';

const formId = useId();
const basicSectionId = useId();
const taxonomySectionId = useId();

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  languages,
  countries,
  mosaicTypes,
  publishers,
  tags,
  actresses,
  optionsLoading = false,
  optionsError = '',
  initialTitle = '',
  initialCover = null,
} = defineProps<{
  target: VideoSeriesVo | null;
  languages: LanguageVo[];
  countries: CountryVo[];
  mosaicTypes: VideoMosaicTypeVo[];
  publishers: VideoPublisherVo[];
  tags: VideoTagVo[];
  actresses: ActressVo[];
  optionsLoading?: boolean;
  optionsError?: string;
  initialTitle?: string;
  initialCover?: File | null;
}>();

const emit = defineEmits<{
  saved: [payload: VideoSeriesFormSavedPayload];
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
} = useVideoSeriesForm(() => target);

const { languageItems, countryItems, mosaicTypeItems, publisherItems, tagItems, actressItems } =
  useVideoSeriesFormItems(() => target, {
    languages: () => languages,
    countries: () => countries,
    mosaicTypes: () => mosaicTypes,
    publishers: () => publishers,
    tags: () => tags,
    actresses: () => actresses,
  });

const drawerUi = {
  content: 'w-[800px] max-w-[calc(100vw-2rem)] h-full max-h-screen rounded-none',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'video-series-drawer__header shrink-0 border-b border-default px-6 py-4',
  title: 'text-[17px] font-semibold',
  body: 'video-series-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3.5',
  footer:
    'video-series-drawer__footer shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.video-series-basic-fields__title input')?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    // 每次打开都重新拉取语言、国家、分类与演员，避免其它管理页刚改过的选项仍是旧数据。
    emit('retryOptions');
    resetForm();
    if (!target) {
      if (initialTitle) state.title = initialTitle;
      if (initialCover) acceptCoverFile(initialCover);
    }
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

  const result = await submit();

  if (!result) {
    if (coverError.value) {
      document.querySelector<HTMLElement>('.video-series-cover-field__choose')?.focus();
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
      <span class="video-series-drawer__title">
        <span class="video-series-drawer__title-mark" aria-hidden="true" />
        {{ drawerTitle }}
      </span>
    </template>

    <template #body>
      <div v-if="submitError" class="video-series-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-series-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <div v-if="optionsError" class="video-series-drawer__warning" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-series-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="video-series-drawer__warning-text">{{ optionsError }}</span>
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
        class="video-series-form"
        @submit="handleSubmit"
      >
        <section class="video-series-form__section" :aria-labelledby="basicSectionId">
          <h3 :id="basicSectionId" class="video-series-form__section-title">剧集资料</h3>
          <div class="video-series-form__section-body">
            <VideoSeriesBasicFields
              v-model:title="state.title"
              v-model:serial-number="state.serialNumber"
              v-model:description="state.description"
              v-model:language-id="state.languageId"
              v-model:country-id="state.countryId"
              v-model:rating="state.rating"
              v-model:release-at="state.releaseAt"
              :preview-url="previewUrl"
              :has-cover="hasCover"
              :cover-required="!target"
              :disabled="submitting"
              :cover-error="coverError"
              :cover-file-name="coverFileName"
              :language-items="languageItems"
              :country-items="countryItems"
              :options-loading="optionsLoading"
              @pick-cover="clearCoverError"
              @cover-file="acceptCoverFile"
            />
          </div>
        </section>

        <section class="video-series-form__section" :aria-labelledby="taxonomySectionId">
          <h3 :id="taxonomySectionId" class="video-series-form__section-title">归档分类</h3>
          <div class="video-series-form__section-body">
            <VideoSeriesTaxonomyFields
              v-model:mosaic-type-id="state.mosaicTypeId"
              v-model:publisher-id="state.publisherId"
              v-model:tag-ids="state.tagIds"
              v-model:actress-ids="state.actressIds"
              :mosaic-items="mosaicTypeItems"
              :publisher-items="publisherItems"
              :tag-items="tagItems"
              :actress-items="actressItems"
              :options-loading="optionsLoading"
            />
          </div>
        </section>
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
:global(.video-series-drawer__header) {
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg));
}

:global(.video-series-drawer__footer) {
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--ui-bg));
}

:global(.video-series-drawer__body) {
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.video-series-drawer__body::-webkit-scrollbar) {
  width: 8px;
}

:global(.video-series-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background-color: var(--ui-scrollbar-muted);
}

:global(.video-series-drawer__body::-webkit-scrollbar-thumb:hover) {
  background-color: var(--ui-scrollbar-toned);
}

.video-series-drawer__title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.video-series-drawer__title-mark {
  flex: none;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background-color: var(--ui-primary);
}

.video-series-drawer__error,
.video-series-drawer__warning {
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

.video-series-drawer__error {
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
}

.video-series-drawer__warning {
  align-items: center;
  background-color: color-mix(in srgb, var(--ui-warning) 10%, transparent);
  color: color-mix(in srgb, var(--ui-warning) 75%, var(--ui-text-highlighted));
}

.video-series-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-series-drawer__warning-text {
  flex: 1;
  min-width: 0;
}

.video-series-form {
  display: flex;
  flex-direction: column;

  &__section {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    column-gap: 16px;
    align-items: start;

    & + & {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px solid var(--ui-border);
    }
  }

  &__section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding-top: 2px;
    color: var(--ui-text-muted);
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.06em;
    line-height: 1.5;
    white-space: nowrap;

    &::before {
      content: '';
      flex: none;
      width: 3px;
      height: 12px;
      border-radius: 999px;
      background-color: var(--ui-primary);
    }
  }

  &__section-body {
    min-width: 0;
  }
}

@media (max-width: 760px) {
  .video-series-form__section {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
  }

  .video-series-form__section-title {
    padding-top: 0;
  }
}
</style>
