<script setup lang="ts">
import type { VideoEpisodeVo } from '~/types/episode';
import type { SeriesSelectItem, VideoSeriesVo } from '~/types/series';
import { createUploadTask, getHugeFileUploadErrorMessage } from '~/api/huge-file-upload';
import type { VideoEpisodeFormSavedPayload } from '~/composables/useVideoEpisodeForm';
import { useVideoEpisodeForm } from '~/composables/useVideoEpisodeForm';
import { NO_EPISODE_SERIES_VALUE } from '~/utils/episode';
import VideoEpisodeBasicFields from './VideoEpisodeBasicFields.vue';

const formId = useId();

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  series,
  seriesLoading = false,
  seriesError = '',
  defaultSeriesId = '',
} = defineProps<{
  target: VideoEpisodeVo | null;
  series: VideoSeriesVo[];
  seriesLoading?: boolean;
  seriesError?: string;
  defaultSeriesId?: string;
}>();

const emit = defineEmits<{
  saved: [payload: VideoEpisodeFormSavedPayload];
  retrySeries: [];
}>();

const {
  state,
  submitting,
  submitError,
  stillError,
  stillFileName,
  videoDraft,
  videoError,
  videoFileName,
  previewUrl,
  hasStill,
  drawerTitle,
  resetForm,
  validate,
  acceptStillFile,
  clearStillError,
  acceptVideoFile,
  clearVideoError,
  submit,
} = useVideoEpisodeForm(() => target);

const toast = useToast();
const creatingUploadTask = ref(false);
const busy = computed(() => submitting.value || creatingUploadTask.value);

const seriesItems = computed<SeriesSelectItem[]>(() => {
  const items: SeriesSelectItem[] = [
    { label: '请选择剧集', value: NO_EPISODE_SERIES_VALUE },
    ...series.map((item) => ({
      label: item.title || `剧集 #${item.id}`,
      value: item.id,
    })),
  ];
  const currentSeriesId = target?.seriesId;

  // 当前已关联的剧集不在目录里时仍保留，避免编辑时下拉显示为空。
  if (currentSeriesId && !items.some((item) => item.value === currentSeriesId)) {
    items.push({ label: `剧集 #${currentSeriesId}`, value: currentSeriesId });
  }

  return items;
});

const drawerUi = {
  content: 'w-[600px] max-w-[calc(100vw-2rem)] h-full max-h-screen rounded-none',
  container: 'h-full min-h-0 w-full gap-0 overflow-hidden p-0',
  header: 'video-episode-drawer__header shrink-0 border-b border-default px-6 py-4',
  title: 'text-[17px] font-semibold',
  body: 'video-episode-drawer__body min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5',
  footer:
    'video-episode-drawer__footer shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

function focusTitleInput(): void {
  document.querySelector<HTMLElement>('.video-episode-basic-fields__title input')?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    // 每次打开都重新拉取剧集目录，避免刚新建的剧集不在下拉选项里。
    emit('retrySeries');
    resetForm();
    if (!target && defaultSeriesId && series.some((item) => item.id === defaultSeriesId)) {
      state.seriesId = defaultSeriesId;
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
  if (busy.value) return;

  const result = await submit();

  if (!result) {
    if (videoError.value) {
      document.querySelector<HTMLElement>('.video-movie-video-field__choose')?.focus();
    } else if (stillError.value) {
      document.querySelector<HTMLElement>('.video-episode-still-field__choose')?.focus();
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
          jsonData: JSON.stringify({ type: 'episode', id: result.id }),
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
      <span class="video-episode-drawer__title">
        <span class="video-episode-drawer__title-mark" aria-hidden="true" />
        {{ drawerTitle }}
      </span>
    </template>

    <template #body>
      <div v-if="submitError" class="video-episode-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-episode-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <div v-if="seriesError" class="video-episode-drawer__warning" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="video-episode-drawer__error-icon"
          aria-hidden="true"
        />
        <span class="video-episode-drawer__warning-text">{{ seriesError }}</span>
        <UButton
          label="重试"
          color="neutral"
          variant="outline"
          size="xs"
          :disabled="seriesLoading"
          @click="emit('retrySeries')"
        />
      </div>

      <UForm
        :id="formId"
        :state="state"
        :validate="validate"
        :disabled="busy"
        :loading-auto="false"
        class="video-episode-form"
        @submit="handleSubmit"
      >
        <VideoEpisodeBasicFields
          v-model:title="state.title"
          v-model:episode-number="state.episodeNumber"
          v-model:series-id="state.seriesId"
          :series-items="seriesItems"
          :series-loading="seriesLoading"
          :preview-url="previewUrl"
          :has-still="hasStill"
          :disabled="busy"
          :still-error="stillError"
          :still-file-name="stillFileName"
          :show-video="!target"
          :video-error="videoError"
          :video-file-name="videoFileName"
          @pick-still="clearStillError"
          @still-file="acceptStillFile"
          @pick-video="clearVideoError"
          @video-file="acceptVideoFile"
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
:global(.video-episode-drawer__header) {
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg));
}

:global(.video-episode-drawer__footer) {
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--ui-bg));
}

:global(.video-episode-drawer__body) {
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ui-scrollbar-muted) transparent;
}

:global(.video-episode-drawer__body::-webkit-scrollbar) {
  width: 8px;
}

:global(.video-episode-drawer__body::-webkit-scrollbar-thumb) {
  border-radius: 4px;
  background-color: var(--ui-scrollbar-muted);
}

:global(.video-episode-drawer__body::-webkit-scrollbar-thumb:hover) {
  background-color: var(--ui-scrollbar-toned);
}

.video-episode-drawer__title {
  display: inline-flex;
  align-items: center;
  gap: 10px;
}

.video-episode-drawer__title-mark {
  flex: none;
  width: 3px;
  height: 18px;
  border-radius: 999px;
  background-color: var(--ui-primary);
}

.video-episode-drawer__error,
.video-episode-drawer__warning {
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

.video-episode-drawer__error {
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
}

.video-episode-drawer__warning {
  align-items: center;
  background-color: color-mix(in srgb, var(--ui-warning) 10%, transparent);
  color: color-mix(in srgb, var(--ui-warning) 75%, var(--ui-text-highlighted));
}

.video-episode-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.video-episode-drawer__warning-text {
  flex: 1;
  min-width: 0;
}

.video-episode-form {
  display: flex;
  flex-direction: column;
}
</style>
