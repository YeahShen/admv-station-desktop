<script setup lang="ts">
import type { ColorMode } from '@admv-station/shared-types';
import SettingsThemePreview from '~/components/settings/SettingsThemePreview.vue';

const model = defineModel<ColorMode>({ required: true });
const groupName = useId();

const OPTIONS: readonly { value: ColorMode; label: string; icon: string }[] = [
  { value: 'light', label: '浅色', icon: 'solar:sun-outline' },
  { value: 'dark', label: '深色', icon: 'solar:moon-outline' },
  { value: 'system', label: '跟随系统', icon: 'solar:monitor-outline' },
];
</script>

<template>
  <fieldset class="theme-picker">
    <legend class="sr-only">主题</legend>

    <div class="theme-picker__options">
      <label v-for="option in OPTIONS" :key="option.value" class="theme-option">
        <input
          v-model="model"
          class="theme-option__input sr-only"
          type="radio"
          :name="groupName"
          :value="option.value"
        />

        <span class="theme-option__surface">
          <SettingsThemePreview :mode="option.value" />

          <span class="theme-option__footer">
            <UIcon :name="option.icon" size="16" class="theme-option__icon" aria-hidden="true" />
            <span class="theme-option__label">{{ option.label }}</span>
            <UIcon
              v-if="model === option.value"
              name="solar:check-circle-bold"
              size="16"
              class="theme-option__check"
              aria-hidden="true"
            />
          </span>
        </span>
      </label>
    </div>
  </fieldset>
</template>

<style scoped lang="scss">
.theme-picker {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.theme-picker__options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  gap: 12px;
}

.theme-option {
  display: block;
  min-width: 0;
  cursor: pointer;

  &__surface {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;
    padding: 8px;
    border: 1px solid var(--settings-card-border);
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--settings-card-surface) 58%, transparent);
    transition:
      border-color 140ms ease,
      background-color 140ms ease,
      box-shadow 140ms ease;
  }

  &:hover &__surface {
    border-color: color-mix(in srgb, var(--settings-accent) 55%, var(--settings-card-border));
    background-color: color-mix(in srgb, var(--settings-card-surface) 78%, transparent);
  }

  &__input:checked + &__surface {
    border-color: var(--settings-accent-strong);
    background-color: color-mix(in srgb, var(--settings-accent) 10%, var(--settings-card-surface));
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--settings-accent-strong) 30%, transparent);
  }

  &__input:focus-visible + &__surface {
    outline: 2px solid var(--settings-accent-strong);
    outline-offset: 2px;
  }

  &__footer {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    padding: 0 4px 2px;
  }

  &__icon {
    flex: none;
    color: var(--settings-muted);
  }

  &__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    color: var(--settings-ink);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__check {
    flex: none;
    color: var(--settings-accent-strong);
  }

  &__input:checked + &__surface &__icon {
    color: var(--settings-accent-strong);
  }
}

@media (prefers-reduced-motion: reduce) {
  .theme-option__surface {
    transition: none;
  }
}
</style>
