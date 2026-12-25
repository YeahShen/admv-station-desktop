<script setup lang="ts">
import type { SeriesSelectItem } from '~/types/series';

const mosaicTypeId = defineModel<string>('mosaicTypeId', { required: true });
const publisherId = defineModel<string>('publisherId', { required: true });
const tagIds = defineModel<string[]>('tagIds', { required: true });
const actressIds = defineModel<string[]>('actressIds', { required: true });

const {
  mosaicItems,
  publisherItems,
  tagItems,
  actressItems,
  optionsLoading = false,
} = defineProps<{
  mosaicItems: SeriesSelectItem[];
  publisherItems: SeriesSelectItem[];
  tagItems: SeriesSelectItem[];
  actressItems: SeriesSelectItem[];
  optionsLoading?: boolean;
}>();

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  container: 'mt-1.5',
  error: 'absolute end-0 -top-6 mt-0 text-[12px] leading-[18px] whitespace-nowrap',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};
</script>

<template>
  <div class="video-series-taxonomy">
    <div class="video-series-taxonomy__row">
      <UFormField label="马赛克类型" name="mosaicTypeId" :ui="fieldUi">
        <USelect
          v-model="mosaicTypeId"
          :items="mosaicItems"
          :loading="optionsLoading"
          aria-label="选择马赛克类型"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>

      <UFormField label="发行商" name="publisherId" :ui="fieldUi">
        <USelect
          v-model="publisherId"
          :items="publisherItems"
          :loading="optionsLoading"
          aria-label="选择发行商"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>
    </div>

    <UFormField label="标签" name="tagIds" :ui="fieldUi">
      <USelectMenu
        v-model="tagIds"
        :items="tagItems"
        value-key="value"
        :loading="optionsLoading"
        :search-input="{ placeholder: '搜索标签' }"
        multiple
        placeholder="选择标签"
        aria-label="选择标签"
        size="md"
        class="w-full"
        :ui="selectUi"
      />
    </UFormField>

    <UFormField label="演员" name="actressIds" :ui="fieldUi">
      <USelectMenu
        v-model="actressIds"
        :items="actressItems"
        value-key="value"
        :loading="optionsLoading"
        :search-input="{ placeholder: '搜索演员' }"
        multiple
        placeholder="选择演员"
        aria-label="选择演员"
        size="md"
        class="w-full"
        :ui="selectUi"
      />
    </UFormField>
  </div>
</template>

<style scoped lang="scss">
.video-series-taxonomy {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
}
</style>
