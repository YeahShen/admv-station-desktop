<template>
  <div class="settings-skeleton" role="status" aria-live="polite">
    <span class="sr-only">正在读取设置…</span>

    <div class="settings-skeleton__grid" aria-hidden="true">
      <div class="settings-skeleton__hero">
        <div class="settings-skeleton__hero-head">
          <div class="settings-skeleton__hero-copy">
            <span class="settings-skeleton__line settings-skeleton__line--caption"></span>
            <span class="settings-skeleton__line settings-skeleton__line--value"></span>
            <span class="settings-skeleton__line settings-skeleton__line--hint"></span>
          </div>
          <span class="settings-skeleton__art"></span>
        </div>

        <div class="settings-skeleton__themes">
          <span v-for="n in 3" :key="n" class="settings-skeleton__theme"></span>
        </div>
      </div>

      <div class="settings-skeleton__card">
        <div class="settings-skeleton__card-head">
          <span class="settings-skeleton__line settings-skeleton__line--title"></span>
        </div>
        <div class="settings-skeleton__rows">
          <div class="settings-skeleton__row">
            <span class="settings-skeleton__line settings-skeleton__line--label"></span>
            <span class="settings-skeleton__pill"></span>
          </div>
          <div class="settings-skeleton__row">
            <span class="settings-skeleton__line settings-skeleton__line--label"></span>
            <span class="settings-skeleton__pill"></span>
          </div>
        </div>
      </div>

      <div class="settings-skeleton__card">
        <div class="settings-skeleton__card-head">
          <span class="settings-skeleton__line settings-skeleton__line--title"></span>
        </div>
        <div class="settings-skeleton__rows">
          <div class="settings-skeleton__row">
            <span class="settings-skeleton__line settings-skeleton__line--label"></span>
            <span class="settings-skeleton__pill"></span>
          </div>
        </div>
        <span class="settings-skeleton__callout"></span>
      </div>

      <div class="settings-skeleton__card settings-skeleton__card--wide">
        <div class="settings-skeleton__card-head">
          <span class="settings-skeleton__line settings-skeleton__line--title"></span>
        </div>
        <div class="settings-skeleton__options">
          <span class="settings-skeleton__option"></span>
          <span class="settings-skeleton__option"></span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.settings-skeleton {
  &__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  &__hero {
    box-sizing: border-box;
    grid-column: 1 / -1;
    padding: 24px;
    border: 1px solid var(--settings-hero-border);
    border-radius: 14px;
    background: var(--settings-hero-bg);
  }

  &__hero-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 20px;
  }

  &__hero-copy {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  &__art {
    display: block;
    flex: none;
    width: 64px;
    height: 64px;
    border-radius: 16px;
    background-color: color-mix(in srgb, var(--settings-card-surface) 62%, transparent);
  }

  &__themes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    gap: 12px;
  }

  &__theme {
    display: block;
    height: 162px;
    border: 1px solid var(--settings-card-border);
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--settings-card-surface) 62%, transparent);
  }

  &__card {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    min-width: 0;
    padding: 20px;
    border: 1px solid var(--settings-card-border);
    border-radius: 14px;
    background-color: var(--settings-card-surface);
    box-shadow: var(--settings-card-shadow);

    &--wide {
      grid-column: 1 / -1;
    }
  }

  &__card-head {
    display: flex;
    align-items: center;
    min-height: 24px;
    margin-bottom: 16px;
  }

  &__rows {
    display: flex;
    flex-direction: column;
  }

  &__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    height: 46px;

    & + & {
      border-top: 1px solid var(--settings-card-border);
    }
  }

  &__line,
  &__pill,
  &__theme,
  &__art,
  &__callout,
  &__option {
    display: block;
    background-color: color-mix(in srgb, var(--settings-ink) 8%, transparent);
    animation: settings-skeleton-pulse 1.6s ease-in-out infinite;
  }

  &__theme,
  &__art {
    background-color: color-mix(in srgb, var(--settings-card-surface) 62%, transparent);
  }

  &__art {
    background-color: color-mix(in srgb, var(--settings-accent) 14%, var(--settings-card-surface));
  }

  &__line {
    border-radius: 999px;

    &--caption {
      width: 54px;
      height: 14px;
    }

    &--value {
      width: 128px;
      height: 28px;
      border-radius: 6px;
    }

    &--hint {
      width: 92px;
      height: 12px;
    }

    &--title {
      width: 68px;
      height: 14px;
    }

    &--label {
      width: 76px;
      height: 14px;
    }
  }

  &__pill {
    width: 36px;
    height: 20px;
    border-radius: 999px;
  }

  &__callout {
    height: 42px;
    margin-top: 16px;
    border-radius: 10px;
  }

  &__options {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
    gap: 12px;
  }

  &__option {
    height: 65px;
    border-radius: 10px;
  }
}

@keyframes settings-skeleton-pulse {
  0%,
  100% {
    opacity: 0.55;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .settings-skeleton__line,
  .settings-skeleton__pill,
  .settings-skeleton__theme,
  .settings-skeleton__art,
  .settings-skeleton__callout,
  .settings-skeleton__option {
    animation: none;
  }
}

@media (max-width: 980px) {
  .settings-skeleton__grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
