<script setup lang="ts">
import { MOVIE_VIDEO_ACCEPT, MOVIE_VIDEO_HINT } from '~/api/video-movie';

const {
  fileName = '',
  error = '',
  required = false,
  disabled = false,
} = defineProps<{
  fileName?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  pick: [];
  file: [file: File];
}>();

const fileInput = useTemplateRef('fileInput');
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
  <fieldset class="video-movie-video-field" :aria-describedby="error ? errorId : hintId">
    <legend class="video-movie-video-field__legend">
      视频文件<template v-if="required"
        ><span aria-hidden="true"> *</span><span class="sr-only">（必填）</span></template
      >
    </legend>

    <div
      class="video-movie-video-field__panel"
      :class="{ 'has-error': Boolean(error), 'has-file': Boolean(fileName) }"
    >
      <span class="video-movie-video-field__icon" aria-hidden="true">
        <NuxtIcon name="solar:video-library-broken" :size="20" />
      </span>
      <span class="video-movie-video-field__text">
        <span class="video-movie-video-field__file-name" :title="fileName || undefined">
          {{ fileName || '尚未选择视频' }}
        </span>
        <span :id="hintId" class="video-movie-video-field__hint">{{ MOVIE_VIDEO_HINT }}</span>
      </span>
    </div>

    <UButton
      :label="fileName ? '更换视频' : '选择视频'"
      icon="solar:upload-minimalistic-outline"
      color="neutral"
      variant="outline"
      size="sm"
      class="video-movie-video-field__choose"
      :disabled="disabled"
      @click="handlePick"
    />

    <p v-if="error" :id="errorId" class="video-movie-video-field__error" role="alert">
      {{ error }}
    </p>

    <input
      ref="fileInput"
      class="video-movie-video-field__file"
      type="file"
      :accept="MOVIE_VIDEO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
  </fieldset>
</template>

<style scoped lang="scss">
.video-movie-video-field {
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

  &__panel {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    padding: 10px;
    border: 1px solid color-mix(in srgb, var(--ui-primary) 20%, var(--ui-border));
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--ui-bg) 62%, transparent);
    transition:
      border-color 140ms ease,
      background-color 140ms ease;

    &.has-file {
      border-color: color-mix(in srgb, var(--ui-primary) 34%, var(--ui-border));
      background-color: color-mix(in srgb, var(--ui-bg) 90%, transparent);
    }

    &.has-error {
      border-color: color-mix(in srgb, var(--ui-error) 55%, var(--ui-border));
    }
  }

  &__icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-primary) 14%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 50%, var(--ui-text-highlighted));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 22%, transparent);
  }

  &__text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  &__file-name {
    overflow: hidden;
    color: var(--ui-text-toned);
    font-size: 12px;
    font-weight: 400;
    line-height: 1.45;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__panel.has-file &__file-name {
    color: var(--ui-text-highlighted);
    font-weight: 500;
  }

  &__hint {
    color: var(--ui-text-toned);
    font-size: 11px;
    line-height: 1.5;
  }

  &__choose {
    width: 100%;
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
  .video-movie-video-field__panel {
    transition: none;
  }
}
</style>
