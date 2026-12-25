<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import { ALL_VLOG_ACTRESSES_VALUE } from '~/utils/vlog';

const keyword = defineModel<string>('keyword', { required: true });
const actressId = defineModel<string>('actressId', { required: true });
const status = defineModel<string>('status', { required: true });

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
  { label: '全部演员', value: ALL_VLOG_ACTRESSES_VALUE },
  ...actresses.map((actress) => ({ label: actress.name, value: actress.id })),
]);

function clearKeyword(): void {
  keyword.value = '';
  emit('search');
}
</script>

<template>
  <div class="video-vlog-toolbar">
    <form
      class="video-vlog-toolbar__filters"
      role="search"
      aria-label="筛选 Vlog"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="keyword"
        class="video-vlog-toolbar__keyword"
        icon="solar:magnifier-outline"
        placeholder="搜索 Vlog 标题"
        aria-label="搜索 Vlog 标题"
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
            class="video-vlog-toolbar__clear"
            aria-label="清空标题搜索"
            @click="clearKeyword"
          />
        </template>
      </UInput>

      <USelect
        v-model="actressId"
        class="video-vlog-toolbar__actress"
        :items="actressItems"
        :loading="optionsLoading"
        aria-label="按演员筛选"
        size="md"
      />

      <UInput
        v-model="status"
        class="video-vlog-toolbar__status"
        placeholder="状态码"
        aria-label="按状态筛选"
        :maxlength="3"
        size="md"
        :ui="inputUi"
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

    <div class="video-vlog-toolbar__actions">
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
        label="新建 Vlog"
        icon="solar:add-circle-outline"
        size="md"
        class="av-primary-button"
        @click="emit('create')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-vlog-toolbar {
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
    width: 196px;
    min-width: 0;
  }

  &__actress {
    width: 128px;
    min-width: 0;
  }

  &__status {
    width: 88px;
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
