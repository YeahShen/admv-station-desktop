import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type {
  CreatePhotobookDto,
  PhotobookFeatured,
  PhotobookVo,
  UpdatePhotobookDto,
} from '~/types/photobook';
import {
  createPhotobook,
  getPhotobookErrorMessage,
  updatePhotobook,
  validatePhotobookCover,
} from '~/api/photobook';
import { usePhotobookCoverPicker } from '~/composables/usePhotobookCoverPicker';
import { NO_PHOTOBOOK_ACTRESS_VALUE } from '~/utils/photobook';

export interface PhotobookFormState {
  title: string;
  actressId: string;
  isFeatured: boolean;
}

export interface PhotobookFormSavedPayload {
  id: string;
  title: string;
  mode: 'create' | 'edit';
}

export const PHOTOBOOK_TITLE_MAX_LENGTH = 200;

export function usePhotobookForm(target: MaybeRefOrGetter<PhotobookVo | null>) {
  const state = reactive<PhotobookFormState>({
    title: '',
    actressId: NO_PHOTOBOOK_ACTRESS_VALUE,
    isFeatured: false,
  });
  const submitting = ref(false);
  const submitError = ref('');

  const { coverFile, coverError, localPreviewUrl, resetCover, clearCoverError, acceptCoverFile } =
    usePhotobookCoverPicker();

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑写真集' : '新建写真集'));

  const previewUrl = computed(() => localPreviewUrl.value || currentTarget.value?.coverUrl || '');
  const hasCover = computed(() => Boolean(previewUrl.value));
  const coverFileName = computed(() => coverFile.value?.name ?? '');

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.actressId = current?.actressId || NO_PHOTOBOOK_ACTRESS_VALUE;
    state.isFeatured = current?.isFeatured === 1;
    submitError.value = '';
    resetCover();
  }

  function validate(nextState: Partial<PhotobookFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const actressId = nextState.actressId ?? '';

    if (!title) {
      errors.push({ name: 'title', message: '请输入写真集标题' });
    } else if (title.length > PHOTOBOOK_TITLE_MAX_LENGTH) {
      errors.push({
        name: 'title',
        message: `写真集标题不能超过 ${PHOTOBOOK_TITLE_MAX_LENGTH} 个字符`,
      });
    }

    if (!actressId || actressId === NO_PHOTOBOOK_ACTRESS_VALUE) {
      errors.push({ name: 'actressId', message: '请选择演员' });
    }

    return errors;
  }

  watch(
    () => [state.title, state.actressId, state.isFeatured],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<PhotobookFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    const actressId = state.actressId === NO_PHOTOBOOK_ACTRESS_VALUE ? '' : state.actressId.trim();

    if (!title || !actressId) return null;
    if (coverError.value) return null;

    const file = coverFile.value;
    const current = currentTarget.value;
    if (!current && !file) {
      coverError.value = '请选择封面文件';
      return null;
    }

    if (file) {
      const validation = validatePhotobookCover(file);
      if (validation) {
        coverError.value = validation;
        return null;
      }
    }

    submitting.value = true;
    submitError.value = '';
    const isFeatured: PhotobookFeatured = state.isFeatured ? 1 : 0;

    try {
      if (current) {
        const payload: UpdatePhotobookDto = { id: current.id, title, actressId, isFeatured };
        if (file) payload.coverFile = file;

        const item = await updatePhotobook(payload);
        return { id: item.id, title: item.title, mode: 'edit' };
      }

      if (!file) {
        coverError.value = '请选择封面文件';
        return null;
      }

      const payload: CreatePhotobookDto = { title, coverFile: file, actressId, isFeatured };
      const item = await createPhotobook(payload);
      return { id: item.id, title: item.title, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getPhotobookErrorMessage(error, '保存失败，请稍后重试');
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
