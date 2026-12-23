<script setup lang="ts">
import { MOVIE_COVER_ACCEPT, MOVIE_COVER_HINT } from '~/api/video-movie';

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
    <div class="video-movie-cover-field__panel" :class="{ 'has-error': Boolean(error) }">
      <div class="video-movie-cover-field__preview" :class="{ 'is-empty': !hasCover }">
        <img v-if="hasCover" :src="previewUrl" alt="封面预览" draggable="false" />
        <NuxtIcon v-else name="solar:gallery-circle-broken" :size="28" aria-hidden="true" />
      </div>
      <div class="video-movie-cover-field__main">
        <div class="video-movie-cover-field__actions">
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
        </div>
        <p :id="hintId" class="video-movie-cover-field__hint">{{ MOVIE_COVER_HINT }}</p>
        <p v-if="fileName" class="video-movie-cover-field__file-name" :title="fileName">
          {{ fileName }}
        </p>
      </div>
    </div>
    <input
      ref="fileInput"
      class="video-movie-cover-field__file"
      type="file"
      :accept="MOVIE_COVER_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <p v-if="error" :id="errorId" class="video-movie-cover-field__error" role="alert">
      {{ error }}
    </p>
  </fieldset>
</template>

<style scoped lang="scss">
.video-movie-cover-field {
  position: relative;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;

  &__legend {
    margin-bottom: 6px;
    padding: 0;
    color: var(--ui-text-muted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.4;
  }

  &__panel {
    display: flex;
    align-items: center;
    gap: 14px;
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

  &__preview {
    display: inline-flex;
    flex: 0 0 58px;
    align-items: center;
    justify-content: center;
    width: 58px;
    height: 76px;
    overflow: hidden;
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--ui-primary) 10%, transparent);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 34%, transparent);
    color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-text-highlighted));

    &.is-empty {
      background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
      box-shadow: inset 0 0 0 1px var(--ui-border);
      color: var(--ui-text-dimmed);
    }

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__hint {
    margin: 6px 0 0;
    color: var(--ui-text-dimmed);
    font-size: 11px;
    line-height: 1.5;
  }

  &__file-name {
    margin: 4px 0 0;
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
  .video-movie-cover-field__panel {
    transition: none;
  }
}
</style>
