import type { FormError } from '@nuxt/ui';
import type { MaybeRefOrGetter } from 'vue';
import { toValue } from 'vue';
import type { ActressVo, CreateActressDto, UpdateActressDto } from '~/api/actress';
import {
  createActress,
  getActressErrorMessage,
  updateActress,
  uploadActressAvatar,
  validateActressAvatar,
} from '~/api/actress';
import { NO_ACTRESS_TYPE_VALUE, NO_COUNTRY_VALUE } from '~/utils/actress';

export interface ActressFormState {
  name: string;
  type: string;
  country: string;
  sort: number | null;
}

export interface ActressFormSavedPayload {
  item: ActressVo;
  mode: 'create' | 'edit';
}

const NAME_MAX_LENGTH = 255;
const COUNTRY_MAX_LENGTH = 36;
const INT32_MIN = -2147483648;
const INT32_MAX = 2147483647;

/**
 * 演员抽屉表单的状态与提交逻辑：姓名/类型/国家/排序、头像草稿、预览 URL 的创建与释放。
 * 创建走 multipart 一次提交；编辑先 update 字段，再按需调用 uploadAvatar 或传空串清空头像。
 */
export function useActressForm(target: MaybeRefOrGetter<ActressVo | null>) {
  const state = reactive<ActressFormState>({
    name: '',
    type: NO_ACTRESS_TYPE_VALUE,
    country: NO_COUNTRY_VALUE,
    sort: 0,
  });
  const submitting = ref(false);
  const submitError = ref('');
  const avatarError = ref('');
  const avatarFile = shallowRef<File | null>(null);
  const removeAvatar = ref(false);
  const localPreviewUrl = ref('');

  let ownedObjectUrl: string | null = null;

  const currentTarget = computed(() => toValue(target));
  const isEditing = computed(() => currentTarget.value !== null);
  const drawerTitle = computed(() => (isEditing.value ? '编辑演员' : '新建演员'));

  const previewUrl = computed(() => {
    if (localPreviewUrl.value) return localPreviewUrl.value;
    if (removeAvatar.value) return '';
    return currentTarget.value?.avatarUrl ?? '';
  });

  const hasAvatar = computed(() => Boolean(previewUrl.value));
  const avatarFileName = computed(() => avatarFile.value?.name ?? '');

  function releaseOwnedPreviewUrl(): void {
    if (!ownedObjectUrl) return;
    URL.revokeObjectURL(ownedObjectUrl);
    ownedObjectUrl = null;
  }

  function resetForm(): void {
    const current = currentTarget.value;
    state.name = current?.name ?? '';
    state.type = current?.type || NO_ACTRESS_TYPE_VALUE;
    state.country = current?.country || NO_COUNTRY_VALUE;
    state.sort = current?.sort ?? 0;
    submitError.value = '';
    avatarError.value = '';
    removeAvatar.value = false;
    avatarFile.value = null;
    releaseOwnedPreviewUrl();
    localPreviewUrl.value = '';
  }

  function validate(nextState: Partial<ActressFormState>): FormError[] {
    const errors: FormError[] = [];
    const name = (nextState.name ?? '').trim();
    const rawCountry = nextState.country ?? '';
    const country = rawCountry === NO_COUNTRY_VALUE ? '' : rawCountry.trim();
    const sort = nextState.sort;

    if (!name) {
      errors.push({ name: 'name', message: '请输入演员姓名' });
    } else if (name.length > NAME_MAX_LENGTH) {
      errors.push({ name: 'name', message: `姓名不能超过 ${NAME_MAX_LENGTH} 个字符` });
    }

    if (country.length > COUNTRY_MAX_LENGTH) {
      errors.push({ name: 'country', message: `国家/地区不能超过 ${COUNTRY_MAX_LENGTH} 个字符` });
    }

    if (sort !== null && sort !== undefined) {
      if (!Number.isInteger(sort)) {
        errors.push({ name: 'sort', message: '排序值需为整数' });
      } else if (sort < INT32_MIN || sort > INT32_MAX) {
        errors.push({ name: 'sort', message: '排序值超出范围' });
      }
    }

    return errors;
  }

  function clearAvatarError(): void {
    avatarError.value = '';
  }

  function acceptAvatarFile(file: File): void {
    const validation = validateActressAvatar(file);
    if (validation) {
      avatarError.value = validation;
      return;
    }

    releaseOwnedPreviewUrl();
    ownedObjectUrl = URL.createObjectURL(file);
    localPreviewUrl.value = ownedObjectUrl;
    avatarFile.value = file;
    removeAvatar.value = false;
    avatarError.value = '';
  }

  function clearAvatar(): void {
    releaseOwnedPreviewUrl();
    localPreviewUrl.value = '';
    avatarFile.value = null;
    removeAvatar.value = true;
    avatarError.value = '';
  }

  watch(
    () => [state.name, state.type, state.country, state.sort],
    () => {
      if (submitError.value) submitError.value = '';
    },
  );

  onScopeDispose(releaseOwnedPreviewUrl);

  async function submit(): Promise<ActressFormSavedPayload | null> {
    if (submitting.value) return null;
    if (avatarError.value) return null;

    const file = avatarFile.value;
    if (file) {
      const validation = validateActressAvatar(file);
      if (validation) {
        avatarError.value = validation;
        return null;
      }
    }

    const name = state.name.trim();
    if (!name) return null;

    const type = state.type === NO_ACTRESS_TYPE_VALUE ? '' : state.type.trim();
    const country = state.country === NO_COUNTRY_VALUE ? '' : state.country.trim();
    const sort = typeof state.sort === 'number' ? state.sort : 0;

    submitting.value = true;
    submitError.value = '';

    try {
      const current = currentTarget.value;

      if (current) {
        const payload: UpdateActressDto = { id: current.id, name, type, country, sort };
        if (removeAvatar.value && !file) payload.avatarUrl = '';

        let item = await updateActress(payload);
        if (file) item = await uploadActressAvatar({ id: current.id, file });

        return { item, mode: 'edit' };
      }

      const payload: CreateActressDto = { name, sort };
      if (type) payload.type = type;
      if (country) payload.country = country;
      if (file) payload.avatar = file;

      const item = await createActress(payload);
      return { item, mode: 'create' };
    } catch (error: unknown) {
      submitError.value = getActressErrorMessage(error, '保存失败，请稍后重试');
      return null;
    } finally {
      submitting.value = false;
    }
  }

  return {
    state,
    submitting,
    submitError,
    avatarError,
    avatarFileName,
    isEditing,
    drawerTitle,
    previewUrl,
    hasAvatar,
    resetForm,
    validate,
    acceptAvatarFile,
    clearAvatar,
    clearAvatarError,
    submit,
  };
}
