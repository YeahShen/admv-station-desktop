<script setup lang="ts">
definePageMeta({
  layout: 'empty',
});

const open1 = ref(false);
</script>

<template>
  <div>
    <UButton @click="open1 = true">video tag</UButton>

    <FormModifyVideoTag v-model:open="open1" />
  </div>
</template>

<style lang="scss"></style>
