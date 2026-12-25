<script setup lang="ts">
import type { PhotobookImageVo } from '~/types/photobook';
import { getPhotobookErrorMessage } from '~/api/photobook';
import {
  PHOTOBOOK_IMAGE_ACCEPT,
  PHOTOBOOK_IMAGE_HINT,
  PHOTOBOOK_IMAGE_MAX_COUNT,
  uploadPhotobookImages,
  validatePhotobookImage,
} from '~/api/photobook-image';

interface SelectedImage {
  id: string;
  file: File;
  previewUrl: string;
}

const { photobookId } = defineProps<{ photobookId: string }>();

const emit = defineEmits<{
  uploaded: [images: PhotobookImageVo[]];
}>();

const fileInput = useTemplateRef<HTMLInputElement>('fileInput');
const selected = ref<SelectedImage[]>([]);
const selectionError = ref('');
const uploadError = ref('');
const uploading = ref(false);
let nextSelectionId = 1;

function fileKey(file: File): string {
  return `${file.name}\u0000${file.size}\u0000${file.lastModified}`;
}

function releaseSelected(): void {
  for (const item of selected.value) URL.revokeObjectURL(item.previewUrl);
  selected.value = [];
}

function handlePick(): void {
  if (uploading.value) return;
  fileInput.value?.click();
}

function removeSelected(id: string): void {
  if (uploading.value) return;

  const target = selected.value.find((item) => item.id === id);
  if (!target) return;

  URL.revokeObjectURL(target.previewUrl);
  selected.value = selected.value.filter((item) => item.id !== id);
  selectionError.value = '';
  uploadError.value = '';
}

function handleFileChange(event: Event): void {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const files = Array.from(input.files ?? []);
  input.value = '';
  if (files.length === 0) return;

  selectionError.value = '';
  uploadError.value = '';

  const existingKeys = new Set(selected.value.map((item) => fileKey(item.file)));
  const uniqueFiles: File[] = [];
  for (const file of files) {
    const key = fileKey(file);
    if (existingKeys.has(key)) continue;
    existingKeys.add(key);
    uniqueFiles.push(file);
  }

  if (uniqueFiles.length === 0) {
    selectionError.value = '所选图片已在待上传列表中';
    return;
  }

  for (const file of uniqueFiles) {
    const validation = validatePhotobookImage(file);
    if (validation) {
      selectionError.value = `${file.name}：${validation}`;
      return;
    }
  }

  if (selected.value.length + uniqueFiles.length > PHOTOBOOK_IMAGE_MAX_COUNT) {
    selectionError.value = `一次最多上传 ${PHOTOBOOK_IMAGE_MAX_COUNT} 张图片`;
    return;
  }

  const added: SelectedImage[] = uniqueFiles.map((file) => ({
    id: String(nextSelectionId++),
    file,
    previewUrl: URL.createObjectURL(file),
  }));
  selected.value = [...selected.value, ...added];
}

async function handleUpload(): Promise<void> {
  if (uploading.value || selected.value.length === 0) return;

  uploading.value = true;
  uploadError.value = '';
  selectionError.value = '';

  try {
    const images = await uploadPhotobookImages({
      photobookId,
      images: selected.value.map((item) => item.file),
    });
    emit('uploaded', images);
    releaseSelected();
  } catch (error: unknown) {
    uploadError.value = getPhotobookErrorMessage(error, '上传失败，请稍后重试');
  } finally {
    uploading.value = false;
  }
}

onScopeDispose(releaseSelected);
</script>

<template>
  <section class="photobook-image-uploader" aria-labelledby="photobook-image-uploader-title">
    <div class="photobook-image-uploader__head">
      <div class="photobook-image-uploader__intro">
        <h2 id="photobook-image-uploader-title" class="photobook-image-uploader__title">
          上传图片
        </h2>
        <p class="photobook-image-uploader__hint">{{ PHOTOBOOK_IMAGE_HINT }}</p>
      </div>
      <UButton
        label="选择图片"
        icon="solar:gallery-outline"
        color="neutral"
        variant="outline"
        size="md"
        class="photobook-image-uploader__pick"
        :disabled="uploading"
        @click="handlePick"
      />
    </div>

    <input
      ref="fileInput"
      class="photobook-image-uploader__file"
      type="file"
      multiple
      :accept="PHOTOBOOK_IMAGE_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />

    <p v-if="selectionError" class="photobook-image-uploader__error" role="alert">
      {{ selectionError }}
    </p>
    <p v-if="uploadError" class="photobook-image-uploader__error" role="alert">
      {{ uploadError }}
    </p>

    <ul v-if="selected.length > 0" class="photobook-image-uploader__list" aria-label="待上传图片">
      <li v-for="item in selected" :key="item.id" class="photobook-image-uploader__item">
        <img class="photobook-image-uploader__thumb" :src="item.previewUrl" alt="" />
        <span class="photobook-image-uploader__name" :title="item.file.name">
          {{ item.file.name }}
        </span>
        <button
          type="button"
          class="photobook-image-uploader__remove"
          :disabled="uploading"
          :aria-label="`移除 ${item.file.name}`"
          @click="removeSelected(item.id)"
        >
          <NuxtIcon name="solar:close-circle-outline" :size="18" aria-hidden="true" />
        </button>
      </li>
    </ul>

    <div class="photobook-image-uploader__footer">
      <span class="photobook-image-uploader__count" role="status" aria-live="polite">
        已选择 {{ selected.length }} / {{ PHOTOBOOK_IMAGE_MAX_COUNT }} 张
      </span>
      <UButton
        label="上传图片"
        icon="solar:upload-minimalistic-outline"
        color="primary"
        size="md"
        class="av-primary-button"
        :loading="uploading"
        :disabled="uploading || selected.length === 0"
        @click="handleUpload"
      />
    </div>
  </section>
</template>

<style scoped lang="scss">
.photobook-image-uploader {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--ui-border);
  border-radius: 12px;
  background-color: color-mix(in srgb, var(--ui-text) 2%, transparent);

  &__head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
  }

  &__intro {
    min-width: 0;
  }

  &__title {
    margin: 0;
    color: var(--ui-text-highlighted);
    font-size: 14px;
    font-weight: 600;
    line-height: 1.4;
  }

  &__hint {
    margin: 4px 0 0;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
  }

  &__file {
    display: none;
  }

  &__error {
    margin: 0;
    padding: 8px 10px;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
    color: var(--ui-error);
    font-size: 12px;
    line-height: 1.5;
    user-select: text;
  }

  &__list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  &__item {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    padding: 6px 8px;
    border: 1px solid var(--ui-border);
    border-radius: 8px;
    background-color: var(--ui-bg);
  }

  &__thumb {
    display: block;
    flex: 0 0 36px;
    width: 36px;
    height: 36px;
    border-radius: 6px;
    object-fit: cover;
    background-color: color-mix(in srgb, var(--ui-text) 5%, transparent);
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text);
    font-size: 12px;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__remove {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background-color: transparent;
    color: var(--ui-text-muted);
    cursor: pointer;
    transition:
      background-color 120ms ease,
      color 120ms ease;

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
      color: var(--ui-error);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-primary);
      outline-offset: 1px;
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }
  }

  &__footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  &__count {
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
    font-variant-numeric: tabular-nums;
  }
}

@media (prefers-reduced-motion: reduce) {
  .photobook-image-uploader__remove {
    transition: none;
  }
}
</style>
