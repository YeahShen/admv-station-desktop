<script setup lang="ts">
defineProps<{
  id: string;
  title: string;
  icon: string;
}>();
</script>

<template>
  <section :id="id" class="settings-card" :aria-labelledby="`${id}-title`">
    <header class="settings-card__header">
      <span class="settings-card__icon" aria-hidden="true">
        <UIcon :name="icon" size="18" />
      </span>
      <h2 :id="`${id}-title`" class="settings-card__title">{{ title }}</h2>
      <span v-if="$slots.aside" class="settings-card__aside">
        <slot name="aside" />
      </span>
    </header>

    <div class="settings-card__body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="scss">
.settings-card {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 20px;
  border: 1px solid var(--settings-card-border);
  border-radius: 14px;
  background-color: var(--settings-card-surface);
  box-shadow: var(--settings-card-shadow);
  scroll-margin-top: 16px;

  &__header {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 24px;
    margin-bottom: 16px;
  }

  &__icon {
    display: inline-grid;
    flex: none;
    place-items: center;
    color: var(--settings-muted);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--settings-ink);
  }

  &__aside {
    margin-left: auto;
    padding-left: 12px;
    overflow: hidden;
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }
}
</style>
