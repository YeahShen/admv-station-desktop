<script setup lang="ts">
const {
  src = '',
  name,
  size = 32,
} = defineProps<{
  src?: string;
  name: string;
  size?: number;
}>();

const failed = ref(false);
const showImage = computed(() => Boolean(src) && !failed.value);
const initial = computed(() => Array.from(name.trim())[0]?.toUpperCase() ?? '?');
const avatarStyle = computed(() => ({
  width: `${size}px`,
  height: `${size}px`,
  fontSize: `${Math.max(11, Math.round(size * 0.42))}px`,
}));

watch(
  () => src,
  () => {
    failed.value = false;
  },
);
</script>

<template>
  <span
    class="actress-avatar"
    :class="{ 'is-image': showImage }"
    :style="avatarStyle"
    aria-hidden="true"
  >
    <img
      v-if="showImage"
      class="actress-avatar__image"
      :src="src"
      alt=""
      loading="lazy"
      decoding="async"
      draggable="false"
      @error="failed = true"
    />
    <template v-else>{{ initial }}</template>
  </span>
</template>

<style scoped lang="scss">
.actress-avatar {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 10px;
  background-color: color-mix(in srgb, var(--ui-primary) 14%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 38%, transparent);
  color: color-mix(in srgb, var(--ui-primary) 60%, var(--ui-text-highlighted));
  font-weight: 600;
  line-height: 1;
  user-select: none;

  &.is-image {
    background-color: var(--ui-bg-muted);
    box-shadow: inset 0 0 0 1px var(--ui-border);
  }

  &__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}
</style>
