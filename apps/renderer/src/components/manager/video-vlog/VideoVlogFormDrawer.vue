<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import type { MovieVideoInitial } from '~/composables/useMovieVideoPicker';
import type { VlogSelectItem, VideoVlogVo } from '~/types/vlog';
import type { VideoVlogFormSavedPayload } from '~/composables/useVideoVlogForm';
import { createUploadTask, getHugeFileUploadErrorMessage } from '~/api/huge-file-upload';
import { useVideoVlogForm } from '~/composables/useVideoVlogForm';
import { getVlogTitleFromVideoFileName, NO_VLOG_ACTRESS_VALUE } from '~/utils/vlog';
import VideoVlogBasicFields from './VideoVlogBasicFields.vue';

const formId = useId();
const sectionId = useId();

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  actresses,
  optionsLoading = false,
  optionsError = '',
  initialVideo = null,
  initialCover = null,
} = defineProps<{
  target: VideoVlogVo | null;
  actresses: ActressVo[];
  optionsLoading?: boolean;
  optionsError?: string;
  initialVideo?: MovieVideoInitial | null;
  initialCover?: File | null;
}>();

const emit = defineEmits<{
  saved: [payload: VideoVlogFormSavedPayload];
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
} = useVideoVlogForm(() => target);

const toast = useToast();
const creatingUploadTask = ref(false);
const busy = computed(() => submitting.value || creatingUploadTask.value);

const actressItems = computed<VlogSelectItem[]>(() => {
  const items: VlogSelectItem[] = [
    { label: '选择演员', value: NO_VLOG_ACTRESS_VALUE },
    ...actresses.map((actress) => ({ label: actress.name, value: actress.id })),
  ];
  const currentActressId = target?.actressId;

  // 当前已关联的演员不在选项列表里时仍保留，避免编辑时下拉显示为空。
  if (currentActressId && !items.some((item) => item.value === currentActressId)) {
    items.push({ label: `演员 #${currentActressId}`, value: currentActressId });
  }

  return items;
});

const drawerUi = {
  content: 'w-[800px] max-w-[calc(100vw-2rem)] h-full max-h-screen rounded-none',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'video-vlog-drawer__header shrink-0 border-b border-default px-6 py-4',
  title: 'text-[17px] font-semibold',
  body: 'video-vlog-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3.5',
  footer:
    'video-vlog-drawer__footer shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.video-vlog-basic-fields__title input')?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    // 每次打开都重新拉取演员列表，避免其它管理页刚改过的选项仍是旧数据。
    emit('retryOptions');
    resetForm();
    if (initialVideo) {
      acceptInitialVideo(initialVideo);
      if (!target) state.title = getVlogTitleFromVideoFileName(videoFileName.value);
    }
    if (initialCover) acceptCoverFile(initialCover);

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
      document
        .querySelector<HTMLElement>('[role="dialog"] .video-movie-video-field__choose')
        ?.focus();
    } else if (coverError.value) {
      document
        .querySelector<HTMLElement>('[role="dialog"] .video-series-cover-field__choose')
        ?.focus();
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
          jsonData: JSON.stringify({ type: 'vlog', id: result.id }),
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
      <span class="video-vlog-drawer__title">
        <span class="video-vlog-drawer__title-mark" aria-hidden="true" />
        {{ drawerTitle }}
      </span>
    </template>

    <template #body>
      <div v-if="submitError" class="video-vlog-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-vlog-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <div v-if="optionsError" class="video-vlog-drawer__warning" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-vlog-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="video-vlog-drawer__warning-text">{{ optionsError }}</span>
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
        :disabled="busy"
        :loading-auto="false"
        class="video-vlog-form"
        @submit="handleSubmit"
      >
        <section class="video-vlog-form__section" :aria-labelledby="sectionId">
          <h3 :id="sectionId" class="video-vlog-form__section-title">Vlog 资料</h3>
          <div class="video-vlog-form__section-body">
            <VideoVlogBasicFields
              v-model:title="state.title"
              v-model:description="state.description"
              v-model:actress-id="state.actressId"
              v-model:rating="state.rating"
              v-model:duration-seconds="state.durationSeconds"
              v-model:published-at="state.publishedAt"
              :actress-items="actressItems"
              :preview-url="previewUrl"
              :has-cover="hasCover"
              :cover-required="!target"
              :show-video="!target"
              :disabled="busy"
              :cover-error="coverError"
              :cover-file-name="coverFileName"
              :video-error="videoError"
              :video-file-name="videoFileName"
              :options-loading="optionsLoading"
              @pick-cover="clearCoverError"
              @cover-file="acceptCoverFile"
              @pick-video="clearVideoError"
              @video-file="acceptVideoFile"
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
        :form="formId"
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
:global(.video-vlog-drawer__header) {
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg));
}

:global(.video-vlog-drawer__footer) {
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--ui-bg));
}

:global(.video-vlog-drawer__body) {
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.video-vlog-drawer__body::-webkit-scrollbar) {
  width: 8px;
}

:global(.video-vlog-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background-color: var(--ui-scrollbar-muted);
}

:global(.video-vlog-drawer__body::-webkit-scrollbar-thumb:hover) {
  background-color: var(--ui-scrollbar-toned);
}

.video-vlog-drawer__title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.video-vlog-drawer__title-mark {
  flex: none;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background-color: var(--ui-primary);
}

.video-vlog-drawer__error,
.video-vlog-drawer__warning {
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

.video-vlog-drawer__error {
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
}

.video-vlog-drawer__warning {
  align-items: center;
  background-color: color-mix(in srgb, var(--ui-warning) 10%, transparent);
  color: color-mix(in srgb, var(--ui-warning) 75%, var(--ui-text-highlighted));
}

.video-vlog-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-vlog-drawer__warning-text {
  flex: 1;
  min-width: 0;
}

.video-vlog-form {
  display: flex;
  flex-direction: column;

  &__section {
    display: grid;
    grid-template-columns: 72px minmax(0, 1fr);
    column-gap: 16px;
    align-items: start;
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
  .video-vlog-form__section {
    grid-template-columns: minmax(0, 1fr);
    row-gap: 12px;
  }

  .video-vlog-form__section-title {
    padding-top: 0;
  }
}
</style>
