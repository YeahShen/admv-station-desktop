<script setup lang="ts">
import { defineAsyncComponent } from 'vue';
import AvPagination from '~/components/av/AvPagination.vue';
import VideoEpisodeDeleteModal from '~/components/manager/video-episode/VideoEpisodeDeleteModal.vue';
import VideoEpisodeFormDrawer from '~/components/manager/video-episode/VideoEpisodeFormDrawer.vue';
import VideoEpisodeToolbar from '~/components/manager/video-episode/VideoEpisodeToolbar.vue';
import { fetchVideoEpisodeDetail, getVideoEpisodeErrorMessage } from '~/api/video-episode';
import type { VideoEpisodeFormSavedPayload } from '~/composables/useVideoEpisodeForm';
import { useVideoEpisodeDialogs } from '~/composables/useVideoEpisodeDialogs';
import { useVideoEpisodeFilters } from '~/composables/useVideoEpisodeFilters';
import { useVideoEpisodeList } from '~/composables/useVideoEpisodeList';
import { useVideoSeriesCatalog } from '~/composables/useVideoSeriesCatalog';
import { useVideoSeriesStore } from '~/stores/videoSeries';
import type { VideoEpisodeVo } from '~/types/episode';
import { ALL_EPISODES_SERIES_VALUE } from '~/utils/episode';

useHead({ title: '分集管理 · ADMV STATION' });

// AG Grid 依赖 DOM，在 ClientOnly 内异步加载，避免 Nuxt 预渲染阶段执行浏览器代码。
const VideoEpisodeGrid = defineAsyncComponent(
  () => import('~/components/manager/video-episode/VideoEpisodeGrid.vue'),
);

const toast = useToast();
const route = useRoute();
const initialSeriesId = typeof route.query.seriesId === 'string' ? route.query.seriesId : '';
const seriesStore = useVideoSeriesStore();
const { series, seriesLoading, seriesError, reloadSeries } = useVideoSeriesCatalog();
const {
  records,
  status,
  errorMessage,
  hasFilter,
  seriesId: appliedSeriesId,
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
} = useVideoEpisodeList(initialSeriesId);
const {
  keyword: draftKeyword,
  seriesId: draftSeriesId,
  clearDraftFilters,
  toQuery,
} = useVideoEpisodeFilters(initialSeriesId);
const {
  deleteOpen,
  deleteTarget,
  deletePending,
  deleteError,
  openDelete,
  confirmDelete,
  focusAfterListUpdate,
} = useVideoEpisodeDialogs({ onDeleted: reloadAfterDelete });

const drawerOpen = ref(false);
const drawerTarget = ref<VideoEpisodeVo | null>(null);
const editLoadingId = ref<string | null>(null);
const defaultSeriesId = computed(() => appliedSeriesId.value);

function requestCreateEpisode(): void {
  drawerTarget.value = null;
  drawerOpen.value = true;
}

function requestCreateSeries(): void {
  seriesStore.requestCreate();
}

async function editEpisode(row: VideoEpisodeVo): Promise<void> {
  if (editLoadingId.value) return;

  editLoadingId.value = row.id;

  try {
    drawerTarget.value = await fetchVideoEpisodeDetail(row.id);
    drawerOpen.value = true;
  } catch (error: unknown) {
    toast.add({
      title: '加载详情失败',
      description: getVideoEpisodeErrorMessage(error, '请稍后重试'),
      color: 'error',
    });
  } finally {
    editLoadingId.value = null;
  }
}

async function handleEpisodeSaved(payload: VideoEpisodeFormSavedPayload): Promise<void> {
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

function applyFilters(): void {
  search(toQuery());
}

function resetFilters(): void {
  clearDraftFilters();
  search(toQuery());
}

// 页面被 KeepAlive 缓存后不会重新执行 setup；从剧集列表带新的 seriesId 进入时手动同步筛选。
watch(
  () => route.query.seriesId,
  (value) => {
    if (route.path !== '/manager/video/seriesEpisode') return;

    const nextSeriesId = typeof value === 'string' ? value.trim() : '';
    if (nextSeriesId === appliedSeriesId.value) return;

    draftKeyword.value = '';
    draftSeriesId.value = nextSeriesId || ALL_EPISODES_SERIES_VALUE;
    search({ keyword: '', seriesId: nextSeriesId });
  },
);

// 从本页或悬浮窗新建剧集后，立即刷新分集筛选与表单里的剧集目录。
watch(
  () => seriesStore.savedSequence,
  async () => {
    if (!seriesStore.lastSaved) return;
    await reloadSeries();
  },
);
</script>

<template>
  <main class="video-episode-page">
    <header class="mb-3 flex flex-none items-center gap-2">
      <span class="h-4 w-[3px] flex-none rounded-full bg-primary" aria-hidden="true" />
      <h1 class="m-0 text-[17px] leading-[1.3] font-semibold whitespace-nowrap text-highlighted">
        分集管理
      </h1>
      <p class="m-0 ms-0.5 min-w-0 truncate text-xs leading-[1.6] text-dimmed">
        维护分集资料与所属剧集
      </p>
    </header>

    <VideoEpisodeToolbar
      v-model:keyword="draftKeyword"
      v-model:series-id="draftSeriesId"
      :series="series"
      :series-loading="seriesLoading"
      :series-error="seriesError"
      :has-filter="hasFilter"
      @search="applyFilters"
      @reset="resetFilters"
      @create-episode="requestCreateEpisode"
      @create-series="requestCreateSeries"
      @retry-series="reloadSeries"
    />

    <section class="video-episode-page__card" aria-label="分集列表">
      <div class="video-episode-page__body">
        <ClientOnly>
          <VideoEpisodeGrid
            :rows="records"
            :series="series"
            :status="status"
            :error-message="errorMessage"
            :has-filter="hasFilter"
            :editing-id="editLoadingId"
            @edit="editEpisode"
            @delete="openDelete"
            @retry="reload"
            @create="requestCreateEpisode"
            @clear-filter="resetFilters"
          />
          <template #fallback>
            <div class="video-episode-page__boot" role="status">正在加载分集…</div>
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

    <VideoEpisodeDeleteModal
      v-model:open="deleteOpen"
      :target="deleteTarget"
      :pending="deletePending"
      :error="deleteError"
      @confirm="confirmDelete"
    />

    <VideoEpisodeFormDrawer
      v-model:open="drawerOpen"
      :target="drawerTarget"
      :series="series"
      :series-loading="seriesLoading"
      :series-error="seriesError"
      :default-series-id="defaultSeriesId"
      @saved="handleEpisodeSaved"
      @retry-series="reloadSeries"
    />
  </main>
</template>

<style scoped lang="scss">
.video-episode-page {
  --video-episode-surface: #fff;
  --video-episode-row-hover: rgba(24, 24, 27, 0.035);
  --av-surface: var(--video-episode-surface);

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
    background-color: var(--video-episode-surface);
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

.dark .video-episode-page {
  --video-episode-surface: #1e1e21;
  --video-episode-row-hover: rgba(255, 255, 255, 0.055);

  .video-episode-page__card {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
}
</style>
