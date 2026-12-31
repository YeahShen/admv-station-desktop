<script setup lang="ts">
import { useObjectUrl } from '@vueuse/core';
import ImagePreview from '~/components/av/ImagePreview.vue';
import { COVER_ACCEPT, COVER_HINT, validateCoverFile, type CoverValue } from '~/utils/cover';

const props = defineProps<{
  /** 字段标题；不传则不渲染。放进自带 label 的 UFormField 时不要重复传。 */
  label?: string;
  /** 放进 UFormField 时可省略；单独使用时用来关联外部 label。 */
  id?: string;
  name?: string;
  disabled?: boolean;
  /** 封面预览的宽高比，对应 CSS aspect-ratio；如 16 / 9、'4 / 3'、1，默认 16 / 9。 */
  aspectRatio?: number | string;
  /** 卡片背景色，支持任意 CSS 颜色值。 */
  backgroundColor?: string;
  /** 媒体名称，用于按钮、空态与无障碍文案，默认“封面”。 */
  mediaName?: string;
  /** 紧凑横向布局：左侧缩略预览，右侧操作与提示；放进 UFormField 时使用。 */
  compact?: boolean;
}>();

/** 已保存的封面传 URL，新选的本地图片传 File，清空后为 null。 */
const cover = defineModel<CoverValue>({ default: null });

const mediaName = computed(() => props.mediaName?.trim() || '封面');

const {
  id: fieldId,
  disabled: fieldDisabled,
  ariaAttrs,
  emitFormChange,
  emitFormInput,
} = useFormField(props);

const isDisabled = computed(() => fieldDisabled.value === true);

const fallbackId = useId();
/** 独立使用（没有 UFormField）时也要让标题 label 能关联到主按钮。 */
const controlId = computed(() => fieldId.value ?? fallbackId);
const hintId = useId();
const errorId = useId();
const errorMessage = ref('');
const previewOpen = ref(false);
const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const previewImage = useTemplateRef<HTMLImageElement>('previewImage');

const DEFAULT_ASPECT_RATIO = '16 / 9';
const previewStyle = computed(() => ({
  aspectRatio: props.aspectRatio ?? DEFAULT_ASPECT_RATIO,
}));

const objectUrl = useObjectUrl(() => (cover.value instanceof File ? cover.value : null));

const previewSrc = computed(() => {
  const value = cover.value;
  if (value instanceof File) return objectUrl.value ?? '';
  return typeof value === 'string' ? value : '';
});

type ImageStatus = 'loading' | 'ready' | 'error';
const imageStatus = ref<ImageStatus>('loading');

/**
 * 已有的封面地址会参与 SSR，图片可能在客户端挂载前就加载完，
 * 此时 load 事件早已错过，只能按 complete/naturalWidth 补一次判断。
 */
function syncImageStatus(): void {
  const image = previewImage.value;
  if (!image || imageStatus.value !== 'loading' || !image.complete) return;
  imageStatus.value = image.naturalWidth > 0 ? 'ready' : 'error';
}

onMounted(syncImageStatus);

watch(
  previewSrc,
  () => {
    imageStatus.value = 'loading';
    errorMessage.value = '';
    if (!previewSrc.value) previewOpen.value = false;
    void nextTick(syncImageStatus);
  },
  { flush: 'sync' },
);

const chooseLabel = computed(() =>
  previewSrc.value ? `更换${mediaName.value}` : `选择${mediaName.value}`,
);

const controlAria = computed(() => {
  const describedBy = [
    ariaAttrs.value?.['aria-describedby'],
    hintId,
    errorMessage.value ? errorId : '',
  ]
    .filter(Boolean)
    .join(' ');

  return {
    'aria-invalid': ariaAttrs.value?.['aria-invalid'] || errorMessage.value ? 'true' : undefined,
    'aria-describedby': describedBy || undefined,
  };
});

const hasError = computed(
  () => Boolean(errorMessage.value) || Boolean(ariaAttrs.value?.['aria-invalid']),
);

const dragDepth = ref(0);
const isDragging = computed(() => dragDepth.value > 0);

watch(isDisabled, (disabled) => {
  if (!disabled) return;
  dragDepth.value = 0;
  previewOpen.value = false;
});

function isFileDrag(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes('Files') ?? false;
}

function handleDragEnter(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  if (isDisabled.value) return;
  dragDepth.value += 1;
}

function handleDragOver(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  if (event.dataTransfer && !isDisabled.value) event.dataTransfer.dropEffect = 'copy';
}

function handleDragLeave(): void {
  if (isDisabled.value) return;
  dragDepth.value = Math.max(0, dragDepth.value - 1);
}

function handleDrop(event: DragEvent): void {
  if (!isFileDrag(event)) return;
  event.preventDefault();
  dragDepth.value = 0;
  if (isDisabled.value) return;

  const file = event.dataTransfer?.files?.[0];
  if (file) acceptFile(file);
}

function openFileDialog(): void {
  if (isDisabled.value) return;
  fileInput.value?.click();
}

function handleFileChange(event: Event): void {
  const target = event.target;
  if (!(target instanceof HTMLInputElement)) return;

  const file = target.files?.[0];
  // 清空 input，改选同一个文件时仍然会触发 change。
  target.value = '';
  if (file) acceptFile(file);
}

function applyCover(next: CoverValue): void {
  cover.value = next;
  emitFormChange();
  // input 校验在 UForm 里带防抖，不需要等它完成才更新模型。
  void emitFormInput();
}

function acceptFile(file: File): void {
  const message = validateCoverFile(file, mediaName.value);
  if (message) {
    errorMessage.value = message;
    return;
  }

  applyCover(file);
}
</script>

<template>
  <div
    class="cover-picker"
    :class="{
      'cover-picker--compact': compact,
      'is-dragging': isDragging,
      'is-disabled': isDisabled,
      'is-invalid': hasError,
    }"
    @dragenter="handleDragEnter"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="cover-picker__panel" :style="{ backgroundColor }">
      <label v-if="label" class="cover-picker__label" :for="controlId">{{ label }}</label>

      <button
        v-if="previewSrc"
        type="button"
        class="cover-picker__preview"
        :style="previewStyle"
        :aria-label="`预览${mediaName}`"
        :disabled="isDisabled || imageStatus === 'error'"
        @click="previewOpen = true"
      >
        <img
          v-show="imageStatus !== 'error'"
          ref="previewImage"
          class="cover-picker__image"
          :class="{ 'is-visible': imageStatus === 'ready' }"
          :src="previewSrc"
          alt=""
          draggable="false"
          @load="imageStatus = 'ready'"
          @error="imageStatus = 'error'"
        />
        <span v-if="imageStatus === 'loading'" class="cover-picker__loading" role="status">
          <span class="cover-picker__spinner" aria-hidden="true" />
          正在加载{{ mediaName }}
        </span>
        <span v-else-if="imageStatus === 'error'" class="cover-picker__image-error" role="alert">
          <NuxtIcon name="solar:gallery-remove-outline" :size="22" aria-hidden="true" />
          {{ mediaName }}加载失败
        </span>
        <span v-else class="cover-picker__preview-chip" aria-hidden="true">
          <NuxtIcon name="solar:magnifier-outline" :size="13" />
          预览{{ mediaName }}
        </span>
      </button>

      <span v-else class="cover-picker__empty" :style="previewStyle" aria-hidden="true">
        <NuxtIcon name="solar:gallery-wide-outline" :size="30" aria-hidden="true" />
        <span class="cover-picker__empty-label">尚无{{ mediaName }}</span>
      </span>

      <UButton
        :id="controlId"
        :label="chooseLabel"
        icon="solar:upload-minimalistic-outline"
        color="neutral"
        variant="outline"
        size="sm"
        class="cover-picker__choose"
        :disabled="isDisabled"
        v-bind="controlAria"
        @click="openFileDialog"
      />

      <p :id="hintId" class="cover-picker__hint">{{ COVER_HINT }}</p>
      <p v-if="errorMessage" :id="errorId" class="cover-picker__error" role="alert">
        {{ errorMessage }}
      </p>
    </div>

    <input
      ref="fileInput"
      class="cover-picker__file"
      type="file"
      :accept="COVER_ACCEPT"
      :disabled="isDisabled"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <ImagePreview
      v-if="previewSrc"
      v-model:open="previewOpen"
      :src="previewSrc"
      :alt="`${mediaName}预览`"
    />
  </div>
</template>

<style scoped lang="scss">
.cover-picker {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}

.cover-picker__panel {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--ui-border);
  border-radius: 16px;
  background-color: var(--ui-bg);
  transition: border-color 140ms ease;

  &:focus-within {
    border-color: var(--ui-border-accented);
  }
}

.cover-picker.is-invalid .cover-picker__panel {
  border-color: color-mix(in srgb, var(--ui-error) 55%, var(--ui-border));
}

.cover-picker.is-dragging .cover-picker__panel {
  border-color: var(--ui-primary);
}

.cover-picker.is-disabled .cover-picker__panel {
  opacity: 0.6;
}

.cover-picker__label {
  color: var(--ui-text-toned);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  cursor: pointer;
}

.cover-picker__preview,
.cover-picker__empty {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 12px;
  color: var(--ui-text-toned);
  font-family: inherit;
  transition:
    border-color 140ms ease,
    box-shadow 140ms ease;
}

.cover-picker__preview {
  position: relative;
  cursor: zoom-in;

  &:hover:not(:disabled) {
    border-color: var(--ui-border-accented);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-text) 10%, transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--ui-primary);
    outline-offset: 2px;
  }

  &:disabled {
    cursor: default;
  }
}

.cover-picker__empty {
  gap: 5px;
  border-style: dashed;
}

.cover-picker__empty-label {
  color: var(--ui-text-toned);
  font-size: 12px;
  line-height: 1.5;
}

.cover-picker__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0;
  transition: opacity 160ms ease;

  &.is-visible {
    opacity: 1;
  }
}

.cover-picker__loading,
.cover-picker__image-error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--ui-text-toned);
  font-size: 12px;
  line-height: 1.5;
}

.cover-picker__image-error {
  color: var(--ui-error);
}

.cover-picker__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid color-mix(in srgb, var(--ui-text) 18%, transparent);
  border-top-color: var(--ui-text-toned);
  border-radius: 9999px;
  animation: cover-picker-spin 800ms linear infinite;
}

.cover-picker__preview-chip {
  position: absolute;
  right: 8px;
  bottom: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 7px;
  border-radius: 6px;
  /* 浮在用户图片上的固定标签，两套主题都保持深底白字，不能跟随语义 token 翻转。 */
  background-color: rgba(15, 18, 24, 0.68);
  color: #ffffff;
  font-size: 11px;
  line-height: 1.4;
  pointer-events: none;
}

.cover-picker__choose {
  width: 100%;
}

.cover-picker__hint {
  margin: 0;
  color: var(--ui-text-toned);
  font-size: 11px;
  line-height: 1.5;
}

.cover-picker__error {
  margin: 0;
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
}

.cover-picker__file {
  display: none;
}

.cover-picker--compact {
  .cover-picker__panel {
    display: grid;
    grid-template-columns: 128px minmax(0, 1fr);
    grid-template-rows: auto auto auto;
    align-items: center;
    column-gap: 12px;
    row-gap: 6px;
    padding: 10px;
    border-radius: 12px;
  }

  .cover-picker__preview,
  .cover-picker__empty {
    grid-column: 1;
    grid-row: 1 / span 3;
  }

  .cover-picker__choose {
    grid-column: 2;
    grid-row: 1;
    justify-self: start;
    width: auto;
  }

  .cover-picker__hint {
    grid-column: 2;
    grid-row: 2;
  }

  .cover-picker__error {
    grid-column: 2;
    grid-row: 3;
  }
}

@keyframes cover-picker-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .cover-picker__panel,
  .cover-picker__preview,
  .cover-picker__empty,
  .cover-picker__image {
    transition: none;
  }

  .cover-picker__spinner {
    animation: none;
  }
}
</style>
