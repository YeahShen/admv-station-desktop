<script setup lang="ts">
import type { ActressTypeVo } from '~/api/actress-type';
import type { CountryVo } from '~/api/country';
import { ALL_ACTRESS_TYPES_VALUE, ALL_COUNTRIES_VALUE } from '~/utils/actress';

const keyword = defineModel<string>('keyword', { required: true });
const type = defineModel<string>('type', { required: true });
const country = defineModel<string>('country', { required: true });

const {
  typeOptions,
  countries,
  typeOptionsLoading = false,
  typeOptionsError = '',
  countriesLoading = false,
  countriesError = '',
  hasFilter = false,
} = defineProps<{
  typeOptions: ActressTypeVo[];
  countries: CountryVo[];
  typeOptionsLoading?: boolean;
  typeOptionsError?: string;
  countriesLoading?: boolean;
  countriesError?: string;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  search: [];
  reset: [];
  create: [];
  retryTypes: [];
  retryCountries: [];
}>();

const inputUi = { base: 'text-[13px] rounded-lg' };

const typeItems = computed(() => [
  { label: '全部类型', value: ALL_ACTRESS_TYPES_VALUE },
  ...typeOptions.map((option) => ({ label: option.title, value: option.id })),
]);

const countryItems = computed(() => [
  { label: '全部国家/地区', value: ALL_COUNTRIES_VALUE },
  ...countries.map((country) => ({ label: country.name, value: country.id })),
]);

function clearKeyword(): void {
  keyword.value = '';
  emit('search');
}
</script>

<template>
  <div class="actress-toolbar">
    <form
      class="actress-toolbar__filters"
      role="search"
      aria-label="筛选演员"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="keyword"
        class="actress-toolbar__keyword"
        icon="solar:magnifier-outline"
        placeholder="搜索演员姓名"
        aria-label="搜索演员姓名"
        :maxlength="255"
        size="md"
        :ui="inputUi"
      >
        <template v-if="keyword" #trailing>
          <UButton
            icon="solar:close-circle-outline"
            color="neutral"
            variant="ghost"
            size="xs"
            square
            class="actress-toolbar__clear"
            aria-label="清空姓名搜索"
            @click="clearKeyword"
          />
        </template>
      </UInput>

      <USelect
        v-model="type"
        class="actress-toolbar__type"
        :items="typeItems"
        :loading="typeOptionsLoading"
        aria-label="按演员类型筛选"
        size="md"
      />

      <USelect
        v-model="country"
        class="actress-toolbar__country"
        :items="countryItems"
        :loading="countriesLoading"
        aria-label="按国家或地区筛选"
        size="md"
      />

      <UButton type="submit" label="查询" color="neutral" variant="outline" size="md" />
      <UButton
        v-if="hasFilter"
        label="重置"
        color="neutral"
        variant="ghost"
        size="md"
        @click="emit('reset')"
      />
    </form>

    <div class="actress-toolbar__spacer" />

    <div class="actress-toolbar__actions">
      <UButton
        v-if="typeOptionsError"
        icon="solar:danger-circle-outline"
        label="类型加载失败，重试"
        color="error"
        variant="ghost"
        size="sm"
        :title="typeOptionsError"
        @click="emit('retryTypes')"
      />
      <UButton
        v-if="countriesError"
        icon="solar:danger-circle-outline"
        label="国家加载失败，重试"
        color="error"
        variant="ghost"
        size="sm"
        :title="countriesError"
        @click="emit('retryCountries')"
      />
      <UButton
        label="新建演员"
        icon="solar:add-circle-outline"
        size="md"
        class="av-primary-button"
        @click="emit('create')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.actress-toolbar {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;

  &__filters {
    display: flex;
    flex: 1 1 520px;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__keyword {
    width: 232px;
  }

  &__type {
    width: 148px;
  }

  &__country {
    width: 152px;
  }

  &__clear {
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 999px;
  }

  &__spacer {
    flex: 1 1 0;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
  }
}
</style>
