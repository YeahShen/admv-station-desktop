<script setup lang="ts">
import type { ColorMode } from '@admv-station/shared-types';

defineProps<{
  mode: ColorMode;
}>();
</script>

<template>
  <span class="theme-preview" :class="`theme-preview--${mode}`" aria-hidden="true">
    <span class="theme-preview__window">
      <span class="theme-preview__bar">
        <span class="theme-preview__dot theme-preview__dot--accent"></span>
        <span class="theme-preview__dot"></span>
        <span class="theme-preview__dot"></span>
      </span>

      <span class="theme-preview__content">
        <span class="theme-preview__rail">
          <span class="theme-preview__rail-mark theme-preview__rail-mark--active"></span>
          <span class="theme-preview__rail-mark"></span>
          <span class="theme-preview__rail-mark"></span>
          <span class="theme-preview__rail-mark"></span>
        </span>

        <span class="theme-preview__workspace">
          <span class="theme-preview__heading"></span>
          <span class="theme-preview__shelf">
            <span class="theme-preview__poster theme-preview__poster--accent"></span>
            <span class="theme-preview__poster"></span>
            <span class="theme-preview__poster"></span>
          </span>
          <span class="theme-preview__caption"></span>
        </span>
      </span>
    </span>
  </span>
</template>

<style scoped lang="scss">
.theme-preview {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  height: 112px;
  overflow: hidden;
  border-radius: 8px;

  /* 预览图要同时展示两套主题，颜色由预览自身决定，不能跟随当前界面主题 token。 */
  &--light {
    --theme-preview-window: #ffffff;
    --theme-preview-bar: #f4f5f7;
    --theme-preview-rail: #f7f8fa;
    --theme-preview-rail-active: #e1e5eb;
    --theme-preview-line: #dfe3e9;
    --theme-preview-poster: #e8ebf0;
    --theme-preview-border: #e3e6eb;
    --theme-preview-shadow: rgba(24, 24, 27, 0.16);
    --theme-preview-accent: #deb014;

    background-color: #eef0f4;
  }

  &--dark {
    --theme-preview-window: #1e1e21;
    --theme-preview-bar: #27272c;
    --theme-preview-rail: #1b1b1e;
    --theme-preview-rail-active: #3a3a43;
    --theme-preview-line: #3a3a43;
    --theme-preview-poster: #2d2d34;
    --theme-preview-border: #34343c;
    --theme-preview-shadow: rgba(0, 0, 0, 0.45);
    --theme-preview-accent: #eec821;

    background-color: #121317;
  }

  &--system {
    --theme-preview-window: linear-gradient(112deg, #ffffff 0 49.4%, #1e1e21 50.6% 100%);
    --theme-preview-bar: rgba(128, 128, 128, 0.16);
    --theme-preview-rail: rgba(128, 128, 128, 0.1);
    --theme-preview-rail-active: rgba(128, 128, 128, 0.28);
    --theme-preview-line: rgba(128, 128, 128, 0.38);
    --theme-preview-poster: rgba(128, 128, 128, 0.22);
    --theme-preview-border: rgba(128, 128, 128, 0.32);
    --theme-preview-shadow: rgba(24, 24, 27, 0.24);
    --theme-preview-accent: #deb014;

    background-color: #7b828f;
  }

  &__window {
    display: flex;
    flex-direction: column;
    width: 82%;
    height: 92px;
    overflow: hidden;
    border: 1px solid var(--theme-preview-border);
    border-bottom: 0;
    border-radius: 6px 6px 0 0;
    background: var(--theme-preview-window);
    box-shadow: 0 4px 14px -4px var(--theme-preview-shadow);
  }

  &__bar {
    display: flex;
    flex: none;
    align-items: center;
    gap: 3px;
    height: 16px;
    padding: 0 6px;
    border-bottom: 1px solid var(--theme-preview-border);
    background: var(--theme-preview-bar);
  }

  &__dot {
    width: 3px;
    height: 3px;
    border-radius: 999px;
    background: var(--theme-preview-line);

    &--accent {
      background: var(--theme-preview-accent);
    }
  }

  &__content {
    display: flex;
    flex: 1;
    min-height: 0;
  }

  &__rail {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 5px;
    width: 16%;
    padding: 7px 0 0 6px;
    border-right: 1px solid var(--theme-preview-border);
    background: var(--theme-preview-rail);
  }

  &__rail-mark {
    display: block;
    width: 60%;
    height: 3px;
    border-radius: 999px;
    background: var(--theme-preview-line);

    &--active {
      width: 72%;
      background: var(--theme-preview-rail-active);
    }
  }

  &__workspace {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    padding: 6px 7px 0;
  }

  &__heading {
    display: block;
    width: 32%;
    height: 4px;
    border-radius: 999px;
    background: var(--theme-preview-line);
  }

  &__shelf {
    display: flex;
    gap: 4px;
    margin-top: 5px;
  }

  &__poster {
    display: block;
    flex: 1;
    height: 28px;
    border-radius: 3px;
    background: var(--theme-preview-poster);

    &--accent {
      background: var(--theme-preview-accent);
      opacity: 0.9;
    }
  }

  &__caption {
    display: block;
    width: 46%;
    height: 3px;
    margin-top: 5px;
    border-radius: 999px;
    background: var(--theme-preview-line);
  }
}
</style>
