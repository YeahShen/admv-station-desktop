<script setup lang="ts">
import ManagerOverviewMediaLink from '~/components/manager/overview/ManagerOverviewMediaLink.vue';
import type { ManagerOverviewCounts, ManagerOverviewEntry } from '~/types/managerOverview';
import { formatManagerOverviewCount, toManagerOverviewItem } from '~/utils/managerOverview';

const props = defineProps<{
  overview: ManagerOverviewCounts;
}>();

const mediaEntries: readonly ManagerOverviewEntry[] = [
  {
    key: 'movie',
    label: '电影',
    to: '/manager/video/movie',
    unit: '部',
    icon: 'solar:reel-2-broken',
  },
  {
    key: 'series',
    label: '剧集',
    to: '/manager/video/series',
    unit: '部',
    icon: 'solar:playlist-minimalistic-broken',
  },
  {
    key: 'vlog',
    label: 'Vlog',
    to: '/manager/video/vlog',
    unit: '条',
    icon: 'solar:chat-round-video-broken',
  },
];

const mediaItems = computed(() =>
  mediaEntries.map((entry) => toManagerOverviewItem(entry, props.overview[entry.key])),
);

const mediaTotalPending = computed(() => mediaItems.value.some((item) => item.pending));

const mediaTotal = computed<number | null>(() => {
  if (mediaItems.value.some((item) => item.count === null)) return null;
  return mediaItems.value.reduce((total, item) => total + (item.count ?? 0), 0);
});

const mediaTotalText = computed(() =>
  mediaTotal.value === null ? '—' : formatManagerOverviewCount(mediaTotal.value),
);
</script>

<template>
  <section class="overview-media" aria-labelledby="overview-media-title">
    <h3 id="overview-media-title" class="overview-media__title">
      <span>影像</span>
      <span class="overview-media__rule" aria-hidden="true" />
      <span class="overview-media__meta">
        <span v-if="mediaTotalPending" class="overview-media__pending" aria-hidden="true" />
        <template v-else>共 {{ mediaTotalText }} 项</template>
      </span>
    </h3>

    <ul class="overview-media__list">
      <li v-for="item in mediaItems" :key="item.key" class="overview-media__item">
        <ManagerOverviewMediaLink :item="item" />
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
.overview-media {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 28px 32px 32px;

  &__title {
    display: flex;
    flex: none;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 0;
    font-size: 12px;
    font-weight: 500;
    line-height: 1.5;
    color: color-mix(in srgb, var(--ui-text-muted) 65%, var(--ui-text-highlighted));
  }

  &__rule {
    flex: 1;
    height: 1px;
    background-color: var(--ui-border);
  }

  &__meta {
    display: inline-flex;
    flex: none;
    align-items: center;
    min-height: 16px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__pending {
    display: inline-block;
    width: 44px;
    height: 12px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-text) 12%, transparent);
    animation: overview-media-pending 1600ms ease-in-out infinite;
  }

  &__list {
    display: flex;
    flex: 1;
    flex-direction: column;
    margin: 12px -12px 0;
    padding: 0;
    list-style: none;
  }

  &__item {
    display: flex;
    flex: 1 1 0;

    & + & {
      border-top: 1px solid var(--ui-border);
    }
  }
}

@keyframes overview-media-pending {
  0%,
  100% {
    opacity: 0.5;
  }

  50% {
    opacity: 1;
  }
}

@media (max-width: 640px) {
  .overview-media {
    padding: 20px 16px;

    &__list {
      margin-right: -8px;
      margin-left: -8px;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .overview-media__pending {
    animation: none;
    opacity: 0.7;
  }
}
</style>
