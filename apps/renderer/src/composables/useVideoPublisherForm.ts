import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type {
  CreateVideoPublisherDto,
  UpdateVideoPublisherDto,
  VideoPublisherVo,
} from '~/api/video-publisher';
import {
  createVideoPublisher,
  getVideoPublisherErrorMessage,
  updateVideoPublisher,
} from '~/api/video-publisher';

export interface VideoPublisherFormState {
  name: string;
  description: string;
}

export interface VideoPublisherFormSavedPayload {
  item: VideoPublisherVo;
  mode: 'create' | 'edit';
}

export const VIDEO_PUBLISHER_NAME_MAX_LENGTH = 255;
export const VIDEO_PUBLISHER_DESCRIPTION_MAX_LENGTH = 500;

export function useVideoPublisherForm(target: MaybeRefOrGetter<VideoPublisherVo | null>) {
  const state = reactive<VideoPublisherFormState>({
    name: '',
    description: '',
  });
  const submitting = ref(false);
  const submitError = ref('');

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑发行商' : '新建发行商'));

  function resetForm(): void {
    const current = currentTarget.value;
    state.name = current?.name ?? '';
    state.description = current?.description ?? '';
    submitError.value = '';
  }

  function validate(nextState: Partial<VideoPublisherFormState>): FormError[] {
    const errors: FormError[] = [];
    const name = (nextState.name ?? '').trim();
    const description = (nextState.description ?? '').trim();

    if (!name) {
      errors.push({ name: 'name', message: '请输入发行商名称' });
    } else if (name.length > VIDEO_PUBLISHER_NAME_MAX_LENGTH) {
      errors.push({
        name: 'name',
        message: `发行商名称不能超过 ${VIDEO_PUBLISHER_NAME_MAX_LENGTH} 个字符`,
      });
    }

    if (description.length > VIDEO_PUBLISHER_DESCRIPTION_MAX_LENGTH) {
      errors.push({
        name: 'description',
        message: `发行商描述不能超过 ${VIDEO_PUBLISHER_DESCRIPTION_MAX_LENGTH} 个字符`,
      });
    }

    return errors;
  }

  watch(
    () => [state.name, state.description],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  async function submit(): Promise<VideoPublisherFormSavedPayload | null> {
    if (submitting.value) return null;

    const name = state.name.trim();
    if (!name) return null;

    const description = state.description.trim();
    submitting.value = true;
    submitError.value = '';

    try {
      const current = currentTarget.value;

      if (current) {
        const payload: UpdateVideoPublisherDto = { id: current.id, name, description };
        return { item: await updateVideoPublisher(payload), mode: 'edit' };
      }

      const payload: CreateVideoPublisherDto = { name };
      if (description) payload.description = description;
      return { item: await createVideoPublisher(payload), mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getVideoPublisherErrorMessage(error, '保存失败，请稍后重试');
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
