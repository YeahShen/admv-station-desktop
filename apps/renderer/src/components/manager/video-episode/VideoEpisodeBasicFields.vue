<script setup lang="ts">
import type { SeriesSelectItem } from '~/types/series';
import {
  EPISODE_NUMBER_MAX_LENGTH,
  EPISODE_TITLE_MAX_LENGTH,
} from '~/composables/useVideoEpisodeForm';
import VideoMovieVideoField from '~/components/manager/video-movie/VideoMovieVideoField.vue';
import VideoEpisodeStillField from './VideoEpisodeStillField.vue';

const title = defineModel<string>('title', { required: true });
const episodeNumber = defineModel<string>('episodeNumber', { required: true });
const seriesId = defineModel<string>('seriesId', { required: true });

const {
  seriesItems,
  previewUrl,
  hasStill,
  disabled = false,
  stillError = '',
  stillFileName = '',
  seriesLoading = false,
  showVideo = false,
  videoError = '',
  videoFileName = '',
} = defineProps<{
  seriesItems: SeriesSelectItem[];
  previewUrl: string;
  hasStill: boolean;
  disabled?: boolean;
  stillError?: string;
  stillFileName?: string;
  seriesLoading?: boolean;
  showVideo?: boolean;
  videoError?: string;
  videoFileName?: string;
}>();

const emit = defineEmits<{
  pickStill: [];
  stillFile: [file: File];
  pickVideo: [];
  videoFile: [file: File];
}>();

const fieldUi = {
  label: 'text-[13px] font-medium text-muted',
  container: 'mt-1.5',
  // 错误文案对齐到标签行右端：不占用表单高度，也不会压到下一项。
  error: 'absolute end-0 -top-6 mt-0 text-[12px] leading-[18px] whitespace-nowrap',
};

const inputUi = {
  base: 'text-[13px] rounded-lg',
};

const selectUi = {
  base: 'text-[13px] rounded-lg',
};
</script>

<template>
  <div class="video-episode-basic-fields">
    <UFormField label="分集标题" name="title" required :ui="fieldUi">
      <UInput
        v-model="title"
        class="video-episode-basic-fields__title w-full"
        name="title"
        autocomplete="off"
        :maxlength="EPISODE_TITLE_MAX_LENGTH"
        aria-required="true"
        autofocus
        size="md"
        :ui="inputUi"
      />
    </UFormField>

    <div class="video-episode-basic-fields__row">
      <UFormField label="所属剧集" name="seriesId" required :ui="fieldUi">
        <USelect
          v-model="seriesId"
          :items="seriesItems"
          :loading="seriesLoading"
          aria-label="选择所属剧集"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>

      <UFormField label="集号" name="episodeNumber" required :ui="fieldUi">
        <UInput
          v-model="episodeNumber"
          name="episodeNumber"
          placeholder="例如：01"
          autocomplete="off"
          :maxlength="EPISODE_NUMBER_MAX_LENGTH"
          aria-required="true"
          size="md"
          class="w-full"
          :ui="inputUi"
        />
      </UFormField>
    </div>

    <div class="video-episode-basic-fields__media">
      <VideoMovieVideoField
        v-if="showVideo"
        :file-name="videoFileName"
        :error="videoError"
        required
        :disabled="disabled"
        @pick="emit('pickVideo')"
        @file="emit('videoFile', $event)"
      />

      <VideoEpisodeStillField
        :preview-url="previewUrl"
        :has-still="hasStill"
        :disabled="disabled"
        :error="stillError"
        :file-name="stillFileName"
        @pick="emit('pickStill')"
        @file="emit('stillFile', $event)"
      />
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-episode-basic-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 16px;
  }

  &__media {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    // 给媒体卡片下方的错误提示留出位置，避免压到相邻内容。
    margin-bottom: 8px;
  }
}
</style>
