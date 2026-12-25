<script setup lang="ts">
import { SERIES_COVER_ACCEPT, SERIES_COVER_HINT } from '~/api/video-series';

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
  <fieldset class="video-series-cover-field" :aria-describedby="error ? errorId : hintId">
    <legend class="video-series-cover-field__legend">
      封面<template v-if="required"
        ><span aria-hidden="true"> *</span><span class="sr-only">（必填）</span></template
      >
    </legend>
    <div class="video-series-cover-field__panel" :class="{ 'has-error': Boolean(error) }">
      <div class="video-series-cover-field__preview" :class="{ 'is-empty': !hasCover }">
        <img v-if="hasCover" :src="previewUrl" alt="封面预览" draggable="false" />
        <NuxtIcon v-else name="solar:gallery-circle-broken" :size="28" aria-hidden="true" />
      </div>
      <div class="video-series-cover-field__actions">
        <UButton
          :label="hasCover ? '更换封面' : '选择封面'"
          icon="solar:upload-minimalistic-outline"
          color="neutral"
          variant="outline"
          size="sm"
          class="video-series-cover-field__choose"
          :title="SERIES_COVER_HINT"
          :disabled="disabled"
          @click="handlePick"
        />
      </div>
      <p class="video-series-cover-field__file-name" :title="fileName || undefined">
        {{ fileName }}
      </p>
    </div>
    <p :id="hintId" class="sr-only">{{ SERIES_COVER_HINT }}</p>
    <input
      ref="fileInput"
      class="video-series-cover-field__file"
      type="file"
      :accept="SERIES_COVER_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <p v-if="error" :id="errorId" class="video-series-cover-field__error" role="alert">
      {{ error }}
    </p>
  </fieldset>
</template>

<style scoped lang="scss">
.video-series-cover-field {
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
    display: grid;
    // 首行固定为预览高度；文件名行常驻，封面或文件名变化都不改变卡片尺寸。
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

  &__preview {
    display: inline-flex;
    grid-column: 1;
    grid-row: 1;
    align-items: center;
    justify-content: center;
    justify-self: start;
    // 309:174 按原 58px 高度等比缩放。
    width: 103px;
    aspect-ratio: 309 / 174;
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
  .video-series-cover-field__panel {
    transition: none;
  }
}
</style>
