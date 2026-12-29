<script setup lang="ts">
import { VIDEO_ACCEPT, VIDEO_HINT, validateVideoFile, type VideoValue } from '~/utils/video';

const props = defineProps<{
  /** 字段标题；不传则不渲染。放进自带 label 的 UFormField 时不要重复传。 */
  label?: string;
  required?: boolean;
  /** 放进 UFormField 时可省略；单独使用时用来关联外部 label。 */
  id?: string;
  name?: string;
  disabled?: boolean;
}>();

/** 选中的本地视频文件，清空后为 null。 */
const video = defineModel<VideoValue>({ default: null });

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
const fileInput = useTemplateRef<HTMLInputElement>('fileInput');

const fileName = computed(() => (video.value instanceof File ? video.value.name : ''));
const hasFile = computed(() => video.value instanceof File);
const chooseLabel = computed(() => (hasFile.value ? '更换视频' : '选择视频'));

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

watch(video, () => {
  errorMessage.value = '';
});

watch(isDisabled, (disabled) => {
  if (disabled) dragDepth.value = 0;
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

function applyVideo(next: VideoValue): void {
  video.value = next;
  emitFormChange();
  // input 校验在 UForm 里带防抖，不需要等它完成才更新模型。
  void emitFormInput();
}

function acceptFile(file: File): void {
  const message = validateVideoFile(file);
  if (message) {
    errorMessage.value = message;
    return;
  }

  errorMessage.value = '';
  applyVideo(file);
}
</script>

<template>
  <div
    class="video-picker"
    :class="{ 'is-dragging': isDragging, 'is-disabled': isDisabled, 'is-invalid': hasError }"
    @dragenter="handleDragEnter"
    @dragover="handleDragOver"
    @dragleave="handleDragLeave"
    @drop="handleDrop"
  >
    <div class="video-picker__card">
      <label v-if="label" class="video-picker__label" :for="controlId">
        <span>{{ label }}</span>
        <template v-if="required">
          <span aria-hidden="true"> *</span>
          <span class="sr-only">（必填）</span>
        </template>
      </label>

      <div class="video-picker__panel" :class="{ 'has-file': hasFile, 'has-error': hasError }">
        <span class="video-picker__icon" aria-hidden="true">
          <NuxtIcon name="solar:video-library-broken" :size="20" />
        </span>
        <span class="video-picker__text">
          <span class="video-picker__file-name" :title="fileName || undefined">
            {{ fileName || '尚未选择视频' }}
          </span>
          <span :id="hintId" class="video-picker__hint">{{ VIDEO_HINT }}</span>
        </span>
      </div>

      <UButton
        :id="controlId"
        :label="chooseLabel"
        icon="solar:upload-minimalistic-outline"
        color="neutral"
        variant="outline"
        size="sm"
        class="video-picker__choose"
        :disabled="isDisabled"
        v-bind="controlAria"
        @click="openFileDialog"
      />

      <p v-if="errorMessage" :id="errorId" class="video-picker__error" role="alert">
        {{ errorMessage }}
      </p>
    </div>

    <input
      ref="fileInput"
      class="video-picker__file"
      type="file"
      :accept="VIDEO_ACCEPT"
      :disabled="isDisabled"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
  </div>
</template>

<style scoped lang="scss">
.video-picker {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
}

.video-picker__card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 14px;
  border: 1px solid color-mix(in srgb, var(--ui-primary) 22%, var(--ui-border));
  border-radius: 16px;
  background: linear-gradient(
    160deg,
    color-mix(in srgb, var(--ui-primary) 11%, var(--ui-bg)) 0%,
    color-mix(in srgb, var(--ui-primary) 4%, var(--ui-bg)) 46%,
    var(--ui-bg) 100%
  );
  transition: border-color 140ms ease;

  &:focus-within {
    border-color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-border));
  }
}

.video-picker.is-invalid .video-picker__card {
  border-color: color-mix(in srgb, var(--ui-error) 55%, var(--ui-border));
}

.video-picker.is-dragging .video-picker__card {
  border-color: var(--ui-primary);
}

.video-picker.is-dragging .video-picker__panel {
  border-color: var(--ui-primary);
}

.video-picker.is-disabled .video-picker__card {
  opacity: 0.6;
}

.video-picker__label {
  color: var(--ui-text-toned);
  font-size: 13px;
  font-weight: 500;
  line-height: 1.5;
  cursor: pointer;
}

.video-picker__panel {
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

.video-picker__icon {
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

.video-picker__text {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.video-picker__file-name {
  display: block;
  overflow: hidden;
  color: var(--ui-text-toned);
  font-size: 12px;
  font-weight: 400;
  line-height: 1.45;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.video-picker__panel.has-file .video-picker__file-name {
  color: var(--ui-text-highlighted);
  font-weight: 500;
}

.video-picker__hint {
  color: var(--ui-text-toned);
  font-size: 11px;
  line-height: 1.5;
}

.video-picker__choose {
  width: 100%;
}

.video-picker__error {
  margin: 0;
  color: var(--ui-error);
  font-size: 12px;
  line-height: 1.5;
}

.video-picker__file {
  display: none;
}

@media (prefers-reduced-motion: reduce) {
  .video-picker__card,
  .video-picker__panel {
    transition: none;
  }
}
</style>
