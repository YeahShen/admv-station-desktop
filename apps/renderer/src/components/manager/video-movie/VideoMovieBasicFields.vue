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

const textareaUi = {
  base: 'text-[13px] rounded-lg',
};
</script>

<template>
  <div class="video-movie-basic-fields">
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

    <UFormField label="电影标题" name="title" required :ui="fieldUi">
      <UInput
        v-model="title"
        class="video-movie-basic-fields__title"
        name="title"
        placeholder="请输入电影标题"
        autocomplete="off"
        :maxlength="MOVIE_TITLE_MAX_LENGTH"
        aria-required="true"
        autofocus
        size="md"
        :ui="inputUi"
      />
    </UFormField>

    <UFormField label="描述" name="description" :ui="fieldUi">
      <UTextarea
        v-model="description"
        name="description"
        placeholder="电影简介或备注"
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
  gap: 18px;

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
}
</style>
