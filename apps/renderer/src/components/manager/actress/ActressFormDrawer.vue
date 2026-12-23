<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import type { ActressTypeVo } from '~/api/actress-type';
import type { CountryVo } from '~/api/country';
import type { ActressFormSavedPayload } from '~/composables/useActressForm';
import { useActressForm } from '~/composables/useActressForm';
import { NO_ACTRESS_TYPE_VALUE, NO_COUNTRY_VALUE } from '~/utils/actress';
import ActressAvatarField from './ActressAvatarField.vue';

const FORM_ID = 'actress-form';

const open = defineModel<boolean>('open', { required: true });
const {
  target,
  typeOptions,
  countries,
  countriesLoading = false,
  countriesError = '',
} = defineProps<{
  target: ActressVo | null;
  typeOptions: ActressTypeVo[];
  countries: CountryVo[];
  countriesLoading?: boolean;
  countriesError?: string;
}>();

const emit = defineEmits<{
  saved: [payload: ActressFormSavedPayload];
  retryCountries: [];
}>();

const nameInput = useTemplateRef('nameInput');
const {
  state,
  submitting,
  submitError,
  avatarError,
  avatarFileName,
  drawerTitle,
  previewUrl,
  hasAvatar,
  resetForm,
  validate,
  acceptAvatarFile,
  clearAvatar,
  clearAvatarError,
  submit,
} = useActressForm(() => target);

const typeItems = computed(() => {
  const items = [
    { label: '未分类', value: NO_ACTRESS_TYPE_VALUE },
    ...typeOptions.map((option) => ({ label: option.title, value: option.id })),
  ];

  // 类型选项尚未加载或已被删除时，至少把当前值显示出来，避免下拉显示成空。
  const hasUnknownType =
    state.type !== NO_ACTRESS_TYPE_VALUE &&
    Boolean(state.type) &&
    !typeOptions.some((option) => option.id === state.type);
  if (hasUnknownType) {
    items.push({ label: '当前类型', value: state.type });
  }

  return items;
});

const countryItems = computed(() => {
  const items = [
    { label: '未选择', value: NO_COUNTRY_VALUE },
    ...countries.map((country) => ({ label: country.name, value: country.id })),
  ];

  // 兼容历史自由文本：当旧值不是国家 ID 时仍然显示出来，可选项里也保留它，避免下拉显示成空。
  const hasUnknownCountry =
    state.country !== NO_COUNTRY_VALUE &&
    Boolean(state.country) &&
    !countries.some((country) => country.id === state.country);
  if (hasUnknownCountry) {
    const legacyCountry = countries.find((country) => country.code === state.country);
    const label = legacyCountry?.name ?? state.country;
    items.push({ label: `当前值（${label}）`, value: state.country });
  }

  return items;
});

const drawerUi = {
  content: 'w-[500px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-7 py-5',
  title: 'text-[16px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-7 py-6',
  footer: 'shrink-0 flex-row items-center justify-end gap-3 border-t border-default px-7 py-4',
};

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  container: 'mt-2',
  // 错误文案绝对定位到字段下方的留白里：出现/消失都不会改变字段高度，后续字段不跳动。
  error: 'absolute start-0 top-full mt-1 text-[12px] leading-[18px] whitespace-nowrap',
};

const inputUi = {
  base: 'text-[13px] rounded-lg',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};

const numberUi = {
  base: 'text-[13px] rounded-lg',
};

function focusNameInput(): void {
  nameInput.value?.inputRef?.focus();
}

watch(
  open,
  (isOpen) => {
    if (!isOpen) return;

    resetForm();
    void nextTick(() => {
      // Reka UI 用焦点陷阱和 aria-hidden 把背景移出无障碍树，但不输出 aria-modal。
      document
        .querySelector<HTMLElement>('[role="dialog"][data-slot="content"]')
        ?.setAttribute('aria-modal', 'true');
      focusNameInput();
    });
  },
  { immediate: true },
);

async function handleSubmit(): Promise<void> {
  const result = await submit();
  if (!result) {
    if (avatarError.value) {
      document.querySelector<HTMLButtonElement>('.actress-avatar-field__choose')?.focus();
    }
    return;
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
    :close="!submitting"
    :dismissible="!submitting"
    :ui="drawerUi"
    @after:enter="focusNameInput"
  >
    <template #body>
      <div v-if="submitError" class="actress-drawer__error" role="alert">
        <UIcon
          name="solar:danger-circle-outline"
          size="18"
          class="actress-drawer__error-icon"
          aria-hidden="true"
        />
        <span>{{ submitError }}</span>
      </div>

      <UForm
        :id="FORM_ID"
        :state="state"
        :validate="validate"
        :disabled="submitting"
        :loading-auto="false"
        class="actress-form"
        @submit="handleSubmit"
      >
        <ActressAvatarField
          :preview-url="previewUrl"
          :name="state.name"
          :has-avatar="hasAvatar"
          :disabled="submitting"
          :error="avatarError"
          :file-name="avatarFileName"
          @pick="clearAvatarError"
          @file="acceptAvatarFile"
          @clear="clearAvatar"
        />

        <UFormField label="姓名" name="name" required :ui="fieldUi">
          <UInput
            ref="nameInput"
            v-model="state.name"
            name="name"
            placeholder="演员姓名"
            autocomplete="off"
            :maxlength="255"
            aria-required="true"
            autofocus
            size="md"
            class="w-full"
            :ui="inputUi"
          />
        </UFormField>

        <UFormField label="演员类型" name="type" :ui="fieldUi">
          <USelect
            v-model="state.type"
            name="type"
            :items="typeItems"
            aria-label="演员类型"
            size="md"
            class="w-full"
            :ui="selectUi"
          />
        </UFormField>

        <div class="actress-form__row">
          <UFormField label="国家/地区" name="country" :ui="fieldUi">
            <template #hint>
              <button
                v-if="countriesError"
                type="button"
                class="actress-form__country-retry"
                :title="countriesError"
                @click="emit('retryCountries')"
              >
                加载失败，重试
              </button>
            </template>
            <USelect
              v-model="state.country"
              name="country"
              :items="countryItems"
              :loading="countriesLoading"
              aria-label="国家/地区"
              size="md"
              class="w-full"
              :ui="selectUi"
            />
          </UFormField>

          <UFormField label="排序" name="sort" :ui="fieldUi">
            <UInputNumber
              v-model="state.sort"
              name="sort"
              :min="-2147483648"
              :max="2147483647"
              :step="1"
              size="md"
              class="w-full"
              :ui="numberUi"
            />
            <p class="actress-form__hint">数值越小越靠前</p>
          </UFormField>
        </div>
      </UForm>
    </template>

    <template #footer>
      <UButton
        label="取消"
        color="neutral"
        variant="outline"
        size="md"
        :disabled="submitting"
        @click="open = false"
      />
      <UButton
        type="submit"
        :form="FORM_ID"
        label="保存"
        color="primary"
        size="md"
        class="av-primary-button"
        :loading="submitting"
        :disabled="submitting"
      />
    </template>
  </UDrawer>
</template>

<style scoped lang="scss">
.actress-drawer__error {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 20px;
  padding: 12px 14px;
  border-radius: 10px;
  background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
  user-select: text;
}

.actress-drawer__error-icon {
  flex: none;
  margin-top: 1px;
}

.actress-form {
  display: flex;
  flex-direction: column;
  gap: 28px;
}

.actress-form__row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 140px;
  gap: 16px;
}

.actress-form__hint {
  margin: 8px 0 0;
  color: var(--ui-text-dimmed);
  font-size: 11px;
  line-height: 1.5;
}

.actress-form__country-retry {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--ui-error);
  font-size: 11px;
  line-height: 1.5;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }

  &:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    outline-offset: 2px;
  }
}
</style>
