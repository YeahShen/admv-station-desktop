import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { CreateVideoSeriesDto, UpdateVideoSeriesDto, VideoSeriesVo } from '~/types/series';
import {
  createVideoSeries,
  getVideoSeriesErrorMessage,
  updateVideoSeries,
  validateSeriesCover,
} from '~/api/video-series';
import { useSeriesCoverPicker } from '~/composables/useSeriesCoverPicker';
import {
  NO_SERIES_COUNTRY_VALUE,
  NO_SERIES_LANGUAGE_VALUE,
  NO_SERIES_MOSAIC_TYPE_VALUE,
  NO_SERIES_PUBLISHER_VALUE,
  toSeriesDateTimeApi,
  toSeriesDateTimeInput,
} from '~/utils/series';

export interface VideoSeriesFormState {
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

export interface VideoSeriesFormSavedPayload {
  id: string;
  title: string;
  mode: 'create' | 'edit';
}

export const SERIES_TITLE_MAX_LENGTH = 255;
export const SERIES_SERIAL_NUMBER_MAX_LENGTH = 255;
export const SERIES_DESCRIPTION_MAX_LENGTH = 255;
export const SERIES_RATING_MAX = 9.99;

export function useVideoSeriesForm(target: MaybeRefOrGetter<VideoSeriesVo | null>) {
  const state = reactive<VideoSeriesFormState>({
    title: '',
    serialNumber: '',
    description: '',
    languageId: NO_SERIES_LANGUAGE_VALUE,
    countryId: NO_SERIES_COUNTRY_VALUE,
    rating: null,
    mosaicTypeId: NO_SERIES_MOSAIC_TYPE_VALUE,
    publisherId: NO_SERIES_PUBLISHER_VALUE,
    releaseAt: '',
    tagIds: [],
    actressIds: [],
  });
  const submitting = ref(false);
  const submitError = ref('');

  const { coverFile, coverError, localPreviewUrl, resetCover, clearCoverError, acceptCoverFile } =
    useSeriesCoverPicker();

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑剧集' : '新建剧集'));

  const previewUrl = computed(() => localPreviewUrl.value || currentTarget.value?.coverUrl || '');
  const hasCover = computed(() => Boolean(previewUrl.value));
  const coverFileName = computed(() => coverFile.value?.name ?? '');

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.serialNumber = current?.serialNumber ?? '';
    state.description = current?.description ?? '';
    state.languageId = current?.language?.id || NO_SERIES_LANGUAGE_VALUE;
    state.countryId = current?.country?.id || NO_SERIES_COUNTRY_VALUE;
    state.rating = current?.rating ?? null;
    state.mosaicTypeId = current?.mosaicType?.id || NO_SERIES_MOSAIC_TYPE_VALUE;
    state.publisherId = current?.publisher?.id || NO_SERIES_PUBLISHER_VALUE;
    state.releaseAt = toSeriesDateTimeInput(current?.releasedAt ?? '');
    state.tagIds = current?.tags.map((tag) => tag.id) ?? [];
    state.actressIds = current?.actresses.map((actress) => actress.id) ?? [];
    submitError.value = '';
    resetCover();
  }

  function validate(nextState: Partial<VideoSeriesFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const serialNumber = (nextState.serialNumber ?? '').trim();
    const description = (nextState.description ?? '').trim();
    const languageId = nextState.languageId ?? '';
    const countryId = nextState.countryId ?? '';
    const rating = nextState.rating;

    if (!title) {
      errors.push({ name: 'title', message: '请输入剧集标题' });
    } else if (title.length > SERIES_TITLE_MAX_LENGTH) {
      errors.push({
        name: 'title',
        message: `剧集标题不能超过 ${SERIES_TITLE_MAX_LENGTH} 个字符`,
      });
    }

    if (!serialNumber) {
      errors.push({ name: 'serialNumber', message: '请输入番号' });
    } else if (serialNumber.length > SERIES_SERIAL_NUMBER_MAX_LENGTH) {
      errors.push({
        name: 'serialNumber',
        message: `番号不能超过 ${SERIES_SERIAL_NUMBER_MAX_LENGTH} 个字符`,
      });
    }

    if (description.length > SERIES_DESCRIPTION_MAX_LENGTH) {
      errors.push({
        name: 'description',
        message: `剧集简介不能超过 ${SERIES_DESCRIPTION_MAX_LENGTH} 个字符`,
      });
    }

    if (!languageId || languageId === NO_SERIES_LANGUAGE_VALUE) {
      errors.push({ name: 'languageId', message: '请选择语言' });
    }

    if (!countryId || countryId === NO_SERIES_COUNTRY_VALUE) {
      errors.push({ name: 'countryId', message: '请选择国家/地区' });
    }

    if (rating !== null && rating !== undefined) {
      if (!Number.isFinite(rating) || rating < 0 || rating > SERIES_RATING_MAX) {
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

  async function submit(): Promise<VideoSeriesFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    const serialNumber = state.serialNumber.trim();
    const description = state.description.trim();
    const languageId = state.languageId === NO_SERIES_LANGUAGE_VALUE ? '' : state.languageId.trim();
    const countryId = state.countryId === NO_SERIES_COUNTRY_VALUE ? '' : state.countryId.trim();
    const mosaicTypeId =
      state.mosaicTypeId === NO_SERIES_MOSAIC_TYPE_VALUE ? '' : state.mosaicTypeId.trim();
    const publisherId =
      state.publisherId === NO_SERIES_PUBLISHER_VALUE ? '' : state.publisherId.trim();
    const rating =
      typeof state.rating === 'number' && Number.isFinite(state.rating) ? state.rating : null;
    const releaseAt = toSeriesDateTimeApi(state.releaseAt);
    const tagIds = Array.from(
      new Set(state.tagIds.map((id) => id.trim()).filter((id) => Boolean(id))),
    );
    const actressIds = Array.from(
      new Set(state.actressIds.map((id) => id.trim()).filter((id) => Boolean(id))),
    );

    if (!title || !serialNumber || !languageId || !countryId) return null;
    if (coverError.value) return null;

    const file = coverFile.value;
    const current = currentTarget.value;
    if (!current && !file) {
      coverError.value = '请选择封面文件';
      return null;
    }

    if (file) {
      const validation = validateSeriesCover(file);
      if (validation) {
        coverError.value = validation;
        return null;
      }
    }

    submitting.value = true;
    submitError.value = '';

    try {
      if (current) {
        const payload: UpdateVideoSeriesDto = {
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

        const item = await updateVideoSeries(payload);
        return { id: item.id, title: item.title, mode: 'edit' };
      }

      if (!file) {
        coverError.value = '请选择封面文件';
        return null;
      }

      const payload: CreateVideoSeriesDto = {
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

      const id = await createVideoSeries(payload);
      return { id, title, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoSeriesErrorMessage(error, '保存失败，请稍后重试');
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
    resetForm,
    validate,
    acceptCoverFile,
    clearCoverError,
    submit,
  };
}
