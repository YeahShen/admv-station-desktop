import { validateMovieVideo } from '~/api/video-movie';

/** 电影视频文件的本地草稿与客户端校验。 */
export function useMovieVideoPicker() {
  const videoFile = shallowRef<File | null>(null);
  const videoError = ref('');
  const videoFileName = computed(() => videoFile.value?.name ?? '');

  function resetVideo(): void {
    videoFile.value = null;
    videoError.value = '';
  }

  function clearVideoError(): void {
    videoError.value = '';
  }

  function acceptVideoFile(file: File): void {
    const validation = validateMovieVideo(file);
    if (validation) {
      videoError.value = validation;
      return;
    }

    videoFile.value = file;
    videoError.value = '';
  }

  return {
    videoFile,
    videoError,
    videoFileName,
    resetVideo,
    clearVideoError,
    acceptVideoFile,
  };
}
