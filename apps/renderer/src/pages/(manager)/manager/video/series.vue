<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import AvPagination from '~/components/av/AvPagination.vue';
import VideoSeriesDeleteModal from '~/components/manager/video-series/VideoSeriesDeleteModal.vue';
import VideoSeriesToolbar from '~/components/manager/video-series/VideoSeriesToolbar.vue';
import type { VideoSeriesFormSavedPayload } from '~/composables/useVideoSeriesForm';
import { useVideoSeriesDialogs } from '~/composables/useVideoSeriesDialogs';
import { useVideoSeriesFilters } from '~/composables/useVideoSeriesFilters';
import { useVideoSeriesList } from '~/composables/useVideoSeriesList';
import { videoFormOptionsKey } from '~/composables/useVideoFormOptions';
import { useVideoSeriesStore } from '~/stores/videoSeries';
import type { VideoSeriesVo } from '~/types/series';

useHead({ title: '剧集管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoSeriesGrid = defineAsyncComponent(
  () => import('~/components/manager/video-series/VideoSeriesGrid.vue'),
);

const seriesStore = useVideoSeriesStore();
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
} = useVideoSeriesList();
const seriesOptions = inject(videoFormOptionsKey);
if (!seriesOptions) throw new Error('剧集表单选项未初始化');
const {
  languages,
  countries,
  mosaicTypes,
  publishers,
  optionsLoading,
  optionsError,
  reloadOptions,
} = seriesOptions;

const {
  keyword: draftKeyword,
  languageId: draftLanguageId,
  countryId: draftCountryId,
  mosaicTypeId: draftMosaicTypeId,
  publisherId: draftPublisherId,
  clearDraftFilters,
  toQuery,
} = useVideoSeriesFilters();

const {
  deleteOpen,
  deleteTarget,
  deletePending,
  deleteError,
  openDelete,
  confirmDelete,
  focusAfterListUpdate,
} = useVideoSeriesDialogs({ onDeleted: reloadAfterDelete });

function requestCreateSeries(): void {
  seriesStore.requestCreate();
}

function editSeries(row: VideoSeriesVo): void {
  void seriesStore.openEdit(row);
}

function openEpisodes(row: VideoSeriesVo): void {
  void navigateTo({
    path: '/manager/video/seriesEpisode',
    query: { seriesId: row.id },
  });
}

function applyFilters(): void {
  search(toQuery());
}

function resetFilters(): void {
  clearDraftFilters();
  search(toQuery());
}

watch(
  () => seriesStore.savedSequence,
  async () => {
    const payload: VideoSeriesFormSavedPayload | null = seriesStore.lastSaved;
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
  <main class="video-series-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        剧集管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护剧集资料与分类
      </p>
    </header>

    <VideoSeriesToolbar
      v-model:keyword="draftKeyword"
      v-model:language-id="draftLanguageId"
      v-model:country-id="draftCountryId"
      v-model:mosaic-type-id="draftMosaicTypeId"
      v-model:publisher-id="draftPublisherId"
      :languages="languages"
      :countries="countries"
      :mosaic-types="mosaicTypes"
      :publishers="publishers"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      :has-filter="hasFilter"
      @search="applyFilters"
      @reset="resetFilters"
      @create="requestCreateSeries"
      @retry-options="reloadOptions"
    />

    <section class="video-series-page__card" aria-label="剧集列表">
      <div class="video-series-page__body">
        <ClientOnly>
          <VideoSeriesGrid
            :rows="records"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="seriesStore.editLoadingId"
            @view-episodes="openEpisodes"
            @edit="editSeries"
            @delete="openDelete"
            @retry="reload"
            @create="requestCreateSeries"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="video-series-page__boot" role="status">正在加载剧集…</div>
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

    <VideoSeriesDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.video-series-page {
  --video-series-surface: #fff;
  --video-series-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--video-series-surface);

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
    background-color: var(--video-series-surface);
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

.dark .video-series-page {
  --video-series-surface: #1e1e21;
  --video-series-row-hover: rgba(255, 255, 255, 0.055);

  .video-series-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
