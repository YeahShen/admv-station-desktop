<script setup lang="ts">
import type { FormInputEvents } from '@nuxt/ui';
import type { ActressVo } from '~/api/actress';
import type { CountryVo } from '~/api/country';
import { createUploadTask, getHugeFileUploadErrorMessage } from '~/api/huge-file-upload';
import type { LanguageVo } from '~/api/language';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import type { VideoTagVo } from '~/api/video-tag';
import type { VideoMovieVo } from '~/types/movie';
import type { MovieVideoInitial } from '~/composables/useMovieVideoPicker';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';
import { useVideoMovieForm } from '~/composables/useVideoMovieForm';
import { useVideoMovieFormItems } from '~/composables/useVideoMovieFormItems';
import { getMovieTitleFromVideoFileName } from '~/utils/movie';
import VideoMovieBasicFields from './VideoMovieBasicFields.vue';
import VideoMovieTaxonomyFields from './VideoMovieTaxonomyFields.vue';

const FORM_ID = 'video-movie-form';
// UForm 在提交时会强制校验；空数组关闭 input、blur、change 的即时校验。
const FORM_VALIDATE_ON: FormInputEvents[] = [];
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
  initialVideo = null,
  initialCover = null,
} = defineProps<{
  target: VideoMovieVo | null;
  languages: LanguageVo[];
  countries: CountryVo[];
  mosaicTypes: VideoMosaicTypeVo[];
  publishers: VideoPublisherVo[];
  tags: VideoTagVo[];
  actresses: ActressVo[];
  optionsLoading?: boolean;
  optionsError?: string;
  initialVideo?: MovieVideoInitial | null;
  initialCover?: File | null;
}>();

const emit = defineEmits<{
  saved: [payload: VideoMovieFormSavedPayload];
  retryOptions: [];
}>();

const toast = useToast();

const {
  state,
  submitting,
  submitError,
  coverError,
  coverFileName,
  previewUrl,
  hasCover,
  drawerTitle,
  videoDraft,
  videoError,
  videoFileName,
  resetForm,
  validate,
  acceptCoverFile,
  clearCoverError,
  acceptVideoFile,
  acceptInitialVideo,
  clearVideoError,
  submit,
} = useVideoMovieForm(() => target);

const creatingUploadTask = ref(false);
const busy = computed(() => submitting.value || creatingUploadTask.value);
// 媒体文件校验由选择器计算，和表单字段一样只在点击保存后展示。
const submittedCoverError = ref('');
const submittedVideoError = ref('');

const { languageItems, countryItems, mosaicTypeItems, publisherItems, tagItems, actressItems } =
  useVideoMovieFormItems(() => target, {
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
  header: 'video-movie-drawer__header shrink-0 border-b border-default px-6 py-4',
  title: 'text-[17px] font-semibold',
  body: 'video-movie-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3.5',
  footer:
    'video-movie-drawer__footer shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.video-movie-basic-fields__title input')?.focus();
}

function syncSubmittedMediaErrors(): void {
  submittedCoverError.value = coverError.value;
  submittedVideoError.value = videoError.value;
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    if (initialVideo) {
      acceptInitialVideo(initialVideo);
      if (!target) state.title = getMovieTitleFromVideoFileName(videoFileName.value);
    }
    if (initialCover) acceptCoverFile(initialCover);
    submittedCoverError.value = '';
    submittedVideoError.value = '';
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
  if (busy.value) return;

  const result = await submit();
  syncSubmittedMediaErrors();

  if (!result) {
    if (videoError.value) {
      document.querySelector<HTMLElement>('.video-movie-video-field__choose')?.focus();
    } else if (coverError.value) {
      document.querySelector<HTMLElement>('.video-movie-cover-field__choose')?.focus();
    }
    return;
  }

  if (result.mode === 'create') {
    const video = videoDraft.value;

    if (video) {
      creatingUploadTask.value = true;

      try {
        const task = {
          fileType: 'VIDEO',
          jsonData: JSON.stringify({ type: 'movie', id: result.id }),
        } as const;
        await createUploadTask(
          video.file
            ? { ...task, file: video.file }
            : {
                ...task,
                filePath: video.filePath,
                fileName: video.name,
                fileSize: video.size,
              },
        );
      } catch (error: unknown) {
        toast.add({
          title: '上传任务创建失败',
          description: getHugeFileUploadErrorMessage(error, '请稍后重试'),
          color: 'error',
        });
      } finally {
        creatingUploadTask.value = false;
      }
    }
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
    :close="!busy"
    :dismissible="!busy"
    :ui="drawerUi"
    @after:enter="focusTitleInput"
  >
    <template #title>
      <span class="video-movie-drawer__title">
        <span class="video-movie-drawer__title-mark" aria-hidden="true" />
        {{ drawerTitle }}
      </span>
    </template>

    <template #body>
      <div v-if="submitError" class="video-movie-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-movie-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <div v-if="optionsError" class="video-movie-drawer__warning" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-movie-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="video-movie-drawer__warning-text">{{ optionsError }}</span>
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
        :id="FORM_ID"
        :state="state"
        :validate="validate"
        :validate-on="FORM_VALIDATE_ON"
        :disabled="busy"
        :loading-auto="false"
        class="video-movie-form"
        @error="syncSubmittedMediaErrors"
        @submit="handleSubmit"
      >
        <section class="video-movie-form__section" :aria-labelledby="basicSectionId">
          <h3 :id="basicSectionId" class="video-movie-form__section-title">影片资料</h3>
          <div class="video-movie-form__section-body">
            <VideoMovieBasicFields
              v-model:title="state.title"
              v-model:description="state.description"
              v-model:language-id="state.languageId"
              v-model:country-id="state.countryId"
              v-model:rating="state.rating"
              v-model:release-at="state.releaseAt"
              :preview-url="previewUrl"
              :has-cover="hasCover"
              :cover-required="!target"
              :disabled="busy"
              :cover-error="submittedCoverError"
              :cover-file-name="coverFileName"
              :show-video="!target"
              :video-error="submittedVideoError"
              :video-file-name="videoFileName"
              :language-items="languageItems"
              :country-items="countryItems"
              :options-loading="optionsLoading"
              @pick-cover="clearCoverError"
              @cover-file="acceptCoverFile"
              @pick-video="clearVideoError"
              @video-file="acceptVideoFile"
            />
          </div>
        </section>

        <section class="video-movie-form__section" :aria-labelledby="taxonomySectionId">
          <h3 :id="taxonomySectionId" class="video-movie-form__section-title">归档分类</h3>
          <div class="video-movie-form__section-body">
            <VideoMovieTaxonomyFields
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
        :disabled="busy"
        @click="open = false"
      />
      <UButton
        type="submit"
        :form="FORM_ID"
        label="保存"
        color="primary"
        size="md"
        class="av-primary-button"
        :loading="busy"
        :disabled="busy"
      />
    </template>
  </UDrawer>
</template>

<style scoped lang="scss">
:global(.video-movie-drawer__header) {
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg));
}

:global(.video-movie-drawer__footer) {
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--ui-bg));
}

:global(.video-movie-drawer__body) {
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.video-movie-drawer__body::-webkit-scrollbar) {
  width: 8px;
}

:global(.video-movie-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background-color: var(--ui-scrollbar-muted);
}

:global(.video-movie-drawer__body::-webkit-scrollbar-thumb:hover) {
  background-color: var(--ui-scrollbar-toned);
}

.video-movie-drawer__title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.video-movie-drawer__title-mark {
  flex: none;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background-color: var(--ui-primary);
}

.video-movie-drawer__error,
.video-movie-drawer__warning {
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

.video-movie-drawer__error {
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
}

.video-movie-drawer__warning {
  align-items: center;
  background-color: color-mix(in srgb, var(--ui-warning) 10%, transparent);
  color: color-mix(in srgb, var(--ui-warning) 75%, var(--ui-text-highlighted));
}

.video-movie-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-movie-drawer__warning-text {
  flex: 1;
  min-width: 0;
}

.video-movie-form {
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
  .video-movie-form__section {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
  }

  .video-movie-form__section-title {
    padding-top: 0;
  }
}
</style>
