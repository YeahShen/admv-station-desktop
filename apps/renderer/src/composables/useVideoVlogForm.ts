import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { CreateVideoVlogDto, UpdateVideoVlogDto, VideoVlogVo } from '~/types/vlog';
import {
  createVideoVlog,
  getVideoVlogErrorMessage,
  updateVideoVlog,
  validateVlogCover,
} from '~/api/video-vlog';
import { validateMovieVideo } from '~/api/video-movie';
import { useMovieVideoPicker } from '~/composables/useMovieVideoPicker';
import { useVlogCoverPicker } from '~/composables/useVlogCoverPicker';
import { NO_VLOG_ACTRESS_VALUE, toVlogDateTimeApi, toVlogDateTimeInput } from '~/utils/vlog';

export interface VideoVlogFormState {
  title: string;
  description: string;
  actressId: string;
  rating: number | null;
  durationSeconds: number | null;
  publishedAt: string;
}

export interface VideoVlogFormSavedPayload {
  id: string;
  title: string;
  mode: 'create' | 'edit';
}

export const VLOG_TITLE_MAX_LENGTH = 200;
export const VLOG_DESCRIPTION_MAX_LENGTH = 255;
export const VLOG_RATING_MAX = 0.99;

export function useVideoVlogForm(target: MaybeRefOrGetter<VideoVlogVo | null>) {
  const state = reactive<VideoVlogFormState>({
    title: '',
    description: '',
    actressId: NO_VLOG_ACTRESS_VALUE,
    rating: null,
    durationSeconds: null,
    publishedAt: '',
  });
  const submitting = ref(false);
  const submitError = ref('');

  const { coverFile, coverError, localPreviewUrl, resetCover, clearCoverError, acceptCoverFile } =
    useVlogCoverPicker();
  const {
    videoDraft,
    videoError,
    videoFileName,
    resetVideo,
    clearVideoError,
    acceptVideoFile,
    acceptInitialVideo,
  } = useMovieVideoPicker();

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑 Vlog' : '新建 Vlog'));

  const previewUrl = computed(() => localPreviewUrl.value || currentTarget.value?.coverUrl || '');
  const hasCover = computed(() => Boolean(previewUrl.value));
  const coverFileName = computed(() => coverFile.value?.name ?? '');

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.description = current?.description ?? '';
    state.actressId = current?.actressId || NO_VLOG_ACTRESS_VALUE;
    state.rating = current?.rating ?? null;
    state.durationSeconds = current?.durationSeconds ?? null;
    state.publishedAt = toVlogDateTimeInput(current?.publishedAt ?? '');
    submitError.value = '';
    resetCover();
    resetVideo();
  }

  function validate(nextState: Partial<VideoVlogFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const description = (nextState.description ?? '').trim();
    const actressId = nextState.actressId ?? '';
    const rating = nextState.rating;
    const durationSeconds = nextState.durationSeconds;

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

    if (rating !== null && rating !== undefined) {
      if (!Number.isFinite(rating) || rating < 0 || rating > VLOG_RATING_MAX) {
        errors.push({ name: 'rating', message: '评分需在 0.00 到 0.99 之间' });
      }
    }

    if (durationSeconds !== null && durationSeconds !== undefined) {
      if (
        !Number.isFinite(durationSeconds) ||
        durationSeconds < 0 ||
        !Number.isInteger(durationSeconds)
      ) {
        errors.push({ name: 'durationSeconds', message: '时长需为不小于 0 的整数' });
      }
    }

    return errors;
  }

  watch(
    () => [
      state.title,
      state.description,
      state.actressId,
      state.rating,
      state.durationSeconds,
      state.publishedAt,
    ],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<VideoVlogFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    const description = state.description.trim();
    const actressId = state.actressId === NO_VLOG_ACTRESS_VALUE ? '' : state.actressId.trim();
    const rating =
      typeof state.rating === 'number' && Number.isFinite(state.rating) ? state.rating : null;
    const durationSeconds =
      typeof state.durationSeconds === 'number' && Number.isFinite(state.durationSeconds)
        ? state.durationSeconds
        : null;
    const publishedAt = toVlogDateTimeApi(state.publishedAt);

    if (!title || !actressId) return null;
    if (coverError.value) return null;

    const file = coverFile.value;
    const current = currentTarget.value;
    if (!current && !file) {
      coverError.value = '请选择封面文件';
      return null;
    }

    if (file) {
      const validation = validateVlogCover(file);
      if (validation) {
        coverError.value = validation;
        return null;
      }
    }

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
        const payload: UpdateVideoVlogDto = {
          id: current.id,
          actressId,
          title,
          description,
        };
        if (rating !== null) payload.rating = rating;
        if (durationSeconds !== null) payload.durationSeconds = durationSeconds;
        if (publishedAt) payload.publishedAt = publishedAt;
        if (file) payload.coverFile = file;

        const item = await updateVideoVlog(payload);
        return { id: item.id, title: item.title, mode: 'edit' };
      }

      if (!file) {
        coverError.value = '请选择封面文件';
        return null;
      }

      const payload: CreateVideoVlogDto = {
        actressId,
        title,
        coverFile: file,
      };
      if (description) payload.description = description;
      if (rating !== null) payload.rating = rating;
      if (durationSeconds !== null) payload.durationSeconds = durationSeconds;
      if (publishedAt) payload.publishedAt = publishedAt;

      const id = await createVideoVlog(payload);
      return { id, title, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoVlogErrorMessage(error, '保存失败，请稍后重试');
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return {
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
  };
}
