<script setup lang="ts">
defineProps<{
  label: string;
  description?: string;
  disabled?: boolean;
}>();

const model = defineModel<boolean>({ required: true });
</script>

<template>
  <USwitch
    v-model="model"
    class="settings-switch-row"
    :label="label"
    :description="description"
    :disabled="disabled"
  />
</template>

<style scoped lang="scss">
.settings-switch-row {
  display: flex;
  flex-direction: row-reverse;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  width: 100%;

  :deep([data-slot='wrapper']) {
    flex: 1;
    min-width: 0;
    margin-inline-start: 0;
  }

  :deep([data-slot='label']) {
    font-size: 14px;
    font-weight: 500;
    line-height: 1.5;
    color: var(--settings-ink);
  }

  :deep([data-slot='description']) {
    margin-top: 2px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
  }
}
</style>
