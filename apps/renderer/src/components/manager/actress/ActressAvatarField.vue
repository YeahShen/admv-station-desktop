<script setup lang="ts">
import { ACTRESS_AVATAR_ACCEPT, ACTRESS_AVATAR_HINT } from '~/api/actress';
import ActressAvatar from './ActressAvatar.vue';

const {
  previewUrl,
  name,
  hasAvatar,
  disabled = false,
  error = '',
  fileName = '',
} = defineProps<{
  previewUrl: string;
  name: string;
  hasAvatar: boolean;
  disabled?: boolean;
  error?: string;
  fileName?: string;
}>();

const emit = defineEmits<{
  pick: [];
  file: [file: File];
  clear: [];
}>();

const fileInput = ref<HTMLInputElement | null>(null);

function handlePick(): void {
  emit('pick');
  fileInput.value?.click();
}

function handleFileChange(event: Event): void {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const file = input.files?.[0] ?? null;
  // 清空 input，让用户改选同一个文件时仍然触发 change。
  input.value = '';
  if (file) emit('file', file);
}
</script>

<template>
  <div class="actress-avatar-field">
    <div class="actress-avatar-field__panel" :class="{ 'has-error': Boolean(error) }">
      <ActressAvatar :src="previewUrl" :name="name" :size="64" />
      <div class="actress-avatar-field__main">
        <div class="actress-avatar-field__actions">
          <UButton
            label="选择头像"
            icon="solar:upload-minimalistic-outline"
            color="neutral"
            variant="outline"
            size="sm"
            class="actress-avatar-field__choose"
            :disabled="disabled"
            :aria-describedby="error ? 'actress-avatar-error' : undefined"
            @click="handlePick"
          />
          <UButton
            v-if="hasAvatar"
            label="移除"
            icon="solar:trash-bin-minimalistic-outline"
            color="neutral"
            variant="ghost"
            size="sm"
            :disabled="disabled"
            @click="emit('clear')"
          />
        </div>
        <p class="actress-avatar-field__hint">{{ ACTRESS_AVATAR_HINT }}</p>
        <p v-if="fileName" class="actress-avatar-field__file-name" :title="fileName">
          {{ fileName }}
        </p>
      </div>
    </div>
    <input
      ref="fileInput"
      class="actress-avatar-field__file"
      type="file"
      :accept="ACTRESS_AVATAR_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleFileChange"
    />
    <p v-if="error" id="actress-avatar-error" class="actress-avatar-field__error" role="alert">
      {{ error }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.actress-avatar-field {
  position: relative;

  &__panel {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 16px;
    border: 1px solid var(--ui-border);
    border-radius: 12px;
    background-color: color-mix(in srgb, var(--ui-text) 2.5%, transparent);
    transition:
      border-color 140ms ease,
      background-color 140ms ease;

    &:focus-within {
      border-color: color-mix(in srgb, var(--ui-primary) 55%, var(--ui-border));
    }

    &.has-error {
      border-color: color-mix(in srgb, var(--ui-error) 55%, var(--ui-border));
    }
  }

  &__main {
    flex: 1;
    min-width: 0;
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__hint {
    margin: 8px 0 0;
    color: var(--ui-text-dimmed);
    font-size: 11px;
    line-height: 1.5;
  }

  &__file-name {
    margin: 4px 0 0;
    overflow: hidden;
    color: var(--ui-text-muted);
    font-size: 12px;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__file {
    display: none;
  }

  &__error {
    position: absolute;
    inset-inline-start: 2px;
    top: 100%;
    margin-top: 4px;
    color: var(--ui-error);
    font-size: 12px;
    line-height: 18px;
    white-space: nowrap;
  }
}

@media (prefers-reduced-motion: reduce) {
  .actress-avatar-field__panel {
    transition: none;
  }
}
</style>
