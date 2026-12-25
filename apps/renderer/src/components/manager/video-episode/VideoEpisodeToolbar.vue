<script setup lang="ts">
import type { VideoSeriesVo } from '~/types/series';
import { ALL_EPISODES_SERIES_VALUE } from '~/utils/episode';

const keyword = defineModel<string>('keyword', { required: true });
const seriesId = defineModel<string>('seriesId', { required: true });

const {
  series,
  seriesLoading = false,
  seriesError = '',
  hasFilter = false,
} = defineProps<{
  series: VideoSeriesVo[];
  seriesLoading?: boolean;
  seriesError?: string;
  hasFilter?: boolean;
}>();

const emit = defineEmits<{
  search: [];
  reset: [];
  createEpisode: [];
  createSeries: [];
  retrySeries: [];
}>();

const inputUi = { base: 'text-[13px] rounded-lg' };

const seriesItems = computed(() => [
  { label: '全部剧集', value: ALL_EPISODES_SERIES_VALUE },
  ...series.map((item) => ({
    label: item.title || `剧集 #${item.id}`,
    value: item.id,
  })),
]);

function clearKeyword(): void {
  keyword.value = '';
  emit('search');
}
</script>

<template>
  <div class="video-episode-toolbar">
    <form
      class="video-episode-toolbar__filters"
      role="search"
      aria-label="筛选分集"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="keyword"
        class="video-episode-toolbar__keyword"
        icon="solar:magnifier-outline"
        placeholder="搜索分集标题"
        aria-label="搜索分集标题"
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
            class="video-episode-toolbar__clear"
            aria-label="清空标题搜索"
            @click="clearKeyword"
          />
        </template>
      </UInput>

      <USelect
        v-model="seriesId"
        class="video-episode-toolbar__series"
        :items="seriesItems"
        :loading="seriesLoading"
        aria-label="按所属剧集筛选"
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

    <div class="video-episode-toolbar__actions">
      <UButton
        v-if="seriesError"
        icon="solar:danger-circle-outline"
        color="error"
        variant="ghost"
        size="md"
        square
        aria-label="剧集选项加载失败，点击重试"
        :title="`${seriesError}，点击重试`"
        @click="emit('retrySeries')"
      />
      <UButton
        label="新建剧集"
        icon="solar:playlist-minimalistic-broken"
        color="neutral"
        variant="outline"
        size="md"
        @click="emit('createSeries')"
      />
      <UButton
        label="新建分集"
        icon="solar:add-circle-outline"
        size="md"
        class="av-primary-button"
        @click="emit('createEpisode')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-episode-toolbar {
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

  &__series {
    width: 180px;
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
