<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import AvPagination from '~/components/av/AvPagination.vue';
import VideoVlogDeleteModal from '~/components/manager/video-vlog/VideoVlogDeleteModal.vue';
import VideoVlogToolbar from '~/components/manager/video-vlog/VideoVlogToolbar.vue';
import type { VideoVlogFormSavedPayload } from '~/composables/useVideoVlogForm';
import { useVideoVlogDialogs } from '~/composables/useVideoVlogDialogs';
import { useVideoVlogFilters } from '~/composables/useVideoVlogFilters';
import { useVideoVlogList } from '~/composables/useVideoVlogList';
import { videoFormOptionsKey } from '~/composables/useVideoFormOptions';
import { useVideoVlogStore } from '~/stores/videoVlog';
import type { VideoVlogVo } from '~/types/vlog';

useHead({ title: 'Vlog 管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoVlogGrid = defineAsyncComponent(
  () => import('~/components/manager/video-vlog/VideoVlogGrid.vue'),
);

const vlogStore = useVideoVlogStore();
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
} = useVideoVlogList();
const videoOptions = inject(videoFormOptionsKey);
if (!videoOptions) throw new Error('视频表单选项未初始化');
const { actresses, optionsLoading, optionsError, reloadOptions } = videoOptions;

const {
  keyword: draftKeyword,
  actressId: draftActressId,
  status: draftStatus,
  clearDraftFilters,
  toQuery,
} = useVideoVlogFilters();

const {
  deleteOpen,
  deleteTarget,
  deletePending,
  deleteError,
  openDelete,
  confirmDelete,
  focusAfterListUpdate,
} = useVideoVlogDialogs({ onDeleted: reloadAfterDelete });

function requestCreateVlog(): void {
  vlogStore.requestCreate();
}

function editVlog(row: VideoVlogVo): void {
  void vlogStore.openEdit(row);
}

function applyFilters(): void {
  search(toQuery());
}

function resetFilters(): void {
  clearDraftFilters();
  search(toQuery());
}

watch(
  () => vlogStore.savedSequence,
  async () => {
    const payload: VideoVlogFormSavedPayload | null = vlogStore.lastSaved;
    if (!payload) return;

    if (payload.mode === 'create') {
      clearDraftFilters();
      await resetAndReload();
    } else {
      await reload();
    }

    await focusAfterListUpdate();
  },
);
</script>

<template>
  <main class="video-vlog-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        Vlog 管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护 Vlog 资料与封面
      </p>
    </header>

    <VideoVlogToolbar
      v-model:keyword="draftKeyword"
      v-model:actress-id="draftActressId"
      v-model:status="draftStatus"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      :has-filter="hasFilter"
      @search="applyFilters"
      @reset="resetFilters"
      @create="requestCreateVlog"
      @retry-options="reloadOptions"
    />

    <section class="video-vlog-page__card" aria-label="Vlog 列表">
      <div class="video-vlog-page__body">
        <ClientOnly>
          <VideoVlogGrid
            :rows="records"
            :actresses="actresses"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="vlogStore.editLoadingId"
            @edit="editVlog"
            @delete="openDelete"
            @retry="reload"
            @create="requestCreateVlog"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="video-vlog-page__boot" role="status">正在加载 Vlog…</div>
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

    <VideoVlogDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.video-vlog-page {
  --video-vlog-surface: #fff;
  --video-vlog-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--video-vlog-surface);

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
    background-color: var(--video-vlog-surface);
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

.dark .video-vlog-page {
  --video-vlog-surface: #1e1e21;
  --video-vlog-row-hover: rgba(255, 255, 255, 0.055);

  .video-vlog-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
