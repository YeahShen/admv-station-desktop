import { validateEpisodeStill } from '~/api/video-episode';

/** 分集剧照的本地草稿、预览 URL 与客户端校验。 */
export function useEpisodeStillPicker() {
  const stillFile = shallowRef<File | null>(null);
  const stillError = ref('');
  const localPreviewUrl = ref('');

  let ownedObjectUrl: string | null = null;

  function releaseOwnedPreviewUrl(): void {
    if (!ownedObjectUrl) return;
    URL.revokeObjectURL(ownedObjectUrl);
    ownedObjectUrl = null;
  }

  function resetStill(): void {
    releaseOwnedPreviewUrl();
    localPreviewUrl.value = '';
    stillFile.value = null;
    stillError.value = '';
  }

  function clearStillError(): void {
    stillError.value = '';
  }

  function acceptStillFile(file: File): void {
    const validation = validateEpisodeStill(file);
    if (validation) {
      stillError.value = validation;
      return;
    }

    releaseOwnedPreviewUrl();
    ownedObjectUrl = URL.createObjectURL(file);
    localPreviewUrl.value = ownedObjectUrl;
    stillFile.value = file;
    stillError.value = '';
  }

  onScopeDispose(releaseOwnedPreviewUrl);

  return {
    stillFile,
    stillError,
    localPreviewUrl,
    resetStill,
    clearStillError,
    acceptStillFile,
  };
}
