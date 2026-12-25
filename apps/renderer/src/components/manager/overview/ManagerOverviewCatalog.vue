<script setup lang="ts">
import ManagerOverviewMediaIndex from '~/components/manager/overview/ManagerOverviewMediaIndex.vue';
import ManagerOverviewReferenceIndex from '~/components/manager/overview/ManagerOverviewReferenceIndex.vue';
import type { ManagerOverviewCounts } from '~/types/managerOverview';

defineProps<{
  overview: ManagerOverviewCounts;
  hasError: boolean;
  isRefreshing: boolean;
}>();

const emit = defineEmits<{
  refresh: [];
}>();
</script>

<template>
  <section
    class="overview-catalog"
    aria-labelledby="overview-catalog-title"
    :aria-busy="isRefreshing"
  >
    <header class="overview-catalog__bar">
      <h2 id="overview-catalog-title" class="overview-catalog__title">馆藏索引</h2>

      <div class="overview-catalog__tools">
        <span v-if="hasError" class="overview-catalog__warning" role="status">
          部分数量未更新
        </span>
        <UButton
          icon="solar:refresh-outline"
          label="刷新"
          color="neutral"
          variant="ghost"
          size="md"
          :loading="isRefreshing"
          @click="emit('refresh')"
        />
      </div>
    </header>

    <div class="overview-catalog__body">
      <ManagerOverviewMediaIndex :overview="overview" />
      <ManagerOverviewReferenceIndex :overview="overview" />
    </div>
  </section>
</template>

<style scoped lang="scss">
.overview-catalog {
  /* Nuxt UI 的 neutral 偏冷蓝，应用外壳是中性灰；面板底色沿用列表页的硬编码并在暗色下覆盖。 */
  --overview-catalog-surface: #fff;

  display: flex;
  flex: 1;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 14px;
  background-color: var(--overview-catalog-surface);
  color: var(--ui-text);
  box-shadow:
    0 1px 2px rgba(24, 24, 27, 0.04),
    0 18px 40px -32px rgba(24, 24, 27, 0.35);

  .dark & {
    --overview-catalog-surface: #1e1e21;

    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }

  &__bar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 68px;
    padding: 12px 16px 12px 32px;
    border-bottom: 1px solid var(--ui-border);
  }

  &__title {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: 0.06em;
    color: var(--ui-text-highlighted);
  }

  &__tools {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__warning {
    font-size: 12px;
    line-height: 1.4;
    color: color-mix(in srgb, var(--ui-error) 78%, var(--ui-text-highlighted));
  }

  &__body {
    display: grid;
    flex: 1;
    grid-template-columns: minmax(0, 1.4fr) minmax(300px, 1fr);
    min-height: 0;
  }
}

@media (max-width: 1080px) {
  .overview-catalog__body {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .overview-catalog__bar {
    padding-left: 20px;
  }
}
</style>
