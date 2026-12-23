<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import type { VideoTagVo } from '~/api/video-tag';
import { deleteVideoTag, fetchVideoTagDetail, getVideoTagErrorMessage } from '~/api/video-tag';
import AvPagination from '~/components/av/AvPagination.vue';
import VideoTagDeleteModal from '~/components/manager/video-tag/VideoTagDeleteModal.vue';
import VideoTagFormDrawer from '~/components/manager/video-tag/VideoTagFormDrawer.vue';
import VideoTagToolbar from '~/components/manager/video-tag/VideoTagToolbar.vue';
import { useVideoTagList } from '~/composables/useVideoTagList';

useHead({ title: '视频标签 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoTagGrid = defineAsyncComponent(
  () => import('~/components/manager/video-tag/VideoTagGrid.vue'),
);

const toast = useToast();
const {
  records,
  status,
  errorMessage,
  hasFilter,
  pageNumber,
  pageSize,
  totalRow,
  totalPage,
  search,
  reload,
  reloadAfterDelete,
  resetAndReload,
  goToPage,
  changePageSize,
} = useVideoTagList();

const searchText = ref('');
const editOpen = ref(false);
const editTarget = ref<VideoTagVo | null>(null);
const editLoadingId = ref<string | null>(null);
const deleteOpen = ref(false);
const deleteTarget = ref<VideoTagVo | null>(null);
const deletePending = ref(false);
const deleteError = ref('');

let overlayTrigger: HTMLElement | null = null;

function rememberOverlayTrigger(): void {
  const activeElement = document.activeElement;
  overlayTrigger = activeElement instanceof HTMLElement ? activeElement : null;
}

function restoreOverlayFocus(): void {
  const trigger = overlayTrigger;
  overlayTrigger = null;
  if (!trigger) return;

  void nextTick(() => {
    if (trigger.isConnected) {
      trigger.focus();
      return;
    }

    document.querySelector<HTMLElement>('.video-tag-toolbar .av-primary-button')?.focus();
  });
}

function focusSearchInput(): void {
  document.querySelector<HTMLElement>('.video-tag-toolbar__search-input input')?.focus();
}

async function focusAfterListUpdate(): Promise<void> {
  await nextTick();
  if (document.activeElement && document.activeElement !== document.body) return;

  focusSearchInput();
}

function applySearch(): void {
  search(searchText.value);
}

function clearSearch(): void {
  searchText.value = '';
  search('');
  void nextTick(focusSearchInput);
}

function openCreate(): void {
  rememberOverlayTrigger();
  editTarget.value = null;
  editOpen.value = true;
}

async function handleEdit(row: VideoTagVo): Promise<void> {
  if (editLoadingId.value) return;

  rememberOverlayTrigger();
  editLoadingId.value = row.id;

  try {
    editTarget.value = await fetchVideoTagDetail(row.id);
    editOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getVideoTagErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

function handleDelete(row: VideoTagVo): void {
  rememberOverlayTrigger();
  deleteTarget.value = row;
  deleteError.value = '';
  deleteOpen.value = true;
}

async function handleSaved(payload: { item: VideoTagVo; mode: 'create' | 'edit' }): Promise<void> {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.item.title,
    color: 'success',
  });

  if (payload.mode === 'create') {
    searchText.value = '';
    await resetAndReload();
  } else {
    await reload();
  }

  await focusAfterListUpdate();
}

async function confirmDelete(): Promise<void> {
  const target = deleteTarget.value;
  if (!target || deletePending.value) return;

  deletePending.value = true;
  deleteError.value = '';

  try {
    await deleteVideoTag(target.id);
    deleteOpen.value = false;
    deleteTarget.value = null;
    toast.add({ title: '已删除', description: target.title, color: 'success' });
    await reloadAfterDelete();
    await focusAfterListUpdate();
  } catch (error: unknown) {
    if (deleteTarget.value?.id === target.id) {
      deleteError.value = getVideoTagErrorMessage(error, '删除失败，请稍后重试');
    }
  } finally {
    deletePending.value = false;
  }
}

watch(deleteOpen, (isOpen) => {
  if (isOpen) return;
  deleteError.value = '';
  deleteTarget.value = null;
  restoreOverlayFocus();
});

watch(editOpen, (isOpen) => {
  if (!isOpen) restoreOverlayFocus();
});
</script>

<template>
  <main class="video-tag-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        视频标签
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护标签内容与排序
      </p>
    </header>

    <VideoTagToolbar
      v-model:search-text="searchText"
      @search="applySearch"
      @clear="clearSearch"
      @create="openCreate"
    />

    <section class="video-tag-page__card" aria-label="视频标签列表">
      <div class="video-tag-page__body">
        <ClientOnly>
          <VideoTagGrid
            :rows="records"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="editLoadingId"
            @edit="handleEdit"
            @delete="handleDelete"
            @retry="reload"
            @create="openCreate"
            @clear-filter="clearSearch"
          />
          <template #fallback>
            <div class="video-tag-page__boot" role="status">正在加载视频标签…</div>
          </template>
        </ClientOnly>
      </div>

      <AvPagination
        :page="pageNumber"
        :page-size="pageSize"
        :total-row="totalRow"
        :total-page="totalPage"
        :disabled="status === 'loading'"
        @update:page="goToPage"
        @update:page-size="changePageSize"
      />
    </section>

    <VideoTagFormDrawer v-model:open="editOpen" :target="editTarget" @saved="handleSaved" />

    <VideoTagDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.video-tag-page {
  --video-tag-surface: #fff;
  --video-tag-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--video-tag-surface);

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  height: calc(100vh - var(--navbar-height) - 16px);
  padding: 16px;
  color: var(--ui-text);

  &__card {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
    border: 1px solid var(--ui-border);
    border-radius: 14px;
    background-color: var(--video-tag-surface);
    box-shadow:
      0 1px 2px rgba(24, 24, 27, 0.04),
      0 18px 40px -32px rgba(24, 24, 27, 0.35);
  }

  &__body {
    position: relative;
    flex: 1;
    min-height: 0;
  }

  &__boot {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--ui-text-muted);
    font-size: 12px;
  }
}

.dark .video-tag-page {
  --video-tag-surface: #1e1e21;
  --video-tag-row-hover: rgba(255, 255, 255, 0.055);

  .video-tag-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
