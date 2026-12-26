<script setup lang="ts">
import type {
  OpenCreateMoviePayload,
  OpenCreateSeriesPayload,
  OpenCreateVlogPayload,
} from '@admv-station/shared-types';
import { SEND_EVENT } from '@admv-station/shared-types';
import {
  MOVIE_VIDEO_ACCEPT,
  getVideoMovieErrorMessage,
  validateMovieVideo,
} from '~/api/video-movie';
import { getVideoSeriesErrorMessage } from '~/api/video-series';
import { getVideoVlogErrorMessage } from '~/api/video-vlog';
import VideoMovieFormDrawer from '~/components/manager/video-movie/VideoMovieFormDrawer.vue';
import VideoSeriesFormDrawer from '~/components/manager/video-series/VideoSeriesFormDrawer.vue';
import VideoVlogFormDrawer from '~/components/manager/video-vlog/VideoVlogFormDrawer.vue';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';
import type { VideoSeriesFormSavedPayload } from '~/composables/useVideoSeriesForm';
import type { VideoVlogFormSavedPayload } from '~/composables/useVideoVlogForm';
import { useVideoFormOptions, videoFormOptionsKey } from '~/composables/useVideoFormOptions';
import { useVideoMovieStore } from '~/stores/videoMovie';
import { useVideoSeriesStore } from '~/stores/videoSeries';
import { useVideoVlogStore } from '~/stores/videoVlog';
import { getSeriesTitleFromVideoFileName } from '~/utils/series';
import {
  captureVideoFirstFrame,
  createVideoFrameCoverFile,
  createVideoFrameCoverFromBytes,
} from '~/utils/video-poster';
import { useVideoConversionStatusStore } from '~/stores/videoConversionStatus';

// 默认布局：主窗口的应用外壳，电影/剧集抽屉挂在这里，悬浮窗上传视频可直接唤起。
const toast = useToast();
const movieStore = useVideoMovieStore();
const seriesStore = useVideoSeriesStore();
const vlogStore = useVideoVlogStore();
const videoOptions = useVideoFormOptions();
const {
  languages,
  countries,
  mosaicTypes,
  publishers,
  tags,
  actresses,
  optionsLoading,
  optionsError,
  reloadOptions,
} = videoOptions;
provide(videoFormOptionsKey, videoOptions);

const createVideoInput = useTemplateRef<HTMLInputElement>('createVideoInput');
const createVlogInput = useTemplateRef<HTMLInputElement>('createVlogInput');
let offOpenCreateMovie: (() => void) | undefined;
let offOpenCreateSeries: (() => void) | undefined;
let offOpenCreateVlog: (() => void) | undefined;

const videoConversionStatusStore = useVideoConversionStatusStore();

onMounted(() => {
  videoConversionStatusStore.listen();
});

watch(
  () => movieStore.createPickRequest,
  () => {
    createVideoInput.value?.click();
  },
  { flush: 'sync' },
);

watch(
  () => vlogStore.createPickRequest,
  () => {
    createVlogInput.value?.click();
  },
  { flush: 'sync' },
);

async function handleCreateVideoChange(event: Event): Promise<void> {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const file = input.files?.[0] ?? null;
  input.value = '';
  if (!file) return;

  const validation = validateMovieVideo(file);
  if (validation) {
    toast.add({ title: '无法新建电影', description: validation, color: 'error' });
    return;
  }

  const frame = await captureVideoFirstFrame(file);
  const coverFile = frame ? createVideoFrameCoverFile(frame) : null;
  movieStore.openCreate({ kind: 'file', file }, coverFile);
}

async function handleCreateVlogChange(event: Event): Promise<void> {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;

  const file = input.files?.[0] ?? null;
  input.value = '';
  if (!file) return;

  const validation = validateMovieVideo(file);
  if (validation) {
    toast.add({ title: '无法新建 Vlog', description: validation, color: 'error' });
    return;
  }

  const frame = await captureVideoFirstFrame(file);
  const coverFile = frame ? createVideoFrameCoverFile(frame) : null;
  vlogStore.openCreate({ kind: 'file', file }, coverFile);
}

async function openCreateFromPath(payload: OpenCreateMoviePayload): Promise<void> {
  try {
    const parsed = await window.electronAPI.parseFilePath(payload.filePath);
    const fileInfo = { name: parsed.base, size: parsed.size, type: '' };
    const validation = validateMovieVideo(fileInfo);
    if (validation) throw new Error(validation);

    const posterBytes = await window.electronAPI
      .takeVideoPoster(payload.filePath)
      .catch(() => null);
    movieStore.openCreate(
      {
        kind: 'path',
        filePath: parsed.path,
        name: parsed.base,
        size: parsed.size,
      },
      createVideoFrameCoverFromBytes(posterBytes),
    );
  } catch (error: unknown) {
    toast.add({
      title: '无法新建电影',
      description: getVideoMovieErrorMessage(error, '视频文件不可用'),
      color: 'error',
    });
  }
}

async function openCreateSeriesFromPath(payload: OpenCreateSeriesPayload): Promise<void> {
  try {
    const parsed = await window.electronAPI.parseFilePath(payload.filePath);
    const fileInfo = { name: parsed.base, size: parsed.size, type: '' };
    const validation = validateMovieVideo(fileInfo);
    if (validation) throw new Error(validation);

    const posterBytes = await window.electronAPI
      .takeVideoPoster(payload.filePath)
      .catch(() => null);
    seriesStore.openCreate({
      title: getSeriesTitleFromVideoFileName(parsed.base),
      coverFile: createVideoFrameCoverFromBytes(posterBytes),
    });
  } catch (error: unknown) {
    toast.add({
      title: '无法新建剧集',
      description: getVideoSeriesErrorMessage(error, '视频文件不可用'),
      color: 'error',
    });
  }
}

async function openCreateVlogFromPath(payload: OpenCreateVlogPayload): Promise<void> {
  try {
    const parsed = await window.electronAPI.parseFilePath(payload.filePath);
    const fileInfo = { name: parsed.base, size: parsed.size, type: '' };
    const validation = validateMovieVideo(fileInfo);
    if (validation) throw new Error(validation);

    const posterBytes = await window.electronAPI
      .takeVideoPoster(payload.filePath)
      .catch(() => null);
    vlogStore.openCreate(
      {
        kind: 'path',
        filePath: parsed.path,
        name: parsed.base,
        size: parsed.size,
      },
      createVideoFrameCoverFromBytes(posterBytes),
    );
  } catch (error: unknown) {
    toast.add({
      title: '无法新建 Vlog',
      description: getVideoVlogErrorMessage(error, '视频文件不可用'),
      color: 'error',
    });
  }
}

function handleMovieSaved(payload: VideoMovieFormSavedPayload): void {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.title,
    color: 'success',
  });
  movieStore.notifySaved(payload);
}

function handleSeriesSaved(payload: VideoSeriesFormSavedPayload): void {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.title,
    color: 'success',
  });
  seriesStore.notifySaved(payload);
}

function handleVlogSaved(payload: VideoVlogFormSavedPayload): void {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.title,
    color: 'success',
  });
  vlogStore.notifySaved(payload);
}

onMounted(() => {
  if (!window.electronAPI) return;

  offOpenCreateMovie = window.electronAPI.on<OpenCreateMoviePayload>(
    SEND_EVENT.OPEN_CREATE_MOVIE,
    (payload) => {
      if (payload?.filePath) void openCreateFromPath(payload);
    },
  );
  offOpenCreateSeries = window.electronAPI.on<OpenCreateSeriesPayload>(
    SEND_EVENT.OPEN_CREATE_SERIES,
    (payload) => {
      if (payload?.filePath) void openCreateSeriesFromPath(payload);
    },
  );
  offOpenCreateVlog = window.electronAPI.on<OpenCreateVlogPayload>(
    SEND_EVENT.OPEN_CREATE_VLOG,
    (payload) => {
      if (payload?.filePath) void openCreateVlogFromPath(payload);
    },
  );
});

onUnmounted(() => {
  offOpenCreateMovie?.();
  offOpenCreateSeries?.();
  offOpenCreateVlog?.();
});
</script>

<template>
  <div class="w-full h-full">
    <layout-navbar />

    <div class="w-full h-[calc(100vh-var(--navbar-height))] flex">
      <layout-sidebar />

      <div class="h-full w-[calc(100vw-var(--sidebar-width))] pr-2 py-2">
        <NuxtPage />
      </div>
    </div>

    <TransmissionDrawer />

    <VideoMovieFormDrawer
      :open="movieStore.drawerOpen"
      :target="movieStore.drawerTarget"
      :initial-video="movieStore.initialVideo"
      :initial-cover="movieStore.initialCover"
      :languages="languages"
      :countries="countries"
      :mosaic-types="mosaicTypes"
      :publishers="publishers"
      :tags="tags"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      @update:open="movieStore.setDrawerOpen"
      @saved="handleMovieSaved"
      @retry-options="reloadOptions"
    />

    <VideoSeriesFormDrawer
      :open="seriesStore.drawerOpen"
      :target="seriesStore.drawerTarget"
      :initial-title="seriesStore.initialTitle"
      :initial-cover="seriesStore.initialCover"
      :languages="languages"
      :countries="countries"
      :mosaic-types="mosaicTypes"
      :publishers="publishers"
      :tags="tags"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      @update:open="seriesStore.setDrawerOpen"
      @saved="handleSeriesSaved"
      @retry-options="reloadOptions"
    />

    <VideoVlogFormDrawer
      :open="vlogStore.drawerOpen"
      :target="vlogStore.drawerTarget"
      :initial-video="vlogStore.initialVideo"
      :initial-cover="vlogStore.initialCover"
      :actresses="actresses"
      :options-loading="optionsLoading"
      :options-error="optionsError"
      @update:open="vlogStore.setDrawerOpen"
      @saved="handleVlogSaved"
      @retry-options="reloadOptions"
    />

    <input
      ref="createVideoInput"
      class="hidden"
      type="file"
      :accept="MOVIE_VIDEO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleCreateVideoChange"
    />

    <input
      ref="createVlogInput"
      class="hidden"
      type="file"
      :accept="MOVIE_VIDEO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleCreateVlogChange"
    />
  </div>
</template>
