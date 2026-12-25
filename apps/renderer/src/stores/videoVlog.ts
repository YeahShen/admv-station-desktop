import type { VideoVlogVo } from '~/types/vlog';
import { fetchVideoVlogDetail, getVideoVlogErrorMessage } from '~/api/video-vlog';
import type { MovieVideoInitial } from '~/composables/useMovieVideoPicker';
import type { VideoVlogFormSavedPayload } from '~/composables/useVideoVlogForm';

/** 跨页面共享的 Vlog 表单抽屉状态与保存通知。 */
export const useVideoVlogStore = defineStore('videoVlogStore', () => {
  const toast = useToast();
  const drawerOpen = ref(false);
  const drawerTarget = ref<VideoVlogVo | null>(null);
  const initialVideo = shallowRef<MovieVideoInitial | null>(null);
  const initialCover = shallowRef<File | null>(null);
  const editLoadingId = ref<string | null>(null);
  const createPickRequest = ref(0);
  const savedSequence = ref(0);
  const lastSaved = ref<VideoVlogFormSavedPayload | null>(null);

  function requestCreate(): void {
    createPickRequest.value += 1;
  }

  function setDrawerOpen(value: boolean): void {
    drawerOpen.value = value;
  }

  function openCreate(video: MovieVideoInitial, cover: File | null = null): void {
    drawerTarget.value = null;
    initialVideo.value = video;
    initialCover.value = cover;
    drawerOpen.value = true;
  }

  async function openEdit(row: VideoVlogVo): Promise<void> {
    if (editLoadingId.value) return;

    editLoadingId.value = row.id;

    try {
      drawerTarget.value = await fetchVideoVlogDetail(row.id);
      initialVideo.value = null;
      initialCover.value = null;
      drawerOpen.value = true;
    } catch (error: unknown) {
      toast.add({
        title: '加载详情失败',
        description: getVideoVlogErrorMessage(error, '请稍后重试'),
        color: 'error',
      });
    } finally {
      editLoadingId.value = null;
    }
  }

  function notifySaved(payload: VideoVlogFormSavedPayload): void {
    lastSaved.value = payload;
    savedSequence.value += 1;
  }

  return {
    drawerOpen,
    drawerTarget,
    initialVideo,
    initialCover,
    editLoadingId,
    createPickRequest,
    savedSequence,
    lastSaved,
    requestCreate,
    setDrawerOpen,
    openCreate,
    openEdit,
    notifySaved,
  };
});
