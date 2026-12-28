<script setup lang="ts">
import { MOVIE_COVER_ACCEPT, MOVIE_COVER_HINT } from '~/api/video-movie';
import ImagePreview from '~/components/av/ImagePreview.vue';

const {
  previewUrl,
  hasCover,
  required = false,
  disabled = false,
  error = '',
  fileName = '',
} = defineProps<{
  previewUrl: string;
  hasCover: boolean;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  fileName?: string;
}>();

const emit = defineEmits<{
  pick: [];
  file: [file: File];
}>();

const fileInput = useTemplateRef('fileInput');
const previewOpen = ref(false);
const hintId = useId();
const errorId = useId();

function handlePick(): void {
  emit('pick');
  fileInput.value?.click();
}

function handleFileChange(event: Event): void {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const file = input.files?.[0] ?? null;
  // 清空 input，让用户改选同一个文件时仍然触发 change。
  input.value = '';
  if (file) emit('file', file);
}
</script>

<template>
  <fieldset class="video-movie-cover-field" :aria-describedby="error ? errorId : hintId">
    <legend class="video-movie-cover-field__legend">
      封面<template v-if="required"
        ><span aria-hidden="true"> *</span><span class="sr-only">（必填）</span></template
      >
    </legend>

    <button
      v-if="hasCover"
      type="button"
      class="video-movie-cover-field__preview is-previewable"
      aria-label="预览封面"
      @click="previewOpen = true"
    >
      <img :src="previewUrl" alt="" draggable="false" />
      <span class="video-movie-cover-field__preview-label" aria-hidden="true">
        <UIcon name="solar:magnifier-outline" size="13" />
        预览封面
      </span>
    </button>

    <span v-else class="video-movie-cover-field__preview is-empty">
      <UIcon name="solar:gallery-wide-outline" size="30" aria-hidden="true" />
      <span class="video-movie-cover-field__empty-label">尚无封面</span>
    </span>

    <UButton
      :label="hasCover ? '更换封面' : '选择封面'"
      icon="solar:upload-minimalistic-outline"
      color="neutral"
      variant="outline"
      size="sm"
      class="video-movie-cover-field__choose"
      :disabled="disabled"
      @click="handlePick"
    />

    <p v-if="fileName" class="video-movie-cover-field__file-name" :title="fileName">
      {{ fileName }}
    </p>
    <p :id="hintId" class="video-movie-cover-field__hint">{{ MOVIE_COVER_HINT }}</p>
    <p v-if="error" :id="errorId" class="video-movie-cover-field__error" role="alert">
      {{ error }}
    </p>

    <input
      ref="fileInput"
      class="video-movie-cover-field__file"
      type="file"
      :accept="MOVIE_COVER_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <ImagePreview v-model:open="previewOpen" :src="previewUrl" alt="封面预览" />
  </fieldset>
</template>

<style scoped lang="scss">
.video-movie-cover-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  &__legend {
    margin: 0;
    padding: 0;
    color: var(--ui-text-toned);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
  }

  &__preview {
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 309 / 174;
    margin: 0;
    padding: 0;
    overflow: hidden;
    border: 1px solid color-mix(in srgb, var(--ui-primary) 22%, var(--ui-border));
    border-radius: 12px;
    background-color: var(--ui-bg);
    color: color-mix(in srgb, var(--ui-primary) 52%, var(--ui-text-highlighted));
    font-family: inherit;
    box-shadow:
      0 1px 2px rgba(24, 24, 27, 0.06),
      0 10px 24px -18px rgba(24, 24, 27, 0.35);
    transition:
      border-color 140ms ease,
      box-shadow 140ms ease;

    &.is-empty {
      gap: 5px;
      border-style: dashed;
      background-color: color-mix(in srgb, var(--ui-bg) 66%, transparent);
      color: color-mix(in srgb, var(--ui-primary) 50%, var(--ui-text-highlighted));
    }

    &.is-previewable {
      cursor: zoom-in;

      &:hover {
        border-color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-border));
        box-shadow:
          0 1px 2px rgba(24, 24, 27, 0.06),
          0 0 0 2px color-mix(in srgb, var(--ui-primary) 20%, transparent);
      }

      &:focus-visible {
        outline: 2px solid var(--ui-primary);
        outline-offset: 2px;
      }
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__preview-label {
    position: absolute;
    right: 8px;
    bottom: 8px;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 4px 7px;
    border-radius: 6px;
    /* 图片上的悬浮标签固定用深底白字，不随界面主题变化。 */
    background-color: rgba(15, 18, 24, 0.68);
    color: #ffffff;
    font-size: 11px;
    line-height: 1.4;
    pointer-events: none;
  }

  &__empty-label {
    font-size: 12px;
    line-height: 1.5;
    color: var(--ui-text-toned);
  }

  &__choose {
    width: 100%;
  }

  &__file-name {
    margin: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__hint {
    margin: 0;
    color: var(--ui-text-toned);
    font-size: 11px;
    line-height: 1.5;
  }

  &__file {
    display: none;
  }

  &__error {
    margin: 0;
    color: var(--ui-error);
    font-size: 12px;
    line-height: 1.5;
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-movie-cover-field__preview {
    transition: none;
  }
}
</style>
