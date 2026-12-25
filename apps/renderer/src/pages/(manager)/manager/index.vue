<script setup lang="ts">
import ManagerOverviewCatalog from '~/components/manager/overview/ManagerOverviewCatalog.vue';
import { useManagerOverview } from '~/composables/useManagerOverview';

useHead({ title: '管理总览 · ADMV STATION' });

const { overview, hasError, isRefreshing, refresh } = useManagerOverview();
</script>

<template>
  <main class="manager-home">
    <header class="manager-home__header">
      <span class="manager-home__mark" aria-hidden="true" />
      <h1 class="manager-home__title">管理总览</h1>
      <p class="manager-home__subtitle">影像资料与分类的总览</p>
    </header>

    <ManagerOverviewCatalog
      :overview="overview"
      :has-error="hasError"
      :is-refreshing="isRefreshing"
      @refresh="refresh"
    />
  </main>
</template>

<style scoped lang="scss">
.manager-home {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  min-height: calc(100vh - var(--navbar-height) - 16px);
  padding: 16px;
  color: var(--ui-text);

  &__header {
    display: flex;
    flex: none;
    align-items: center;
    gap: 8px;
    margin-bottom: 12px;
  }

  &__mark {
    flex: none;
    width: 3px;
    height: 16px;
    border-radius: 999px;
    background-color: var(--ui-primary);
  }

  &__title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
    color: var(--ui-text-highlighted);
  }

  &__subtitle {
    min-width: 0;
    margin: 0 0 0 2px;
    overflow: hidden;
    font-size: 12px;
    line-height: 1.6;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ui-text-dimmed);
  }
}
</style>
