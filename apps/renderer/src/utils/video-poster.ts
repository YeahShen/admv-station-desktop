const FIRST_FRAME_TIMEOUT_MS = 8000;
const MAX_COVER_EDGE = 1280;
const JPEG_QUALITY = 0.86;
export const VIDEO_FRAME_COVER_NAME = '视频首帧.jpg';

function waitForFirstFrame(video: HTMLVideoElement): Promise<void> {
  return new Promise((resolve, reject) => {
    const cleanup = (): void => {
      window.clearTimeout(timer);
      video.removeEventListener('loadeddata', handleLoaded);
      video.removeEventListener('error', handleError);
    };
    const handleLoaded = (): void => {
      cleanup();
      resolve();
    };
    const handleError = (): void => {
      cleanup();
      reject(new Error('视频首帧读取失败'));
    };
    const timer = window.setTimeout(() => {
      cleanup();
      reject(new Error('视频首帧读取超时'));
    }, FIRST_FRAME_TIMEOUT_MS);

    video.addEventListener('loadeddata', handleLoaded);
    video.addEventListener('error', handleError);
  });
}

/** 抽取视频首帧并压缩成适合作为封面的 JPEG；无法解码时返回 null。 */
export async function captureVideoFirstFrame(file: File): Promise<Blob | null> {
  if (!import.meta.client || file.size <= 0) return null;

  const video = document.createElement('video');
  video.muted = true;
  video.playsInline = true;
  video.preload = 'auto';

  const sourceUrl = URL.createObjectURL(file);

  try {
    const firstFrame = waitForFirstFrame(video);
    video.src = sourceUrl;
    await firstFrame;

    if (!video.videoWidth || !video.videoHeight) return null;

    const scale = Math.min(1, MAX_COVER_EDGE / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));

    const context = canvas.getContext('2d');
    if (!context) return null;

    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob | null>((resolve) => {
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY);
    });
  } catch {
    return null;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(sourceUrl);
  }
}

export function createVideoFrameCoverFile(frame: Blob): File {
  return new File([frame], VIDEO_FRAME_COVER_NAME, { type: 'image/jpeg' });
}

export function createVideoFrameCoverFromBytes(data: Uint8Array | null): File | null {
  if (!data?.byteLength) return null;

  const bytes = new Uint8Array(data);
  return new File([bytes], VIDEO_FRAME_COVER_NAME, { type: 'image/jpeg' });
}
