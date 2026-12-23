<script setup lang="ts">
import type { ActressVo } from '~/api/actress';
import ActressAvatar from './ActressAvatar.vue';

const { row } = defineProps<{ row: ActressVo }>();
</script>

<template>
  <div class="actress-name-cell">
    <ActressAvatar :src="row.avatarUrl" :name="row.name" :size="32" />
    <span class="actress-name-cell__name" :title="row.name">{{ row.name }}</span>
  </div>
</template>

<style scoped lang="scss">
.actress-name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-width: 0;
  height: 100%;

  &__name {
    min-width: 0;
    overflow: hidden;
    color: var(--ui-text-highlighted);
    font-size: 13px;
    font-weight: 500;
    line-height: 1.5;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
</style>
