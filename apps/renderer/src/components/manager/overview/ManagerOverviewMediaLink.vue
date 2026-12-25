<script setup lang="ts">
import type { ManagerOverviewItem } from '~/types/managerOverview';

defineProps<{
  item: ManagerOverviewItem;
}>();
</script>

<template>
  <NuxtLink :to="item.to" class="media-link" :aria-label="item.srLabel">
    <span class="media-link__name">{{ item.label }}</span>

    <span class="media-link__figure">
      <span v-if="item.pending" class="media-link__pending" aria-hidden="true" />
      <template v-else>
        <span class="media-link__count" :class="{ 'is-empty': item.count === null }">
          {{ item.displayCount }}
        </span>
        <span v-if="item.count !== null" class="media-link__unit">{{ item.unit }}</span>
      </template>
    </span>

    <span class="media-link__go" aria-hidden="true">
      <NuxtIcon name="solar:alt-arrow-right-outline" :size="18" />
    </span>
  </NuxtLink>
</template>

<style scoped lang="scss">
.media-link {
  display: flex;
  flex: 1;
  align-items: center;
  gap: 20px;
  min-width: 0;
  min-height: 120px;
  padding: 24px 12px;
  border-radius: 10px;
  text-decoration: none;
  transition: background-color 140ms ease;

  &:hover {
    background-color: color-mix(in srgb, var(--ui-primary) 7%, transparent);
  }

  &:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    outline-offset: -2px;
  }

  &__name {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    // 总览页是陈列面，影像名称用比列表页更大的展示字号；这是本页的唯一例外。
    font-size: 36px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: 0.03em;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: var(--ui-text-highlighted);
  }

  &__figure {
    display: inline-flex;
    flex: none;
    align-items: baseline;
    gap: 6px;
    min-height: 36px;
    font-variant-numeric: tabular-nums;
  }

  &__pending {
    display: inline-block;
    width: 40px;
    height: 20px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-text) 12%, transparent);
    animation: overview-media-link-pending 1600ms ease-in-out infinite;
  }

  &__count {
    font-size: 36px;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));

    &.is-empty {
      color: var(--ui-text-dimmed);
    }
  }

  &__unit {
    font-size: 13px;
    line-height: 1.4;
    color: var(--ui-text-muted);
  }

  &__go {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border: 1px solid var(--ui-border);
    border-radius: 999px;
    color: var(--ui-text-muted);
    transition:
      background-color 140ms ease,
      border-color 140ms ease,
      color 140ms ease,
      transform 140ms ease;
  }

  &:hover &__go,
  &:focus-visible &__go {
    // 黄底上的箭头用深墨色，浅色主题下对比度才够。
    border-color: var(--ui-primary);
    background-color: var(--ui-primary);
    color: #3f2109;
    transform: translateX(2px);
  }
}

@keyframes overview-media-link-pending {
  0%,
  100% {
    opacity: 0.5;
  }

  50% {
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .media-link {
    gap: 12px;
    min-height: 104px;
    padding: 16px 8px;

    &__go {
      width: 28px;
      height: 28px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .media-link,
  .media-link__go {
    transition: none;
  }

  .media-link:hover .media-link__go,
  .media-link:focus-visible .media-link__go {
    transform: none;
  }

  .media-link__pending {
    animation: none;
    opacity: 0.7;
  }
}
</style>
