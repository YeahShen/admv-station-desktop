<script setup lang="ts">
import type { ManagerOverviewCounts, ManagerOverviewSection } from '~/types/managerOverview';
import { toManagerOverviewItem } from '~/utils/managerOverview';

const props = defineProps<{
  overview: ManagerOverviewCounts;
}>();

const referenceSections: readonly ManagerOverviewSection[] = [
  {
    key: 'creator',
    title: '创作者',
    entries: [
      {
        key: 'actress',
        label: '创作者列表',
        to: '/manager/performer/list',
        unit: '位',
        icon: 'solar:map-arrow-square-broken',
      },
      {
        key: 'actressType',
        label: '分类列表',
        to: '/manager/performer/category',
        unit: '个',
        icon: 'solar:bill-list-broken',
      },
    ],
  },
  {
    key: 'source',
    title: '视频资源',
    entries: [
      {
        key: 'mosaicType',
        label: '马赛克分类列表',
        to: '/manager/videoSource/mosaicType',
        unit: '种',
        icon: 'solar:gallery-circle-broken',
      },
      {
        key: 'publisher',
        label: '发行商列表',
        to: '/manager/videoSource/distributors',
        unit: '家',
        icon: 'solar:file-spreadsheet-broken',
      },
      {
        key: 'tag',
        label: '视频标签',
        to: '/manager/videoSource/tag',
        unit: '个',
        icon: 'solar:tag-broken',
      },
    ],
  },
];

const referenceGroups = computed(() =>
  referenceSections.map((section) => ({
    key: section.key,
    title: section.title,
    items: section.entries.map((entry) => toManagerOverviewItem(entry, props.overview[entry.key])),
  })),
);
</script>

<template>
  <aside class="overview-references" aria-label="资料索引">
    <section
      v-for="group in referenceGroups"
      :key="group.key"
      class="overview-references__group"
      :aria-labelledby="`overview-${group.key}-title`"
    >
      <h3 :id="`overview-${group.key}-title`" class="overview-references__title">
        <span>{{ group.title }}</span>
        <span class="overview-references__rule" aria-hidden="true" />
      </h3>

      <ul class="overview-references__list">
        <li v-for="item in group.items" :key="item.key">
          <NuxtLink :to="item.to" class="ref-link" :aria-label="item.srLabel">
            <NuxtIcon :name="item.icon" :size="18" class="ref-link__icon" aria-hidden="true" />
            <span class="ref-link__label">{{ item.label }}</span>

            <span class="ref-link__figure">
              <span v-if="item.pending" class="ref-link__pending" aria-hidden="true" />
              <template v-else>
                <span class="ref-link__count" :class="{ 'is-empty': item.count === null }">
                  {{ item.displayCount }}
                </span>
                <span v-if="item.count !== null" class="ref-link__unit">{{ item.unit }}</span>
              </template>
            </span>
          </NuxtLink>
        </li>
      </ul>
    </section>
  </aside>
</template>

<style scoped lang="scss">
.overview-references {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 44px;
  min-width: 0;
  padding: 28px;
  border-left: 1px solid color-mix(in srgb, var(--ui-primary) 18%, var(--ui-border));
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--overview-catalog-surface, #fff));

  &__group {
    min-width: 0;
  }

  &__title {
    display: flex;
    flex: none;
    align-items: center;
    gap: 10px;
    margin: 0;
    padding: 0 10px;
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

  &__list {
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }
}

.ref-link {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 46px;
  padding: 0 10px;
  border-radius: 8px;
  color: var(--ui-text-toned);
  font-size: 14px;
  line-height: 1.5;
  text-decoration: none;
  transition:
    background-color 140ms ease,
    color 140ms ease;

  &:hover {
    background-color: color-mix(in srgb, var(--ui-primary) 9%, transparent);
    color: var(--ui-text-highlighted);
  }

  &:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
    outline-offset: 1px;
  }

  &__icon {
    flex: none;
    color: var(--ui-text-muted);
    transition: color 140ms ease;
  }

  &:hover &__icon {
    color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
  }

  &__label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__figure {
    display: inline-flex;
    flex: none;
    align-items: baseline;
    gap: 3px;
    min-height: 14px;
    font-variant-numeric: tabular-nums;
  }

  &__pending {
    display: inline-block;
    width: 26px;
    height: 14px;
    border-radius: 6px;
    background-color: color-mix(in srgb, var(--ui-text) 12%, transparent);
    animation: overview-ref-pending 1600ms ease-in-out infinite;
  }

  &__count {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
    color: var(--ui-text-highlighted);

    &.is-empty {
      color: var(--ui-text-dimmed);
    }
  }

  &__unit {
    font-size: 12px;
    line-height: 1.4;
    color: var(--ui-text-muted);
  }
}

@keyframes overview-ref-pending {
  0%,
  100% {
    opacity: 0.5;
  }

  50% {
    opacity: 1;
  }
}

@media (max-width: 1080px) {
  .overview-references {
    flex-flow: row wrap;
    justify-content: flex-start;
    gap: 24px 40px;
    border-top: 1px solid color-mix(in srgb, var(--ui-primary) 18%, var(--ui-border));
    border-left: 0;

    &__group {
      flex: 1 1 240px;
    }
  }
}

@media (max-width: 640px) {
  .overview-references {
    padding: 20px 16px 24px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ref-link,
  .ref-link__icon {
    transition: none;
  }

  .ref-link__pending {
    animation: none;
    opacity: 0.7;
  }
}
</style>
