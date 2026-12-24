<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import AvPagination from '~/components/av/AvPagination.vue';
import VideoMovieDeleteModal from '~/components/manager/video-movie/VideoMovieDeleteModal.vue';
import VideoMovieToolbar from '~/components/manager/video-movie/VideoMovieToolbar.vue';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';
import { useVideoMovieDialogs } from '~/composables/useVideoMovieDialogs';
import { useVideoMovieFilters } from '~/composables/useVideoMovieFilters';
import { useVideoMovieList } from '~/composables/useVideoMovieList';
import { videoMovieOptionsKey } from '~/composables/useVideoMovieOptions';
import { useVideoMovieStore } from '~/stores/videoMovie';
import type { VideoMovieVo } from '~/types/movie';

useHead({ title: '电影管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoMovieGrid = defineAsyncComponent(
  () => import('~/components/manager/video-movie/VideoMovieGrid.vue'),
);

const movieStore = useVideoMovieStore();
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
} = useVideoMovieList();
const movieOptions = inject(videoMovieOptionsKey);
if (!movieOptions) throw new Error('电影表单选项未初始化');
const {
  languages,
  countries,
  mosaicTypes,
  publishers,
  optionsLoading,
  optionsError,
  reloadOptions,
} = movieOptions;

const {
  keyword: draftKeyword,
  languageId: draftLanguageId,
  countryId: draftCountryId,
  mosaicTypeId: draftMosaicTypeId,
  publisherId: draftPublisherId,
  status: draftStatus,
  clearDraftFilters,
  toQuery,
} = useVideoMovieFilters();

const {
  deleteOpen,
  deleteTarget,
  deletePending,
  deleteError,
  openDelete,
  confirmDelete,
  focusAfterListUpdate,
} = useVideoMovieDialogs({ onDeleted: reloadAfterDelete });

function requestCreateMovie(): void {
  movieStore.requestCreate();
}

function editMovie(row: VideoMovieVo): void {
  void movieStore.openEdit(row);
}

function applyFilters(): void {
  search(toQuery());
}

function resetFilters(): void {
  clearDraftFilters();
  search(toQuery());
}

watch(
  () => movieStore.savedSequence,
  async () => {
    const payload: VideoMovieFormSavedPayload | null = movieStore.lastSaved;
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
  <main class="video-movie-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        电影管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护电影资料与分类
      </p>
    </header>

    <VideoMovieToolbar
      v-model:keyword="draftKeyword"
      v-model:language-id="draftLanguageId"
      v-model:country-id="draftCountryId"
      v-model:mosaic-type-id="draftMosaicTypeId"
      v-model:publisher-id="draftPublisherId"
      v-model:status="draftStatus"
      :languages="languages"
      :countries="countries"
      :mosaic-types="mosaicTypes"
      :publishers="publishers"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      :has-filter="hasFilter"
      @search="applyFilters"
      @reset="resetFilters"
      @create="requestCreateMovie"
      @retry-options="reloadOptions"
    />

    <section class="video-movie-page__card" aria-label="电影列表">
      <div class="video-movie-page__body">
        <ClientOnly>
          <VideoMovieGrid
            :rows="records"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="movieStore.editLoadingId"
            @edit="editMovie"
            @delete="openDelete"
            @retry="reload"
            @create="requestCreateMovie"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="video-movie-page__boot" role="status">正在加载电影…</div>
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

    <VideoMovieDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />
  </main>
</template>

<style scoped lang="scss">
.video-movie-page {
  --video-movie-surface: #fff;
  --video-movie-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--video-movie-surface);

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
    background-color: var(--video-movie-surface);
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

.dark .video-movie-page {
  --video-movie-surface: #1e1e21;
  --video-movie-row-hover: rgba(255, 255, 255, 0.055);

  .video-movie-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
