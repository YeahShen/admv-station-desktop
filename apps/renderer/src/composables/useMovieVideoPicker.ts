import { validateMovieVideo } from '~/api/video-movie';

export interface MovieVideoDraft {
  file: File | null;
  filePath: string;
  name: string;
  size: number;
  type: string;
}

export interface MovieVideoPathDraft {
  filePath: string;
  name: string;
  size: number;
}

export type MovieVideoInitial =
  { kind: 'file'; file: File } | ({ kind: 'path' } & MovieVideoPathDraft);

/** 电影视频文件的本地草稿与客户端校验。 */
export function useMovieVideoPicker() {
  const videoDraft = shallowRef<MovieVideoDraft | null>(null);
  const videoError = ref('');
  const videoFileName = computed(() => videoDraft.value?.name ?? '');

  function resetVideo(): void {
    videoDraft.value = null;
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

    videoDraft.value = {
      file,
      filePath: '',
      name: file.name,
      size: file.size,
      type: file.type,
    };
    videoError.value = '';
  }

  function acceptVideoPath(input: MovieVideoPathDraft): void {
    const fileInfo = { name: input.name, size: input.size, type: '' };
    const validation = validateMovieVideo(fileInfo);
    if (validation) {
      videoError.value = validation;
      return;
    }

    videoDraft.value = {
      file: null,
      filePath: input.filePath,
      ...fileInfo,
    };
    videoError.value = '';
  }

  function acceptInitialVideo(input: MovieVideoInitial): void {
    if (input.kind === 'file') {
      acceptVideoFile(input.file);
    } else {
      acceptVideoPath(input);
    }
  }

  return {
    videoDraft,
    videoError,
    videoFileName,
    resetVideo,
    clearVideoError,
    acceptVideoFile,
    acceptVideoPath,
    acceptInitialVideo,
  };
}
