<script setup lang="ts">
import type { DataGridMode } from '~/types/data-grid';

defineProps<{
  mode: DataGridMode;
  selectedCount: number;
  isRefreshing: boolean;
}>();

const emit = defineEmits<{
  showColumns: [];
  exportCsv: [];
  exportExcel: [];
  refresh: [];
  clearCache: [];
}>();
</script>

<template>
  <div class="grid-toolbar">
    <div class="grid-toolbar__status" role="status" aria-live="polite">
      <span v-if="selectedCount > 0" class="grid-toolbar__state grid-toolbar__state--selection">
        <span class="grid-toolbar__dot" aria-hidden="true"></span>
        已选 {{ selectedCount }} 项
      </span>
      <span v-else-if="isRefreshing" class="grid-toolbar__state">
        <span class="grid-toolbar__spinner" aria-hidden="true"></span>
        正在刷新…
      </span>
    </div>

    <div class="grid-toolbar__actions" role="group" aria-label="表格操作">
      <span class="grid-toolbar__cluster">
        <UButton
          color="neutral"
          variant="ghost"
          icon="solar:columns-3-outline"
          label="列设置"
          @click="emit('showColumns')"
        />
      </span>

      <span class="grid-toolbar__cluster">
        <template v-if="mode === 'client'">
          <UButton
            color="neutral"
            variant="ghost"
            icon="solar:download-square-outline"
            label="导出 CSV"
            @click="emit('exportCsv')"
          />
          <UButton
            color="neutral"
            variant="ghost"
            icon="solar:file-spreadsheet-outline"
            label="导出 Excel"
            @click="emit('exportExcel')"
          />
        </template>

        <template v-else>
          <UButton
            color="neutral"
            variant="ghost"
            icon="solar:refresh-outline"
            label="刷新"
            @click="emit('refresh')"
          />
          <UButton
            color="neutral"
            variant="ghost"
            icon="solar:trash-bin-trash-outline"
            label="清除缓存"
            @click="emit('clearCache')"
          />
        </template>
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.grid-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 48px;
  padding: 8px 12px;
  border-bottom: 1px solid color-mix(in srgb, var(--ui-border) 82%, var(--ui-primary));
  background-color: color-mix(in srgb, var(--ui-primary) 4%, var(--data-grid-surface));

  &__status {
    display: flex;
    align-items: center;
    min-width: 0;
    min-height: 24px;
    color: var(--ui-text-muted);
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    line-height: 1.4;
    white-space: nowrap;
  }

  &__state {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 8px;
    border-radius: 999px;
    color: var(--ui-text);
    font-weight: 500;

    &--selection {
      color: var(--ui-text-highlighted);
      background: color-mix(in srgb, var(--ui-primary) 15%, transparent);
      box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 32%, transparent);
    }
  }

  &__dot {
    flex: none;
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ui-primary) 72%, var(--ui-text-highlighted));
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--ui-primary) 16%, transparent);
  }

  &__spinner {
    flex: none;
    width: 11px;
    height: 11px;
    border: 1.5px solid color-mix(in srgb, var(--ui-text-muted) 35%, transparent);
    border-top-color: var(--ui-primary);
    border-radius: 50%;
    animation: grid-toolbar-spin 0.8s linear infinite;
  }

  &__actions {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    min-width: 0;
  }

  &__cluster {
    display: inline-flex;
    align-items: center;
    gap: 4px;

    & + & {
      margin-left: 4px;
      padding-left: 8px;
      border-left: 1px solid color-mix(in srgb, var(--ui-text) 10%, transparent);
    }
  }
}

@keyframes grid-toolbar-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 720px) {
  .grid-toolbar {
    flex-direction: column;
    align-items: stretch;
    gap: 4px;

    &__actions {
      justify-content: flex-start;
    }

    &__cluster + &__cluster {
      margin-left: 0;
      padding-left: 0;
      border-left: 0;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .grid-toolbar__spinner {
    animation: none;
  }
}
</style>
