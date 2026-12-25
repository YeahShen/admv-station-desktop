<script setup lang="ts">
import type { CountryVo } from '~/api/country';
import type { LanguageVo } from '~/api/language';
import type { VideoMosaicTypeVo } from '~/api/video-mosaic-type';
import type { VideoPublisherVo } from '~/api/video-publisher';
import {
  ALL_SERIES_COUNTRIES_VALUE,
  ALL_SERIES_LANGUAGES_VALUE,
  ALL_SERIES_MOSAIC_TYPES_VALUE,
  ALL_SERIES_PUBLISHERS_VALUE,
} from '~/utils/series';

const keyword = defineModel<string>('keyword', { required: true });
const languageId = defineModel<string>('languageId', { required: true });
const countryId = defineModel<string>('countryId', { required: true });
const mosaicTypeId = defineModel<string>('mosaicTypeId', { required: true });
const publisherId = defineModel<string>('publisherId', { required: true });

const {
  languages,
  countries,
  mosaicTypes,
  publishers,
  optionsLoading = false,
  optionsError = '',
  hasFilter = false,
} = defineProps<{
  languages: LanguageVo[];
  countries: CountryVo[];
  mosaicTypes: VideoMosaicTypeVo[];
  publishers: VideoPublisherVo[];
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

const languageItems = computed(() => [
  { label: '全部语言', value: ALL_SERIES_LANGUAGES_VALUE },
  ...languages.map((language) => ({ label: language.name, value: language.id })),
]);

const countryItems = computed(() => [
  { label: '全部地区', value: ALL_SERIES_COUNTRIES_VALUE },
  ...countries.map((country) => ({ label: country.name, value: country.id })),
]);

const mosaicTypeItems = computed(() => [
  { label: '全部马赛克', value: ALL_SERIES_MOSAIC_TYPES_VALUE },
  ...mosaicTypes.map((mosaicType) => ({ label: mosaicType.title, value: mosaicType.id })),
]);

const publisherItems = computed(() => [
  { label: '全部发行商', value: ALL_SERIES_PUBLISHERS_VALUE },
  ...publishers.map((publisher) => ({ label: publisher.name, value: publisher.id })),
]);

function clearKeyword(): void {
  keyword.value = '';
  emit('search');
}
</script>

<template>
  <div class="video-series-toolbar">
    <form
      class="video-series-toolbar__filters"
      role="search"
      aria-label="筛选剧集"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="keyword"
        class="video-series-toolbar__keyword"
        icon="solar:magnifier-outline"
        placeholder="搜索剧集标题"
        aria-label="搜索剧集标题"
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
            class="video-series-toolbar__clear"
            aria-label="清空标题搜索"
            @click="clearKeyword"
          />
        </template>
      </UInput>

      <USelect
        v-model="languageId"
        class="video-series-toolbar__language"
        :items="languageItems"
        :loading="optionsLoading"
        aria-label="按语言筛选"
        size="md"
      />

      <USelect
        v-model="countryId"
        class="video-series-toolbar__country"
        :items="countryItems"
        :loading="optionsLoading"
        aria-label="按国家或地区筛选"
        size="md"
      />

      <USelect
        v-model="mosaicTypeId"
        class="video-series-toolbar__mosaic"
        :items="mosaicTypeItems"
        :loading="optionsLoading"
        aria-label="按马赛克类型筛选"
        size="md"
      />

      <USelect
        v-model="publisherId"
        class="video-series-toolbar__publisher"
        :items="publisherItems"
        :loading="optionsLoading"
        aria-label="按发行商筛选"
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

    <div class="video-series-toolbar__actions">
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
        label="新建剧集"
        icon="solar:add-circle-outline"
        size="md"
        class="av-primary-button"
        @click="emit('create')"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-series-toolbar {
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

  &__language {
    width: 104px;
    min-width: 0;
  }

  &__country {
    width: 120px;
    min-width: 0;
  }

  &__mosaic {
    width: 120px;
    min-width: 0;
  }

  &__publisher {
    width: 122px;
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
