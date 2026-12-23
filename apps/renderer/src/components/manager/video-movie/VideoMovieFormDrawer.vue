<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import type { CountryVo } from '~/api/country';
import { createUploadTask, getHugeFileUploadErrorMessage } from '~/api/huge-file-upload';
import type { LanguageVo } from '~/api/language';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import type { VideoTagVo } from '~/api/video-tag';
import type { VideoMovieVo } from '~/types/movie';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';
import { useVideoMovieForm } from '~/composables/useVideoMovieForm';
import { useVideoMovieFormItems } from '~/composables/useVideoMovieFormItems';
import VideoMovieBasicFields from './VideoMovieBasicFields.vue';
import VideoMovieTaxonomyFields from './VideoMovieTaxonomyFields.vue';

const FORM_ID = 'video-movie-form';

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
  videoFile,
  videoError,
  videoFileName,
  resetForm,
  validate,
  acceptCoverFile,
  clearCoverError,
  acceptVideoFile,
  clearVideoError,
  submit,
} = useVideoMovieForm(() => target);

const creatingUploadTask = ref(false);
const busy = computed(() => submitting.value || creatingUploadTask.value);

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
  content: 'w-[720px] max-w-[calc(100vw-2rem)] h-full max-h-screen',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  title: 'text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.video-movie-basic-fields__title input')?.focus();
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
  if (busy.value) return;

  const result = await submit();

  if (!result) {
    if (videoError.value) {
      document.querySelector<HTMLElement>('.video-movie-video-field__choose')?.focus();
    } else if (coverError.value) {
      document.querySelector<HTMLElement>('.video-movie-cover-field__choose')?.focus();
    }
    return;
  }

  if (result.mode === 'create') {
    const file = videoFile.value;

    if (file) {
      creatingUploadTask.value = true;

      try {
        await createUploadTask({
          file,
          fileType: 'VIDEO',
          jsonData: JSON.stringify({ type: 'movie', id: result.id }),
        });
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
        :disabled="busy"
        :loading-auto="false"
        class="video-movie-form"
        @submit="handleSubmit"
      >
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
          :cover-error="coverError"
          :cover-file-name="coverFileName"
          :show-video="!target"
          :video-error="videoError"
          :video-file-name="videoFileName"
          :language-items="languageItems"
          :country-items="countryItems"
          :options-loading="optionsLoading"
          @pick-cover="clearCoverError"
          @cover-file="acceptCoverFile"
          @pick-video="clearVideoError"
          @video-file="acceptVideoFile"
        />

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
  gap: 18px;
}
</style>
