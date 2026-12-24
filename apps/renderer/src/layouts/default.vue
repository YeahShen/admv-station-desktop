<script setup lang="ts">
import type { OpenCreateMoviePayload } from '@admv-station/shared-types';
import { SEND_EVENT } from '@admv-station/shared-types';
import {
  MOVIE_VIDEO_ACCEPT,
  getVideoMovieErrorMessage,
  validateMovieVideo,
} from '~/api/video-movie';
import VideoMovieFormDrawer from '~/components/manager/video-movie/VideoMovieFormDrawer.vue';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';
import { videoMovieOptionsKey, useVideoMovieOptions } from '~/composables/useVideoMovieOptions';
import { useVideoMovieStore } from '~/stores/videoMovie';
import {
  captureVideoFirstFrame,
  createVideoFrameCoverFile,
  createVideoFrameCoverFromBytes,
} from '~/utils/video-poster';

// 默认布局：主窗口的应用外壳，全局电影抽屉也挂在这里，悬浮窗上传视频可直接唤起。
const toast = useToast();
const movieStore = useVideoMovieStore();
const movieOptions = useVideoMovieOptions();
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
} = movieOptions;
provide(videoMovieOptionsKey, movieOptions);

const createVideoInput = useTemplateRef<HTMLInputElement>('createVideoInput');
let offOpenCreateMovie: (() => void) | undefined;

watch(
  () => movieStore.createPickRequest,
  () => {
    createVideoInput.value?.click();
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

function handleMovieSaved(payload: VideoMovieFormSavedPayload): void {
  toast.add({
    title: payload.mode === 'create' ? '已创建' : '已更新',
    description: payload.title,
    color: 'success',
  });
  movieStore.notifySaved(payload);
}

onMounted(() => {
  if (!window.electronAPI) return;

  offOpenCreateMovie = window.electronAPI.on<OpenCreateMoviePayload>(
    SEND_EVENT.OPEN_CREATE_MOVIE,
    (payload) => {
      if (payload?.filePath) void openCreateFromPath(payload);
    },
  );
});

onUnmounted(() => {
  offOpenCreateMovie?.();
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

    <input
      ref="createVideoInput"
      class="hidden"
      type="file"
      :accept="MOVIE_VIDEO_ACCEPT"
      tabindex="-1"
      aria-hidden="true"
      @change="handleCreateVideoChange"
    />
  </div>
</template>
