<script setup lang="ts">
defineProps<{
  message: string;
}>();

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div class="settings-error" role="alert">
    <span class="settings-error__icon" aria-hidden="true">
      <UIcon name="solar:danger-triangle-outline" size="24" />
    </span>
    <h2 class="settings-error__title">设置读取失败</h2>
    <p class="settings-error__detail">{{ message }}</p>
    <UButton
      label="重试"
      icon="solar:refresh-outline"
      color="primary"
      size="md"
      class="av-primary-button"
      @click="emit('retry')"
    />
  </div>
</template>

<style scoped lang="scss">
.settings-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 48px 24px;
  border: 1px solid var(--settings-card-border);
  border-radius: 14px;
  background-color: var(--settings-card-surface);
  box-shadow: var(--settings-card-shadow);
  text-align: center;

  &__icon {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    margin-bottom: 4px;
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--ui-error) 10%, transparent);
    color: var(--ui-error);
  }

  &__title {
    margin: 0;
    font-size: 15px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--settings-ink);
  }

  &__detail {
    max-width: 460px;
    margin: 0 0 8px;
    overflow-wrap: anywhere;
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
    user-select: text;
  }
}
</style>
