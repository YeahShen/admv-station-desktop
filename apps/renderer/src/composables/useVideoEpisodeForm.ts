import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { CreateVideoEpisodeDto, UpdateVideoEpisodeDto, VideoEpisodeVo } from '~/types/episode';
import {
  createVideoEpisode,
  getVideoEpisodeErrorMessage,
  updateVideoEpisode,
  validateEpisodeStill,
} from '~/api/video-episode';
import { validateMovieVideo } from '~/api/video-movie';
import { useEpisodeStillPicker } from '~/composables/useEpisodeStillPicker';
import { useMovieVideoPicker } from '~/composables/useMovieVideoPicker';
import { NO_EPISODE_SERIES_VALUE } from '~/utils/episode';

export interface VideoEpisodeFormState {
  title: string;
  episodeNumber: string;
  seriesId: string;
}

export interface VideoEpisodeFormSavedPayload {
  id: string;
  title: string;
  episodeNumber: string;
  mode: 'create' | 'edit';
}

export const EPISODE_TITLE_MAX_LENGTH = 255;
export const EPISODE_NUMBER_MAX_LENGTH = 255;

export function useVideoEpisodeForm(target: MaybeRefOrGetter<VideoEpisodeVo | null>) {
  const state = reactive<VideoEpisodeFormState>({
    title: '',
    episodeNumber: '',
    seriesId: NO_EPISODE_SERIES_VALUE,
  });
  const submitting = ref(false);
  const submitError = ref('');

  const { stillFile, stillError, localPreviewUrl, resetStill, clearStillError, acceptStillFile } =
    useEpisodeStillPicker();
  const { videoDraft, videoError, videoFileName, resetVideo, clearVideoError, acceptVideoFile } =
    useMovieVideoPicker();

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑分集' : '新建分集'));

  const previewUrl = computed(() => localPreviewUrl.value || currentTarget.value?.stillUrl || '');
  const hasStill = computed(() => Boolean(previewUrl.value));
  const stillFileName = computed(() => stillFile.value?.name ?? '');

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.episodeNumber = current?.episodeNumber ?? '';
    state.seriesId = current?.seriesId || NO_EPISODE_SERIES_VALUE;
    submitError.value = '';
    resetStill();
    resetVideo();
  }

  function validate(nextState: Partial<VideoEpisodeFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const episodeNumber = (nextState.episodeNumber ?? '').trim();
    const seriesId = nextState.seriesId ?? '';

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

    return errors;
  }

  watch(
    () => [state.title, state.episodeNumber, state.seriesId],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<VideoEpisodeFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    const episodeNumber = state.episodeNumber.trim();
    const seriesId = state.seriesId === NO_EPISODE_SERIES_VALUE ? '' : state.seriesId.trim();

    if (!title || !episodeNumber || !seriesId) return null;
    if (stillError.value) return null;

    const file = stillFile.value;
    if (file) {
      const validation = validateEpisodeStill(file);
      if (validation) {
        stillError.value = validation;
        return null;
      }
    }

    const current = currentTarget.value;
    if (!current) {
      if (videoError.value) return null;

      const video = videoDraft.value;
      if (!video) {
        videoError.value = '请选择视频文件';
        return null;
      }

      const videoValidation = validateMovieVideo(video);
      if (videoValidation) {
        videoError.value = videoValidation;
        return null;
      }
    }

    submitting.value = true;
    submitError.value = '';

    try {
      if (current) {
        const payload: UpdateVideoEpisodeDto = {
          id: current.id,
          seriesId,
          title,
          episodeNumber,
        };
        if (file) payload.stillFile = file;

        const item = await updateVideoEpisode(payload);
        return {
          id: item.id,
          title: item.title,
          episodeNumber: item.episodeNumber,
          mode: 'edit',
        };
      }

      const payload: CreateVideoEpisodeDto = { seriesId, title, episodeNumber };
      if (file) payload.stillFile = file;

      const id = await createVideoEpisode(payload);
      return { id, title, episodeNumber, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoEpisodeErrorMessage(error, '保存失败，请稍后重试');
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return {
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
  };
}
