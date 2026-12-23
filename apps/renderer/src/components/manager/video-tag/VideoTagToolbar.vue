<script setup lang="ts">
const searchText = defineModel<string>('searchText', { required: true });

const emit = defineEmits<{
  search: [];
  clear: [];
  create: [];
}>();

const KEYWORD_MAX_LENGTH = 255;

const inputUi = { base: 'text-[13px] rounded-lg' };

function clearSearch(): void {
  searchText.value = '';
  emit('clear');
}
</script>

<template>
  <div class="video-tag-toolbar">
    <form
      class="video-tag-toolbar__search"
      role="search"
      aria-label="搜索视频标签"
      @submit.prevent="emit('search')"
    >
      <UInput
        v-model="searchText"
        class="video-tag-toolbar__search-input"
        icon="solar:magnifier-outline"
        placeholder="搜索标签名称"
        aria-label="搜索标签名称"
        :maxlength="KEYWORD_MAX_LENGTH"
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
            class="video-tag-toolbar__search-clear"
            aria-label="清空搜索"
            @click="clearSearch"
          />
        </template>
      </UInput>
      <UButton label="查询" type="submit" color="neutral" variant="outline" size="md" />
    </form>

    <div class="video-tag-toolbar__spacer" />

    <UButton
      label="新建标签"
      icon="solar:add-circle-outline"
      size="md"
      class="av-primary-button"
      @click="emit('create')"
    />
  </div>
</template>

<style scoped lang="scss">
.video-tag-toolbar {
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
    width: 20px;
    height: 20px;
    padding: 0;
    border-radius: 999px;
  }

  &__spacer {
    flex: 1;
    min-width: 0;
  }
}
</style>
