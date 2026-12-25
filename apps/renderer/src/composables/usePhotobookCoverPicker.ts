import { validatePhotobookCover } from '~/api/photobook';

/** 写真集封面的本地草稿、预览 URL 与客户端校验。 */
export function usePhotobookCoverPicker() {
  const coverFile = shallowRef<File | null>(null);
  const coverError = ref('');
  const localPreviewUrl = ref('');

  let ownedObjectUrl: string | null = null;

  function releaseOwnedPreviewUrl(): void {
    if (!ownedObjectUrl) return;
    URL.revokeObjectURL(ownedObjectUrl);
    ownedObjectUrl = null;
  }

  function resetCover(): void {
    releaseOwnedPreviewUrl();
    localPreviewUrl.value = '';
    coverFile.value = null;
    coverError.value = '';
  }

  function clearCoverError(): void {
    coverError.value = '';
  }

  function acceptCoverFile(file: File): void {
    const validation = validatePhotobookCover(file);
    if (validation) {
      coverError.value = validation;
      return;
    }

    releaseOwnedPreviewUrl();
    ownedObjectUrl = URL.createObjectURL(file);
    localPreviewUrl.value = ownedObjectUrl;
    coverFile.value = file;
    coverError.value = '';
  }

  onScopeDispose(releaseOwnedPreviewUrl);

  return {
    coverFile,
    coverError,
    localPreviewUrl,
    resetCover,
    clearCoverError,
    acceptCoverFile,
  };
}
