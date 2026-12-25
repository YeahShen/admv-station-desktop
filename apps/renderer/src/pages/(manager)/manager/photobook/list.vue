<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import AvPagination from '~/components/av/AvPagination.vue';
import PhotobookDeleteModal from '~/components/manager/photobook/PhotobookDeleteModal.vue';
import PhotobookFormDrawer from '~/components/manager/photobook/PhotobookFormDrawer.vue';
import PhotobookToolbar from '~/components/manager/photobook/PhotobookToolbar.vue';
import { fetchPhotobookDetail, getPhotobookErrorMessage } from '~/api/photobook';
import type { PhotobookFormSavedPayload } from '~/composables/usePhotobookForm';
import { usePhotobookDialogs } from '~/composables/usePhotobookDialogs';
import { usePhotobookFilters } from '~/composables/usePhotobookFilters';
import { usePhotobookList } from '~/composables/usePhotobookList';
import { videoFormOptionsKey } from '~/composables/useVideoFormOptions';
import type { PhotobookVo } from '~/types/photobook';

useHead({ title: '写真集管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const PhotobookGrid = defineAsyncComponent(
  () => import('~/components/manager/photobook/PhotobookGrid.vue'),
);

const toast = useToast();
const {
  records,
  status,
  errorMessage,
  keyword: appliedKeyword,
  actressId: appliedActressId,
  isFeatured: appliedIsFeatured,
  hasFilter,
  pageNumber,
  pageSize,
  totalRow,
  totalPage,
  search,
  reload,
  reloadAfterDelete,
  resetAndReload,
  syncFromCache,
  goToPage,
  changePageSize,
} = usePhotobookList();

const photobookOptions = inject(videoFormOptionsKey);
if (!photobookOptions) throw new Error('演员选项未初始化');
const { actresses, optionsLoading, optionsError, reloadOptions } = photobookOptions;

const {
  keyword: draftKeyword,
  actressId: draftActressId,
  isFeatured: draftIsFeatured,
  clearDraftFilters,
  toQuery,
} = usePhotobookFilters({
  keyword: appliedKeyword.value,
  actressId: appliedActressId.value,
  isFeatured: appliedIsFeatured.value,
});

const {
  deleteOpen,
  deleteTarget,
  deletePending,
  deleteError,
  openDelete,
  confirmDelete,
  focusAfterListUpdate,
} = usePhotobookDialogs({ onDeleted: reloadAfterDelete });

const editOpen = ref(false);
const editTarget = ref<PhotobookVo | null>(null);
const editLoadingId = ref<string | null>(null);

function openCreate(): void {
  editTarget.value = null;
  editOpen.value = true;
}

async function handleEdit(row: PhotobookVo): Promise<void> {
  if (editLoadingId.value) return;

  editLoadingId.value = row.id;

  try {
    editTarget.value = await fetchPhotobookDetail(row.id);
    editOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getPhotobookErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

function applyFilters(): void {
  search(toQuery());
}

function resetFilters(): void {
  clearDraftFilters();
  search(toQuery());
}

async function handleSaved(payload: PhotobookFormSavedPayload): Promise<void> {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.title,
    color: 'success',
  });

  if (payload.mode === 'create') {
    clearDraftFilters();
    await resetAndReload();
  } else {
    await reload();
  }

  await focusAfterListUpdate();
}

function manageImages(row: PhotobookVo): void {
  void navigateTo({
    path: '/manager/photobook/photoList',
    query: { photobookId: row.id },
  });
}

onActivated(syncFromCache);
</script>

<template>
  <main class="photobook-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        写真集管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护写真集资料与封面
      </p>
    </header>

    <PhotobookToolbar
      v-model:keyword="draftKeyword"
      v-model:actress-id="draftActressId"
      v-model:is-featured="draftIsFeatured"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      :has-filter="hasFilter"
      @search="applyFilters"
      @reset="resetFilters"
      @create="openCreate"
      @retry-options="reloadOptions"
    />

    <section class="photobook-page__card" aria-label="写真集列表">
      <div class="photobook-page__body">
        <ClientOnly>
          <PhotobookGrid
            :rows="records"
            :actresses="actresses"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="editLoadingId"
            @manage-images="manageImages"
            @edit="handleEdit"
            @delete="openDelete"
            @retry="reload"
            @create="openCreate"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="photobook-page__boot" role="status">正在加载写真集…</div>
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

    <PhotobookFormDrawer
      v-model:open="editOpen"
      :target="editTarget"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      @saved="handleSaved"
      @retry-options="reloadOptions"
    />

    <PhotobookDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.photobook-page {
  --photobook-surface: #fff;
  --photobook-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--photobook-surface);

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
    background-color: var(--photobook-surface);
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

.dark .photobook-page {
  --photobook-surface: #1e1e21;
  --photobook-row-hover: rgba(255, 255, 255, 0.055);

  .photobook-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
