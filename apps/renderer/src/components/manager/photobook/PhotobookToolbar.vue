<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import {
  ALL_PHOTOBOOK_ACTRESSES_VALUE,
  ALL_PHOTOBOOK_FEATURED_VALUE,
  PHOTOBOOK_FEATURED_FILTER_OPTIONS,
} from '~/utils/photobook';

const keyword = defineModel<string>('keyword', { required: true });
const actressId = defineModel<string>('actressId', { required: true });
const isFeatured = defineModel<string>('isFeatured', { required: true });

const {
  actresses,
  optionsLoading = false,
  optionsError = '',
  hasFilter = false,
} = defineProps<{
  actresses: ActressVo[];
  optionsLoading?: boolean;
  optionsError?: string;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  search: [];
  reset: [];
  create: [];
  retryOptions: [];
}>();

const inputUi = { base: 'text-[13px] rounded-lg' };

const actressItems = computed(() => [
  { label: '全部演员', value: ALL_PHOTOBOOK_ACTRESSES_VALUE },
  ...actresses.map((actress) => ({ label: actress.name, value: actress.id })),
]);

const featuredItems = [
  { label: '全部', value: ALL_PHOTOBOOK_FEATURED_VALUE },
  ...PHOTOBOOK_FEATURED_FILTER_OPTIONS,
];

function clearKeyword(): void {
  keyword.value = '';
  emit('search');
}
</script>

<template>
  <div class="photobook-toolbar">
    <form
      class="photobook-toolbar__filters"
      role="search"
      aria-label="筛选写真集"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="keyword"
        class="photobook-toolbar__keyword"
        icon="solar:magnifier-outline"
        placeholder="搜索写真集标题"
        aria-label="搜索写真集标题"
        :maxlength="200"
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
            class="photobook-toolbar__clear"
            aria-label="清空标题搜索"
            @click="clearKeyword"
          />
        </template>
      </UInput>

      <USelect
        v-model="actressId"
        class="photobook-toolbar__actress"
        :items="actressItems"
        :loading="optionsLoading"
        aria-label="按演员筛选"
        size="md"
      />

      <USelect
        v-model="isFeatured"
        class="photobook-toolbar__featured"
        :items="featuredItems"
        aria-label="按精选状态筛选"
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

    <div class="photobook-toolbar__actions">
      <UButton
        v-if="optionsError"
        icon="solar:danger-circle-outline"
        color="error"
        variant="ghost"
        size="md"
        square
        aria-label="选项加载失败，点击重试"
        :title="`${optionsError}，点击重试`"
        @click="emit('retryOptions')"
      />
      <UButton
        label="新建写真集"
        icon="solar:add-circle-outline"
        size="md"
        class="av-primary-button"
        @click="emit('create')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.photobook-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 12px;

  &__filters {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__keyword {
    width: 200px;
    min-width: 0;
  }

  &__actress {
    width: 136px;
    min-width: 0;
  }

  &__featured {
    width: 108px;
    min-width: 0;
  }

  &__clear {
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 999px;
  }

  &__actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
  }
}
</style>
