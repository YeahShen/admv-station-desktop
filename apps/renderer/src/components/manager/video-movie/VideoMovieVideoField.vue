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
    <div class="video-movie-video-field__panel" :class="{ 'has-error': Boolean(error) }">
      <span class="video-movie-video-field__icon" aria-hidden="true">
        <NuxtIcon name="solar:video-library-broken" :size="22" />
      </span>
      <div class="video-movie-video-field__actions">
        <UButton
          :label="fileName ? '更换视频' : '选择视频'"
          icon="solar:upload-minimalistic-outline"
          color="neutral"
          variant="outline"
          size="sm"
          class="video-movie-video-field__choose"
          :title="MOVIE_VIDEO_HINT"
          :disabled="disabled"
          @click="handlePick"
        />
      </div>
      <p class="video-movie-video-field__file-name" :title="fileName || undefined">
        {{ fileName }}
      </p>
    </div>
    <p :id="hintId" class="sr-only">{{ MOVIE_VIDEO_HINT }}</p>
    <input
      ref="fileInput"
      class="video-movie-video-field__file"
      type="file"
      :accept="MOVIE_VIDEO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <p v-if="error" :id="errorId" class="video-movie-video-field__error" role="alert">
      {{ error }}
    </p>
  </fieldset>
</template>

<style scoped lang="scss">
.video-movie-video-field {
  position: relative;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  &__legend {
    margin-bottom: 6px;
    color: var(--ui-text-muted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
  }

  &__panel {
    display: grid;
    // 首行与封面预览同高，让两张卡片内的按钮和文件名横向对齐；
    // 文件名行常驻，文件选择前后卡片尺寸不变。
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-rows: 58px 18px;
    align-items: center;
    gap: 4px 14px;
    padding: 12px 14px;
    border: 1px solid var(--ui-border);
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--ui-text) 2.5%, transparent);
    transition:
      border-color 140ms ease,
      background-color 140ms ease;

    &:focus-within {
      border-color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-border));
    }

    &.has-error {
      border-color: color-mix(in srgb, var(--ui-error) 55%, var(--ui-border));
    }
  }

  &__icon {
    display: inline-flex;
    grid-column: 1;
    grid-row: 1;
    align-items: center;
    justify-content: center;
    justify-self: start;
    width: 44px;
    height: 44px;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 34%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-text-highlighted));
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    grid-column: 2;
    grid-row: 1;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__file-name {
    grid-column: 1 / -1;
    grid-row: 2;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__file {
    display: none;
  }

  &__error {
    position: absolute;
    inset-inline-start: 2px;
    top: 100%;
    margin-top: 4px;
    color: var(--ui-error);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-movie-video-field__panel {
    transition: none;
  }
}
</style>
