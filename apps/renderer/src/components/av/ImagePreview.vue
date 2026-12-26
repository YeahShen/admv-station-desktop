<script setup lang="ts">
type LoadState = 'loading' | 'loaded' | 'error';

const open = defineModel<boolean>('open', { required: true });
const { src, alt = '图片预览' } = defineProps<{
  src: string;
  alt?: string;
}>();

const loadState = ref<LoadState>('loading');

const modalUi = {
  content: 'image-preview',
  overlay: 'image-preview__overlay',
};

function close(): void {
  open.value = false;
}

watch(
  [open, () => src],
  ([isOpen]) => {
    if (!isOpen) return;

    loadState.value = 'loading';

    void nextTick(() => {
      if (!import.meta.client) return;

      // Reka UI 只负责焦点陷阱并把外部内容 aria-hidden，不会补 aria-modal。
      document
        .querySelector<HTMLElement>('[role="dialog"].image-preview')
        ?.setAttribute('aria-modal', 'true');
    });
  },
  { immediate: true },
);
</script>

<template>
  <UModal
    v-model:open="open"
    title="图片预览"
    fullscreen
    :transition="false"
    :close="false"
    :ui="modalUi"
  >
    <template #content>
      <div class="image-preview__stage" @click="close">
        <img
          v-show="loadState !== 'error'"
          class="image-preview__image"
          :class="{ 'is-visible': loadState === 'loaded' }"
          :src="src"
          :alt="alt"
          draggable="false"
          @load="loadState = 'loaded'"
          @error="loadState = 'error'"
        />

        <p
          v-if="loadState === 'loading'"
          class="image-preview__status"
          role="status"
          aria-live="polite"
        >
          <span class="image-preview__spinner" aria-hidden="true" />
          正在加载图片
        </p>
        <p
          v-else-if="loadState === 'error'"
          class="image-preview__status image-preview__status--error"
          role="alert"
        >
          图片加载失败
        </p>

        <button
          type="button"
          class="image-preview__close"
          aria-label="关闭图片预览"
          @click.stop="close"
        >
          <NuxtIcon name="solar:close-circle-outline" :size="28" aria-hidden="true" />
        </button>
      </div>
    </template>
  </UModal>
</template>

<style scoped lang="scss">
/*
 * 全屏看图需要固定的深色底衬图和浅色控件，与亮/暗主题无关；
 * --ui-bg、--ui-text 等语义 token 会随主题翻转，不能用在这里。
 */
$viewer-bg: #0b0b0c;
$viewer-text: rgba(255, 255, 255, 0.86);
$viewer-button-bg: rgba(255, 255, 255, 0.16);
$viewer-button-hover-bg: rgba(255, 255, 255, 0.24);

:global(.image-preview) {
  overflow: hidden;
  background-color: $viewer-bg;
  animation: image-preview-fade-in 180ms ease-out both;
}

:global(.image-preview__overlay) {
  animation: image-preview-fade-in 180ms ease-out both;
}

.image-preview__stage {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  padding: 56px 24px 24px;
  overflow: hidden;
  animation: image-preview-stage-in 200ms ease-out both;
}

.image-preview__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 140ms ease;

  &.is-visible {
    opacity: 1;
  }
}

.image-preview__status {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
  color: $viewer-text;
  font-size: 13px;
  line-height: 1.5;
  pointer-events: none;
}

.image-preview__spinner {
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.28);
  border-top-color: $viewer-text;
  border-radius: 9999px;
  animation: image-preview-spin 800ms linear infinite;
}

.image-preview__close {
  position: absolute;
  top: 12px;
  right: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: 9999px;
  background-color: $viewer-button-bg;
  color: $viewer-text;
  cursor: pointer;
  transition:
    background-color 120ms ease,
    color 120ms ease;

  &:hover {
    background-color: $viewer-button-hover-bg;
    color: #fff;
  }

  &:focus-visible {
    outline: 2px solid var(--ui-primary);
    outline-offset: 2px;
  }
}

@keyframes image-preview-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes image-preview-fade-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

@keyframes image-preview-stage-in {
  from {
    opacity: 0;
    transform: scale(0.97);
  }

  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  :global(.image-preview),
  :global(.image-preview__overlay),
  .image-preview__stage {
    animation: none;
  }

  .image-preview__image,
  .image-preview__close {
    transition: none;
  }

  .image-preview__spinner {
    animation: none;
  }
}
</style>
