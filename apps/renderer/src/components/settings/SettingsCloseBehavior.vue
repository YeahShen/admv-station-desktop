<script setup lang="ts">
import type { HideHomeWindowOrExit } from '@admv-station/shared-types';

interface CloseBehaviorOption {
  value: HideHomeWindowOrExit;
  label: string;
  description: string;
  icon: string;
}

const model = defineModel<HideHomeWindowOrExit>({ required: true });
const groupName = useId();

const OPTIONS: readonly CloseBehaviorOption[] = [
  {
    value: 'hide',
    label: '最小化到托盘',
    description: '程序继续在后台运行',
    icon: 'solar:minimize-square-minimalistic-outline',
  },
  {
    value: 'exit',
    label: '退出应用',
    description: '完全退出程序',
    icon: 'solar:power-outline',
  },
];
</script>

<template>
  <fieldset class="close-behavior">
    <legend class="sr-only">关闭主窗口时</legend>

    <label v-for="option in OPTIONS" :key="option.value" class="close-option">
      <input
        v-model="model"
        class="close-option__input sr-only"
        type="radio"
        :name="groupName"
        :value="option.value"
      />

      <span class="close-option__surface">
        <span class="close-option__icon" aria-hidden="true">
          <UIcon :name="option.icon" size="16" />
        </span>

        <span class="close-option__text">
          <span class="close-option__label">{{ option.label }}</span>
          <span class="close-option__description">{{ option.description }}</span>
        </span>

        <span class="close-option__indicator" aria-hidden="true">
          <span class="close-option__dot"></span>
        </span>
      </span>
    </label>
  </fieldset>
</template>

<style scoped lang="scss">
.close-behavior {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
  gap: 12px;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
}

.close-option {
  display: block;
  min-width: 0;
  cursor: pointer;

  &__surface {
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 10px;
    height: 100%;
    min-height: 64px;
    padding: 12px;
    border: 1px solid var(--settings-card-border);
    border-radius: 10px;
    background-color: color-mix(in srgb, var(--settings-ink) 2%, transparent);
    transition:
      border-color 120ms ease,
      background-color 120ms ease;
  }

  &:hover &__surface {
    border-color: color-mix(in srgb, var(--settings-accent) 55%, var(--settings-card-border));
    background-color: color-mix(in srgb, var(--settings-accent) 4%, transparent);
  }

  &__input:checked + &__surface {
    border-color: var(--settings-accent-strong);
    background-color: color-mix(in srgb, var(--settings-accent) 10%, transparent);
  }

  &__input:focus-visible + &__surface {
    outline: 2px solid var(--settings-accent-strong);
    outline-offset: 2px;
  }

  &__icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background-color: color-mix(in srgb, var(--settings-ink) 5%, transparent);
    color: var(--settings-muted);
    transition:
      background-color 120ms ease,
      color 120ms ease;
  }

  &__input:checked + &__surface &__icon {
    background-color: color-mix(in srgb, var(--settings-accent) 18%, transparent);
    color: var(--settings-accent-strong);
  }

  &__text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 1px;
    min-width: 0;
  }

  &__label {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.45;
    color: var(--settings-ink);
  }

  &__description {
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
  }

  &__indicator {
    display: grid;
    flex: none;
    place-items: center;
    width: 16px;
    height: 16px;
    border: 1px solid var(--settings-muted);
    border-radius: 999px;
    background-color: transparent;
    transition: border-color 120ms ease;
  }

  &__dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background-color: transparent;
    transform: scale(0);
    transition:
      background-color 120ms ease,
      transform 120ms ease;
  }

  &__input:checked + &__surface &__indicator {
    border-color: var(--settings-accent-strong);
  }

  &__input:checked + &__surface &__dot {
    background-color: var(--settings-accent-strong);
    transform: scale(1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .close-option__surface,
  .close-option__icon,
  .close-option__indicator,
  .close-option__dot {
    transition: none;
  }
}
</style>
