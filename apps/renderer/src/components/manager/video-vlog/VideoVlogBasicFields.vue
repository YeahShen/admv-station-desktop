<script setup lang="ts">
import type { VlogSelectItem } from '~/types/vlog';
import {
  VLOG_DESCRIPTION_MAX_LENGTH,
  VLOG_RATING_MAX,
  VLOG_TITLE_MAX_LENGTH,
} from '~/composables/useVideoVlogForm';
import VideoMovieVideoField from '~/components/manager/video-movie/VideoMovieVideoField.vue';
import VideoSeriesCoverField from '~/components/manager/video-series/VideoSeriesCoverField.vue';

const title = defineModel<string>('title', { required: true });
const description = defineModel<string>('description', { required: true });
const actressId = defineModel<string>('actressId', { required: true });
const rating = defineModel<number | null>('rating', { required: true });
const durationSeconds = defineModel<number | null>('durationSeconds', { required: true });
const publishedAt = defineModel<string>('publishedAt', { required: true });

const {
  actressItems,
  previewUrl,
  hasCover,
  coverRequired = false,
  showVideo = false,
  disabled = false,
  coverError = '',
  coverFileName = '',
  videoError = '',
  videoFileName = '',
  optionsLoading = false,
} = defineProps<{
  actressItems: VlogSelectItem[];
  previewUrl: string;
  hasCover: boolean;
  coverRequired?: boolean;
  showVideo?: boolean;
  disabled?: boolean;
  coverError?: string;
  coverFileName?: string;
  videoError?: string;
  videoFileName?: string;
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
  <div class="video-vlog-basic-fields">
    <div class="video-vlog-basic-fields__media">
      <VideoMovieVideoField
        v-if="showVideo"
        :file-name="videoFileName"
        :error="videoError"
        required
        :disabled="disabled"
        @pick="emit('pickVideo')"
        @file="emit('videoFile', $event)"
      />

      <VideoSeriesCoverField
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

    <UFormField label="Vlog 标题" name="title" required :ui="fieldUi">
      <UInput
        v-model="title"
        class="video-vlog-basic-fields__title w-full"
        name="title"
        autocomplete="off"
        :maxlength="VLOG_TITLE_MAX_LENGTH"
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
        autocomplete="off"
        :maxlength="VLOG_DESCRIPTION_MAX_LENGTH"
        :rows="2"
        size="md"
        class="w-full"
        :ui="textareaUi"
      />
    </UFormField>

    <div class="video-vlog-basic-fields__row">
      <UFormField label="演员" name="actressId" required :ui="fieldUi">
        <USelect
          v-model="actressId"
          :items="actressItems"
          :loading="optionsLoading"
          aria-label="选择演员"
          size="md"
          class="w-full"
          :ui="selectUi"
        />
      </UFormField>

      <UFormField label="评分" name="rating" :ui="fieldUi">
        <UInputNumber
          v-model="rating"
          name="rating"
          :min="0"
          :max="VLOG_RATING_MAX"
          :step="0.01"
          placeholder="0.00 - 0.99"
          size="md"
          class="w-full"
          :ui="numberUi"
        />
      </UFormField>
    </div>

    <div class="video-vlog-basic-fields__row">
      <UFormField label="时长（秒）" name="durationSeconds" :ui="fieldUi">
        <UInputNumber
          v-model="durationSeconds"
          name="durationSeconds"
          :min="0"
          :max="2147483647"
          :step="1"
          placeholder="例如：120"
          size="md"
          class="w-full"
          :ui="numberUi"
        />
      </UFormField>

      <UFormField label="发布时间" name="publishedAt" :ui="fieldUi">
        <UInput
          v-model="publishedAt"
          type="datetime-local"
          name="publishedAt"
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
.video-vlog-basic-fields {
  display: flex;
  flex-direction: column;
  gap: 16px;

  &__media {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
    gap: 16px;
    // 给媒体卡片下方的错误提示留出位置，避免压到下一项。
    margin-bottom: 8px;
  }

  &__row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
}
</style>
