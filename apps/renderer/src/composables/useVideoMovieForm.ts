import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { CreateVideoMovieDto, UpdateVideoMovieDto, VideoMovieVo } from '~/types/movie';
import {
  createVideoMovie,
  getVideoMovieErrorMessage,
  updateVideoMovie,
  validateMovieCover,
  validateMovieVideo,
} from '~/api/video-movie';
import { useMovieCoverPicker } from '~/composables/useMovieCoverPicker';
import { useMovieVideoPicker } from '~/composables/useMovieVideoPicker';
import {
  NO_MOVIE_COUNTRY_VALUE,
  NO_MOVIE_LANGUAGE_VALUE,
  NO_MOVIE_MOSAIC_TYPE_VALUE,
  NO_MOVIE_PUBLISHER_VALUE,
  toMovieDateTimeApi,
  toMovieDateTimeInput,
} from '~/utils/movie';

export interface VideoMovieFormState {
  title: string;
  serialNumber: string;
  description: string;
  languageId: string;
  countryId: string;
  rating: number | null;
  mosaicTypeId: string;
  publisherId: string;
  releaseAt: string;
  tagIds: string[];
  actressIds: string[];
}

export interface VideoMovieFormSavedPayload {
  id: string;
  title: string;
  mode: 'create' | 'edit';
}

export const MOVIE_TITLE_MAX_LENGTH = 255;
export const MOVIE_SERIAL_NUMBER_MAX_LENGTH = 255;
export const MOVIE_DESCRIPTION_MAX_LENGTH = 255;
export const MOVIE_RATING_MAX = 9.99;

type SelectedIdLike = string | { value?: unknown };

// 兼容多选控件可能回传的选项对象，提交前统一收敛为去重后的字符串 ID。
function normalizeSelectedIds(values: readonly SelectedIdLike[]): string[] {
  const ids = new Set<string>();

  for (const item of values) {
    const raw = typeof item === 'string' ? item : item.value;
    if (typeof raw !== 'string') continue;

    const id = raw.trim();
    if (id) ids.add(id);
  }

  return [...ids];
}

export function useVideoMovieForm(target: MaybeRefOrGetter<VideoMovieVo | null>) {
  const state = reactive<VideoMovieFormState>({
    title: '',
    serialNumber: '',
    description: '',
    languageId: NO_MOVIE_LANGUAGE_VALUE,
    countryId: NO_MOVIE_COUNTRY_VALUE,
    rating: null,
    mosaicTypeId: NO_MOVIE_MOSAIC_TYPE_VALUE,
    publisherId: NO_MOVIE_PUBLISHER_VALUE,
    releaseAt: '',
    tagIds: [],
    actressIds: [],
  });
  const submitting = ref(false);
  const submitError = ref('');

  const { coverFile, coverError, localPreviewUrl, resetCover, clearCoverError, acceptCoverFile } =
    useMovieCoverPicker();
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
  const drawerTitle = computed(() => (isEditing.value ? '编辑电影' : '新建电影'));

  const previewUrl = computed(() => localPreviewUrl.value || currentTarget.value?.coverUrl || '');
  const hasCover = computed(() => Boolean(previewUrl.value));
  const coverFileName = computed(() => coverFile.value?.name ?? '');

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.serialNumber = current?.serialNumber ?? '';
    state.description = current?.description ?? '';
    state.languageId = current?.language?.id || NO_MOVIE_LANGUAGE_VALUE;
    state.countryId = current?.country?.id || NO_MOVIE_COUNTRY_VALUE;
    state.rating = current?.rating ?? null;
    state.mosaicTypeId = current?.mosaicType?.id || NO_MOVIE_MOSAIC_TYPE_VALUE;
    state.publisherId = current?.publisher?.id || NO_MOVIE_PUBLISHER_VALUE;
    state.releaseAt = toMovieDateTimeInput(current?.releaseAt ?? '');
    state.tagIds = current?.tags.map((tag) => tag.id) ?? [];
    state.actressIds = current?.actresses.map((actress) => actress.id) ?? [];
    submitError.value = '';
    resetCover();
    resetVideo();
  }

  function validate(nextState: Partial<VideoMovieFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const serialNumber = (nextState.serialNumber ?? '').trim();
    const description = (nextState.description ?? '').trim();
    const languageId = nextState.languageId ?? '';
    const countryId = nextState.countryId ?? '';
    const rating = nextState.rating;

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

  watch(
    () => [
      state.title,
      state.serialNumber,
      state.description,
      state.languageId,
      state.countryId,
      state.rating,
      state.mosaicTypeId,
      state.publisherId,
      state.releaseAt,
      state.tagIds.join('\u0000'),
      state.actressIds.join('\u0000'),
    ],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<VideoMovieFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    const serialNumber = state.serialNumber.trim();
    const description = state.description.trim();
    const languageId = state.languageId === NO_MOVIE_LANGUAGE_VALUE ? '' : state.languageId.trim();
    const countryId = state.countryId === NO_MOVIE_COUNTRY_VALUE ? '' : state.countryId.trim();
    const mosaicTypeId =
      state.mosaicTypeId === NO_MOVIE_MOSAIC_TYPE_VALUE ? '' : state.mosaicTypeId.trim();
    const publisherId =
      state.publisherId === NO_MOVIE_PUBLISHER_VALUE ? '' : state.publisherId.trim();
    const rating =
      typeof state.rating === 'number' && Number.isFinite(state.rating) ? state.rating : null;
    const releaseAt = toMovieDateTimeApi(state.releaseAt);
    const tagIds = normalizeSelectedIds(state.tagIds);
    const actressIds = normalizeSelectedIds(state.actressIds);

    if (!title || !serialNumber || !languageId || !countryId) return null;
    if (coverError.value) return null;

    const file = coverFile.value;
    const current = currentTarget.value;
    if (!current && !file) {
      coverError.value = '请选择封面文件';
      return null;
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

    if (file) {
      const validation = validateMovieCover(file);
      if (validation) {
        coverError.value = validation;
        return null;
      }
    }

    submitting.value = true;
    submitError.value = '';

    try {
      if (current) {
        const payload: UpdateVideoMovieDto = {
          id: current.id,
          title,
          serialNumber,
          description,
          languageId,
          countryId,
          mosaicTypeId,
          publisherId,
          tagIds,
          actresses: actressIds,
        };
        if (rating !== null) payload.rating = rating;
        if (releaseAt) payload.releaseAt = releaseAt;
        if (file) payload.coverFile = file;

        const item = await updateVideoMovie(payload);
        return { id: item.id, title: item.title, mode: 'edit' };
      }

      if (!file) {
        coverError.value = '请选择封面文件';
        return null;
      }

      const payload: CreateVideoMovieDto = {
        title,
        serialNumber,
        coverFile: file,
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

      const id = await createVideoMovie(payload);
      return { id, title, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoMovieErrorMessage(error, '保存失败，请稍后重试');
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
