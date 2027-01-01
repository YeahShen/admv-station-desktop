<script setup lang="ts" generic="TData">
import type { DataGridEmits, DataGridProps } from '~/types/data-grid';
import { DATA_GRID_DEFAULTS } from '~/utils/data-grid/gridDefaults';
import DataGridSurface from './DataGridSurface.client.vue';

const props = withDefaults(defineProps<DataGridProps<TData>>(), {
  mode: DATA_GRID_DEFAULTS.mode,
  pagination: DATA_GRID_DEFAULTS.pagination,
  pageSize: DATA_GRID_DEFAULTS.pageSize,
  pageSizeOptions: () => [...DATA_GRID_DEFAULTS.pageSizeOptions],
  ariaLabel: DATA_GRID_DEFAULTS.ariaLabel,
  exportFileName: DATA_GRID_DEFAULTS.exportFileName,
  toolbar: DATA_GRID_DEFAULTS.toolbar,
});
const emit = defineEmits<DataGridEmits<TData>>();
</script>

<template>
  <div class="data-grid-host">
    <ClientOnly>
      <DataGridSurface
        :key="props.mode"
        v-bind="props"
        @row-clicked="emit('rowClicked', $event)"
        @selection-changed="emit('selectionChanged', $event)"
        @grid-ready="emit('gridReady', $event)"
      />

      <template #fallback>
        <div class="data-grid-fallback" role="status" aria-live="polite" aria-busy="true">
          <span class="sr-only">正在加载表格…</span>

          <div class="data-grid-fallback__toolbar" aria-hidden="true">
            <span class="data-grid-fallback__action data-grid-fallback__action--state"></span>
            <span class="data-grid-fallback__actions">
              <span v-for="action in 3" :key="action" class="data-grid-fallback__action"></span>
            </span>
          </div>

          <div class="data-grid-fallback__head" aria-hidden="true">
            <span class="data-grid-fallback__check"></span>
            <span v-for="cell in 4" :key="cell" class="data-grid-fallback__bar"></span>
          </div>

          <div v-for="row in 6" :key="row" class="data-grid-fallback__row" aria-hidden="true">
            <span class="data-grid-fallback__check"></span>
            <span v-for="cell in 4" :key="cell" class="data-grid-fallback__bar"></span>
          </div>
        </div>
      </template>
    </ClientOnly>
  </div>
</template>

<style scoped lang="scss">
.data-grid-host {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.data-grid-fallback {
  display: flex;
  flex: 1;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 320px;
  overflow: hidden;
  border: 1px solid var(--ui-border);
  border-radius: 14px;
  background: var(--data-grid-surface);
  box-shadow:
    0 1px 2px rgba(24, 24, 27, 0.04),
    0 18px 40px -32px rgba(24, 24, 27, 0.35);

  :global(.dark) & {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }

  &__toolbar {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    min-height: 48px;
    padding: 8px 12px;
    border-bottom: 1px solid color-mix(in srgb, var(--ui-border) 82%, var(--ui-primary));
    background: color-mix(in srgb, var(--ui-primary) 4%, var(--data-grid-surface));
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  &__action {
    display: block;
    width: 64px;
    height: 20px;
    border-radius: 6px;
    background: color-mix(in srgb, var(--ui-text) 7%, transparent);
    animation: data-grid-loading 1.6s ease-in-out infinite;

    &--state {
      width: 88px;
      height: 8px;
      border-radius: 999px;
    }
  }

  &__head,
  &__row {
    display: grid;
    flex: none;
    grid-template-columns: 14px minmax(64px, 2.2fr) repeat(3, minmax(40px, 1fr));
    align-items: center;
    column-gap: 16px;
    padding: 0 12px;
  }

  &__head {
    height: 36px;
    border-bottom: 1px solid var(--ui-border);
    background: color-mix(in srgb, var(--ui-primary) 4%, var(--data-grid-surface));

    .data-grid-fallback__bar {
      height: 6px;
    }
  }

  &__row {
    height: 46px;
    border-top: 1px solid var(--ui-border);

    .data-grid-fallback__bar:nth-child(2) {
      width: 76%;
    }

    .data-grid-fallback__bar:nth-child(3) {
      width: 48%;
    }

    .data-grid-fallback__bar:nth-child(4) {
      width: 54%;
    }

    .data-grid-fallback__bar:nth-child(5) {
      width: 42%;
    }
  }

  &__bar {
    display: block;
    height: 8px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ui-text) 9%, transparent);
    animation: data-grid-loading 1.6s ease-in-out infinite;
  }

  &__check {
    display: block;
    width: 12px;
    height: 12px;
    border-radius: 3px;
    background: color-mix(in srgb, var(--ui-text) 7%, transparent);
    animation: data-grid-loading 1.6s ease-in-out infinite;
  }
}

@keyframes data-grid-loading {
  0%,
  100% {
    opacity: 0.45;
  }

  50% {
    opacity: 1;
  }
}

@media (prefers-reduced-motion: reduce) {
  .data-grid-fallback__action,
  .data-grid-fallback__bar,
  .data-grid-fallback__check {
    animation: none;
  }
}
</style>
