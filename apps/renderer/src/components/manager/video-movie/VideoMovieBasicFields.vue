<script setup lang="ts">
import type { MovieSelectItem } from '~/types/movie';
import {
  MOVIE_DESCRIPTION_MAX_LENGTH,
  MOVIE_RATING_MAX,
  MOVIE_TITLE_MAX_LENGTH,
} from '~/composables/useVideoMovieForm';
import VideoMovieCoverField from './VideoMovieCoverField.vue';
import VideoMovieVideoField from './VideoMovieVideoField.vue';

const title = defineModel<string>('title', { required: true });
const description = defineModel<string>('description', { required: true });
const languageId = defineModel<string>('languageId', { required: true });
const countryId = defineModel<string>('countryId', { required: true });
const rating = defineModel<number | null>('rating', { required: true });
const releaseAt = defineModel<string>('releaseAt', { required: true });

const {
  previewUrl,
  hasCover,
  coverRequired = false,
  disabled = false,
  coverError = '',
  coverFileName = '',
  showVideo = false,
  videoError = '',
  videoFileName = '',
  languageItems,
  countryItems,
  optionsLoading = false,
} = defineProps<{
  previewUrl: string;
  hasCover: boolean;
  coverRequired?: boolean;
  disabled?: boolean;
  coverError?: string;
  coverFileName?: string;
  showVideo?: boolean;
  videoError?: string;
  videoFileName?: string;
  languageItems: MovieSelectItem[];
  countryItems: MovieSelectItem[];
  optionsLoading?: boolean;
}>();

const emit = defineEmits<{
  pickCover: [];
  coverFile: [file: File];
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

const numberUi = {
  base: 'text-[13px] rounded-lg',
};

const textareaUi = {
  base: 'text-[13px] rounded-lg',
};
</script>

<template>
  <div class="video-movie-basic-fields">
    <div class="video-movie-basic-fields__media">
      <VideoMovieVideoField
        v-if="showVideo"
        :file-name="videoFileName"
        :error="videoError"
        required
        :disabled="disabled"
        @pick="emit('pickVideo')"
        @file="emit('videoFile', $event)"
      />

      <VideoMovieCoverField
        :preview-url="previewUrl"
        :has-cover="hasCover"
        :required="coverRequired"
        :disabled="disabled"
        :error="coverError"
        :file-name="coverFileName"
        @pick="emit('pickCover')"
        @file="emit('coverFile', $event)"
      />
    </div>

    <UFormField label="电影标题" name="title" required :ui="fieldUi">
      <UInput
        v-model="title"
        class="video-movie-basic-fields__title"
        name="title"
        autocomplete="off"
        :maxlength="MOVIE_TITLE_MAX_LENGTH"
        aria-required="true"
        autofocus
        size="md"
        :ui="inputUi"
      />
    </UFormField>

    <UFormField label="简介" name="description" :ui="fieldUi">
      <UTextarea
        v-model="description"
        name="description"
        autocomplete="off"
        :maxlength="MOVIE_DESCRIPTION_MAX_LENGTH"
        :rows="2"
        size="md"
        class="w-full"
        :ui="textareaUi"
      />
    </UFormField>

    <div class="video-movie-basic-fields__row">
      <UFormField label="语言" name="languageId" required :ui="fieldUi">
        <USelect
          v-model="languageId"
          :items="languageItems"
          :loading="optionsLoading"
          aria-label="选择语言"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>

      <UFormField label="国家/地区" name="countryId" required :ui="fieldUi">
        <USelect
          v-model="countryId"
          :items="countryItems"
          :loading="optionsLoading"
          aria-label="选择国家/地区"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>
    </div>

    <div class="video-movie-basic-fields__row">
      <UFormField label="评分" name="rating" :ui="fieldUi">
        <UInputNumber
          v-model="rating"
          name="rating"
          :min="0"
          :max="MOVIE_RATING_MAX"
          :step="0.01"
          placeholder="0.00 - 9.99"
          size="md"
          class="w-full"
          :ui="numberUi"
        />
      </UFormField>

      <UFormField label="上映时间" name="releaseAt" :ui="fieldUi">
        <UInput
          v-model="releaseAt"
          type="datetime-local"
          name="releaseAt"
          autocomplete="off"
          size="md"
          class="w-full"
          :ui="inputUi"
        />
      </UFormField>
    </div>
  </div>
</template>

<style scoped lang="scss">
.video-movie-basic-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__media {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
    // 给两张媒体卡片下方的错误提示留出位置，避免压到下一项。
    margin-bottom: 8px;
  }

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
}
</style>
