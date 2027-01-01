<script setup lang="ts">
defineProps<{
  message: string;
}>();

const emit = defineEmits<{
  retry: [];
}>();
</script>

<template>
  <div class="grid-error-state" role="alert">
    <div class="grid-error-state__content">
      <span class="grid-error-state__icon" aria-hidden="true">
        <NuxtIcon name="solar:danger-triangle-outline" size="20" />
      </span>

      <div class="grid-error-state__copy">
        <strong>加载失败</strong>
        <p>{{ message }}</p>
        <UButton
          color="primary"
          class="av-primary-button"
          icon="solar:refresh-outline"
          label="重试"
          @click="emit('retry')"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.grid-error-state {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: color-mix(in srgb, var(--data-grid-surface) 94%, transparent);
  backdrop-filter: blur(1px);

  &__content {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    max-width: 420px;
    color: var(--ui-text);
    text-align: left;
  }

  &__icon {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--ui-error) 10%, transparent);
    color: var(--ui-error);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-error) 22%, transparent);
  }

  &__copy {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
    min-width: 0;

    strong {
      font-size: 15px;
      font-weight: 600;
      line-height: 1.35;
    }

    p {
      margin: 0 0 4px;
      color: var(--ui-text-muted);
      font-size: 13px;
      line-height: 1.55;
      overflow-wrap: anywhere;
      user-select: text;
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .grid-error-state {
    backdrop-filter: none;
  }
}
</style>
