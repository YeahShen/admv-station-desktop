<script setup lang="ts">
const searchText = defineModel<string>('searchText', { required: true });

const emit = defineEmits<{
  search: [];
  clear: [];
  create: [];
}>();

const inputUi = { base: 'text-[13px] rounded-lg' };

function clearSearch(): void {
  searchText.value = '';
  emit('clear');
}
</script>

<template>
  <div class="video-mosaic-type-toolbar">
    <form
      class="video-mosaic-type-toolbar__search"
      role="search"
      aria-label="搜索马赛克类型"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="searchText"
        class="video-mosaic-type-toolbar__search-input"
        icon="solar:magnifier-outline"
        placeholder="搜索类型名称"
        aria-label="搜索类型名称"
        size="md"
        :ui="inputUi"
      >
        <template v-if="searchText" #trailing>
          <UButton
            icon="solar:close-circle-outline"
            color="neutral"
            variant="ghost"
            size="xs"
            square
            class="video-mosaic-type-toolbar__search-clear"
            aria-label="清空搜索"
            @click="clearSearch"
          />
        </template>
      </UInput>
      <UButton label="查询" type="submit" color="neutral" variant="outline" size="md" />
    </form>

    <div class="video-mosaic-type-toolbar__spacer" />

    <UButton
      label="新建类型"
      icon="solar:add-circle-outline"
      size="md"
      class="av-primary-button"
      @click="emit('create')"
    />
  </div>
</template>

<style scoped lang="scss">
.video-mosaic-type-toolbar {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;

  &__search {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  &__search-input {
    width: 248px;
  }

  &__search-clear {
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border-radius: 999px;
  }

  &__spacer {
    flex: 1;
    min-width: 0;
  }
}
</style>
