<script setup lang="ts">
import { getMovieStatusMeta } from '~/utils/movie';

const { status } = defineProps<{ status: string }>();

const meta = computed(() => getMovieStatusMeta(status));
</script>

<template>
  <span class="video-movie-status-cell">
    <UBadge :label="meta.label" :color="meta.color" variant="subtle" size="sm" />
  </span>
</template>

<style scoped lang="scss">
.video-movie-status-cell {
  display: inline-flex;
  align-items: center;
  height: 100%;
}
</style>
