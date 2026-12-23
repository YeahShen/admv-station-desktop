<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import type { VideoPublisherVo } from '~/api/video-publisher';
import {
  deleteVideoPublisher,
  fetchVideoPublisherDetail,
  getVideoPublisherErrorMessage,
} from '~/api/video-publisher';
import VideoPublisherDeleteModal from '~/components/manager/video-publisher/VideoPublisherDeleteModal.vue';
import VideoPublisherFormDrawer from '~/components/manager/video-publisher/VideoPublisherFormDrawer.vue';
import VideoPublisherPagination from '~/components/manager/video-publisher/VideoPublisherPagination.vue';
import VideoPublisherToolbar from '~/components/manager/video-publisher/VideoPublisherToolbar.vue';
import type { VideoPublisherFormSavedPayload } from '~/composables/useVideoPublisherForm';
import { useVideoPublisherList } from '~/composables/useVideoPublisherList';

useHead({ title: '视频发行商 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoPublisherGrid = defineAsyncComponent(
  () => import('~/components/manager/video-publisher/VideoPublisherGrid.vue'),
);

const toast = useToast();
const {
  records,
  status,
  errorMessage,
  keyword,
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
} = useVideoPublisherList();

const searchText = ref('');
const editOpen = ref(false);
const editTarget = ref<VideoPublisherVo | null>(null);
const editLoadingId = ref<string | null>(null);
const deleteOpen = ref(false);
const deleteTarget = ref<VideoPublisherVo | null>(null);
const deletePending = ref(false);
const deleteError = ref('');

let overlayTrigger: HTMLElement | null = null;

const hasFilter = computed(() => keyword.value.length > 0);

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

    document.querySelector<HTMLElement>('.video-publisher-toolbar .av-primary-button')?.focus();
  });
}

async function focusAfterListUpdate(): Promise<void> {
  await nextTick();
  if (document.activeElement && document.activeElement !== document.body) return;

  document.querySelector<HTMLElement>('.video-publisher-toolbar__search-input input')?.focus();
}

function applySearch(): void {
  search(searchText.value);
}

function clearSearch(): void {
  searchText.value = '';
  search('');
}

function openCreate(): void {
  rememberOverlayTrigger();
  editTarget.value = null;
  editOpen.value = true;
}

async function handleEdit(row: VideoPublisherVo): Promise<void> {
  if (editLoadingId.value) return;

  rememberOverlayTrigger();
  editLoadingId.value = row.id;

  try {
    editTarget.value = await fetchVideoPublisherDetail(row.id);
    editOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getVideoPublisherErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

function handleDelete(row: VideoPublisherVo): void {
  rememberOverlayTrigger();
  deleteTarget.value = row;
  deleteError.value = '';
  deleteOpen.value = true;
}

async function handleSaved(payload: VideoPublisherFormSavedPayload): Promise<void> {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.item.name,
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
    await deleteVideoPublisher(target.id);
    deleteOpen.value = false;
    deleteTarget.value = null;
    toast.add({ title: '已删除', description: target.name, color: 'success' });
    await reloadAfterDelete();
    await focusAfterListUpdate();
  } catch (error: unknown) {
    if (deleteTarget.value?.id === target.id) {
      deleteError.value = getVideoPublisherErrorMessage(error, '删除失败，请稍后重试');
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
  <main class="video-publisher-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        视频发行商
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">维护影片发行商</p>
    </header>

    <VideoPublisherToolbar
      v-model:search-text="searchText"
      @search="applySearch"
      @clear="clearSearch"
      @create="openCreate"
    />

    <section class="video-publisher-page__card" aria-label="发行商列表">
      <div class="video-publisher-page__body">
        <ClientOnly>
          <VideoPublisherGrid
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
            <div class="video-publisher-page__boot" role="status">正在加载发行商…</div>
          </template>
        </ClientOnly>
      </div>

      <VideoPublisherPagination
        :page="pageNumber"
        :page-size="pageSize"
        :total-row="totalRow"
        :total-page="totalPage"
        :disabled="status === 'loading'"
        @update:page="goToPage"
        @update:page-size="changePageSize"
      />
    </section>

    <VideoPublisherFormDrawer v-model:open="editOpen" :target="editTarget" @saved="handleSaved" />

    <VideoPublisherDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.video-publisher-page {
  --video-publisher-surface: #fff;
  --video-publisher-row-hover: rgba(24, 24, 27, 0.035);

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
    background-color: var(--video-publisher-surface);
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

.dark .video-publisher-page {
  --video-publisher-surface: #1e1e21;
  --video-publisher-row-hover: rgba(255, 255, 255, 0.055);

  .video-publisher-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
