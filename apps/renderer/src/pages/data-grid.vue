<script setup lang="ts">
const route = useRoute();

const tabs = [
  { label: '客户端行模型', to: '/data-grid/client' },
  { label: '服务端行模型', to: '/data-grid/server' },
];

const activePath = computed(() => route.path.replace(/\/+$/, ''));
const pageTitle = computed(() =>
  activePath.value.endsWith('/server') ? '服务端行模型 · 数据表格' : '客户端行模型 · 数据表格',
);

useHead(() => ({ title: pageTitle.value }));
</script>

<template>
  <div class="data-grid-page">
    <header class="data-grid-page__header">
      <div class="data-grid-page__title">
        <span class="data-grid-page__mark" aria-hidden="true"></span>
        <h1>数据表格</h1>
      </div>

      <nav class="data-grid-page__tabs" aria-label="数据表格示例">
        <NuxtLink
          v-for="tab in tabs"
          :key="tab.to"
          :to="tab.to"
          class="data-grid-page__tab"
          :class="{ 'is-active': activePath === tab.to }"
          :aria-current="activePath === tab.to ? 'page' : undefined"
        >
          {{ tab.label }}
        </NuxtLink>
      </nav>
    </header>

    <div class="data-grid-page__body">
      <NuxtPage />
    </div>
  </div>
</template>

<style scoped lang="scss">
.data-grid-page {
  display: flex;
  flex-direction: column;
  gap: 12px;
  height: 100%;
  min-height: 0;
  padding: 16px 16px 16px 24px;
  border-radius: 12px;
  background: var(--data-grid-chrome);

  &__header {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-width: 0;
  }

  &__title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;

    h1 {
      margin: 0;
      color: var(--ui-text-highlighted);
      font-size: 17px;
      font-weight: 600;
      line-height: 1.3;
    }
  }

  &__mark {
    width: 3px;
    height: 16px;
    flex: none;
    border-radius: 2px;
    background: var(--ui-primary);
  }

  &__tabs {
    display: flex;
    flex: none;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--ui-border);
    border-radius: 8px;
    background: var(--data-grid-surface);
  }

  &__tab {
    padding: 4px 10px;
    border-radius: 6px;
    color: var(--ui-text-muted);
    font-size: 13px;
    line-height: 1.5;
    text-decoration: none;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;

    &:hover {
      background: color-mix(in srgb, var(--ui-text) 5%, transparent);
      color: var(--ui-text);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-primary);
      outline-offset: 1px;
    }

    &.is-active {
      background: color-mix(in srgb, var(--ui-primary) 18%, transparent);
      color: var(--ui-text-highlighted);
      font-weight: 500;
    }
  }

  &__body {
    flex: 1;
    min-height: 0;
  }
}

@media (max-width: 720px) {
  .data-grid-page {
    padding: 12px;

    &__header {
      flex-direction: column;
      align-items: flex-start;
      gap: 8px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .data-grid-page__tab {
    transition: none;
  }
}
</style>
