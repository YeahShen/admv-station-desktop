<script setup lang="ts">
const {
  page,
  pageSize,
  totalRow,
  totalPage,
  disabled = false,
} = defineProps<{
  page: number;
  pageSize: number;
  totalRow: number;
  totalPage: number;
  disabled?: boolean;
}>();

const emit = defineEmits<{
  'update:page': [page: number];
  'update:pageSize': [pageSize: number];
}>();

const PAGE_SIZE_OPTIONS = [
  { label: '10 条/页', value: 10 },
  { label: '20 条/页', value: 20 },
  { label: '50 条/页', value: 50 },
];

type PageItem = { key: string; kind: 'page'; page: number } | { key: string; kind: 'gap' };

const totalPages = computed(() => Math.max(1, totalPage));

const canGoPrevious = computed(() => !disabled && page > 1);
const canGoNext = computed(() => !disabled && page < totalPages.value);

const pageItems = computed<PageItem[]>(() => {
  const total = totalPages.value;
  const current = Math.min(Math.max(1, page), total);
  const visiblePages = new Set<number>([1, total]);

  if (total <= 7) {
    for (let value = 1; value <= total; value += 1) visiblePages.add(value);
  } else {
    visiblePages.add(current);
    if (current > 1) visiblePages.add(current - 1);
    if (current < total) visiblePages.add(current + 1);
  }

  const sortedPages = [...visiblePages].sort((left, right) => left - right);
  const items: PageItem[] = [];
  let previousPage = 0;

  for (const value of sortedPages) {
    if (value - previousPage > 1) {
      items.push({ key: `gap-${previousPage}`, kind: 'gap' });
    }

    items.push({ key: `page-${value}`, kind: 'page', page: value });
    previousPage = value;
  }

  return items;
});

function goToPage(nextPage: number): void {
  if (disabled) return;
  emit('update:page', Math.min(Math.max(1, nextPage), totalPages.value));
}

function handlePageSizeChange(value: unknown): void {
  if (typeof value !== 'number') return;

  const isSupported = PAGE_SIZE_OPTIONS.some((option) => option.value === value);
  if (!isSupported || value === pageSize) return;

  emit('update:pageSize', value);
}
</script>

<template>
  <footer class="video-mosaic-type-pagination">
    <span class="video-mosaic-type-pagination__total" role="status" aria-live="polite">
      共 {{ totalRow }} 条
    </span>

    <div class="video-mosaic-type-pagination__controls">
      <USelect
        :model-value="pageSize"
        :items="PAGE_SIZE_OPTIONS"
        :disabled="disabled"
        aria-label="每页条数"
        size="sm"
        class="video-mosaic-type-pagination__size"
        @update:model-value="handlePageSizeChange"
      />

      <nav class="video-mosaic-type-pagination__nav" aria-label="分页">
        <button
          type="button"
          class="video-mosaic-type-pagination__arrow"
          aria-label="上一页"
          :disabled="!canGoPrevious"
          @click="goToPage(page - 1)"
        >
          <NuxtIcon name="solar:alt-arrow-left-outline" :size="14" aria-hidden="true" />
        </button>

        <template v-for="item in pageItems" :key="item.key">
          <span
            v-if="item.kind === 'gap'"
            class="video-mosaic-type-pagination__gap"
            aria-hidden="true"
          >
            …
          </span>
          <button
            v-else
            type="button"
            class="video-mosaic-type-pagination__page"
            :class="{ 'is-current': item.page === page }"
            :aria-label="`第 ${item.page} 页`"
            :aria-current="item.page === page ? 'page' : undefined"
            :disabled="disabled"
            @click="goToPage(item.page)"
          >
            {{ item.page }}
          </button>
        </template>

        <button
          type="button"
          class="video-mosaic-type-pagination__arrow"
          aria-label="下一页"
          :disabled="!canGoNext"
          @click="goToPage(page + 1)"
        >
          <NuxtIcon name="solar:alt-arrow-right-outline" :size="14" aria-hidden="true" />
        </button>
      </nav>
    </div>
  </footer>
</template>

<style scoped lang="scss">
.video-mosaic-type-pagination {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 48px;
  padding: 0 16px;
  border-top: 1px solid var(--ui-border);
  background-color: color-mix(in srgb, var(--ui-text) 2%, var(--video-mosaic-type-surface));
  color: var(--ui-text-muted);
  font-size: 12px;

  &__total {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  &__controls {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }

  &__size {
    width: 104px;
    flex: none;
  }

  &__nav {
    display: flex;
    align-items: center;
    gap: 4px;
  }

  &__page,
  &__arrow {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    padding: 0;
    border: 0;
    border-radius: 7px;
    background-color: transparent;
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    cursor: pointer;
    transition:
      background-color 140ms ease,
      color 140ms ease;

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-text) 6%, transparent);
      color: var(--ui-text-highlighted);
    }

    &:focus-visible {
      outline: 2px solid color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
      outline-offset: 1px;
    }

    &:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }
  }

  &__page.is-current {
    background-color: color-mix(in srgb, var(--ui-primary) 18%, transparent);
    color: var(--ui-text-highlighted);
    font-weight: 500;
  }

  &__gap {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 26px;
    color: var(--ui-text-dimmed);
    font-size: 12px;
    line-height: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .video-mosaic-type-pagination__page,
  .video-mosaic-type-pagination__arrow {
    transition: none;
  }
}
</style>
