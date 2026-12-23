import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { CreateVideoTagDto, UpdateVideoTagDto, VideoTagVo } from '~/api/video-tag';
import { createVideoTag, getVideoTagErrorMessage, updateVideoTag } from '~/api/video-tag';

export interface VideoTagFormState {
  title: string;
  description: string;
  color: string;
  sortOrder: number | null;
}

export interface VideoTagFormSavedPayload {
  item: VideoTagVo;
  mode: 'create' | 'edit';
}

export const VIDEO_TAG_TITLE_MAX_LENGTH = 255;
export const VIDEO_TAG_DESCRIPTION_MAX_LENGTH = 500;
export const VIDEO_TAG_COLOR_MAX_LENGTH = 20;

const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

export function useVideoTagForm(target: MaybeRefOrGetter<VideoTagVo | null>) {
  const state = reactive<VideoTagFormState>({
    title: '',
    description: '',
    color: '',
    sortOrder: 0,
  });
  const submitting = ref(false);
  const submitError = ref('');

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑视频标签' : '新建视频标签'));

  function resetForm(): void {
    const current = currentTarget.value;
    state.title = current?.title ?? '';
    state.description = current?.description ?? '';
    state.color = current?.color ?? '';
    state.sortOrder = current?.sortOrder ?? 0;
    submitError.value = '';
  }

  function validate(nextState: Partial<VideoTagFormState>): FormError[] {
    const errors: FormError[] = [];
    const title = (nextState.title ?? '').trim();
    const description = (nextState.description ?? '').trim();
    const color = (nextState.color ?? '').trim();
    const sortOrder = nextState.sortOrder;

    if (!title) {
      errors.push({ name: 'title', message: '请输入标签名称' });
    } else if (title.length > VIDEO_TAG_TITLE_MAX_LENGTH) {
      errors.push({
        name: 'title',
        message: `标签名称不能超过 ${VIDEO_TAG_TITLE_MAX_LENGTH} 个字符`,
      });
    }

    if (description.length > VIDEO_TAG_DESCRIPTION_MAX_LENGTH) {
      errors.push({
        name: 'description',
        message: `标签描述不能超过 ${VIDEO_TAG_DESCRIPTION_MAX_LENGTH} 个字符`,
      });
    }

    if (color.length > VIDEO_TAG_COLOR_MAX_LENGTH) {
      errors.push({
        name: 'color',
        message: `标签颜色不能超过 ${VIDEO_TAG_COLOR_MAX_LENGTH} 个字符`,
      });
    }

    if (sortOrder !== null && sortOrder !== undefined) {
      if (!Number.isInteger(sortOrder)) {
        errors.push({ name: 'sortOrder', message: '排序值需为整数' });
      } else if (sortOrder < INT32_MIN || sortOrder > INT32_MAX) {
        errors.push({ name: 'sortOrder', message: '排序值超出范围' });
      }
    }

    return errors;
  }

  watch(
    () => [state.title, state.description, state.color, state.sortOrder],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<VideoTagFormSavedPayload | null> {
    if (submitting.value) return null;

    const title = state.title.trim();
    if (!title) return null;

    const description = state.description.trim();
    const color = state.color.trim();
    const sortOrder = state.sortOrder ?? 0;

    submitting.value = true;
    submitError.value = '';

    try {
      const current = currentTarget.value;

      if (current) {
        const payload: UpdateVideoTagDto = { id: current.id, title, description, color, sortOrder };
        return { item: await updateVideoTag(payload), mode: 'edit' };
      }

      const payload: CreateVideoTagDto = { title, sortOrder };
      if (description) payload.description = description;
      if (color) payload.color = color;

      return { item: await createVideoTag(payload), mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoTagErrorMessage(error, '保存失败，请稍后重试');
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return {
    state,
    submitting,
    submitError,
    isEditing,
    drawerTitle,
    resetForm,
    validate,
    submit,
  };
}
