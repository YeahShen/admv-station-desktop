import type { VideoMovieVo } from '~/types/movie';
import { fetchVideoMovieDetail, getVideoMovieErrorMessage } from '~/api/video-movie';
import type { MovieVideoInitial } from '~/composables/useMovieVideoPicker';
import type { VideoMovieFormSavedPayload } from '~/composables/useVideoMovieForm';

/** 跨页面共享的电影表单抽屉状态与保存通知。 */
export const useVideoMovieStore = defineStore('videoMovieStore', () => {
  const toast = useToast();
  const drawerOpen = ref(false);
  const drawerTarget = ref<VideoMovieVo | null>(null);
  const initialVideo = shallowRef<MovieVideoInitial | null>(null);
  const initialCover = shallowRef<File | null>(null);
  const editLoadingId = ref<string | null>(null);
  const createPickRequest = ref(0);
  const savedSequence = ref(0);
  const lastSaved = ref<VideoMovieFormSavedPayload | null>(null);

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

  async function openEdit(row: VideoMovieVo): Promise<void> {
    if (editLoadingId.value) return;

    editLoadingId.value = row.id;

    try {
      drawerTarget.value = await fetchVideoMovieDetail(row.id);
      initialVideo.value = null;
      initialCover.value = null;
      drawerOpen.value = true;
    } catch (error: unknown) {
      toast.add({
        title: '加载详情失败',
        description: getVideoMovieErrorMessage(error, '请稍后重试'),
        color: 'error',
      });
    } finally {
      editLoadingId.value = null;
    }
  }

  function notifySaved(payload: VideoMovieFormSavedPayload): void {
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
