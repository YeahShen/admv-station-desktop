import type { VideoSeriesVo } from '~/types/series';
import { fetchVideoSeriesDetail, getVideoSeriesErrorMessage } from '~/api/video-series';
import type { VideoSeriesFormSavedPayload } from '~/composables/useVideoSeriesForm';

export interface VideoSeriesCreateDraft {
  title?: string;
  coverFile?: File | null;
}

/** 跨页面共享的剧集表单抽屉状态与保存通知。 */
export const useVideoSeriesStore = defineStore('videoSeriesStore', () => {
  const toast = useToast();
  const drawerOpen = ref(false);
  const drawerTarget = ref<VideoSeriesVo | null>(null);
  const initialTitle = ref('');
  const initialCover = shallowRef<File | null>(null);
  const editLoadingId = ref<string | null>(null);
  const savedSequence = ref(0);
  const lastSaved = ref<VideoSeriesFormSavedPayload | null>(null);

  function requestCreate(): void {
    openCreate();
  }

  function openCreate(draft: VideoSeriesCreateDraft = {}): void {
    drawerTarget.value = null;
    initialTitle.value = draft.title ?? '';
    initialCover.value = draft.coverFile ?? null;
    drawerOpen.value = true;
  }

  function setDrawerOpen(value: boolean): void {
    drawerOpen.value = value;
  }

  async function openEdit(row: VideoSeriesVo): Promise<void> {
    if (editLoadingId.value) return;

    editLoadingId.value = row.id;

    try {
      const detail = await fetchVideoSeriesDetail(row.id);
      drawerTarget.value = detail;
      initialTitle.value = '';
      initialCover.value = null;
      drawerOpen.value = true;
    } catch (error: unknown) {
      toast.add({
        title: '加载详情失败',
        description: getVideoSeriesErrorMessage(error, '请稍后重试'),
        color: 'error',
      });
    } finally {
      editLoadingId.value = null;
    }
  }

  function notifySaved(payload: VideoSeriesFormSavedPayload): void {
    lastSaved.value = payload;
    savedSequence.value += 1;
  }

  return {
    drawerOpen,
    drawerTarget,
    initialTitle,
    initialCover,
    editLoadingId,
    savedSequence,
    lastSaved,
    requestCreate,
    openCreate,
    setDrawerOpen,
    openEdit,
    notifySaved,
  };
});
