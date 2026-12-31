/** 视频封面表单值：新选的本地文件、已保存的封面地址，或清空后的 null。 */
export type CoverValue = File | string | null;

export const COVER_ACCEPT = 'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

/** 与后端封面存储的校验保持一致，避免选中文件后提交才被拒绝。 */
export const COVER_MAX_BYTES = 5 * 1024 * 1024;

export const COVER_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const ALLOWED_COVER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
const ALLOWED_COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

/** 不合法时返回可直接展示给用户的提示，合法时返回空字符串。 */
export function validateCoverFile(file: File, label = '封面'): string {
  if (file.size <= 0) return `${label}文件不能为空`;
  if (file.size > COVER_MAX_BYTES) return `${label}文件大小不能超过 5MB`;

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_COVER_EXTENSIONS.has(extension) && !ALLOWED_COVER_TYPES.has(file.type)) {
    return `${label}仅支持 JPG、PNG、GIF、WebP 图片`;
  }

  return '';
}

function pathToMediaUrl(absPath: string): string {
  // encodeURIComponent 保证路径里的空格、中文、反斜杠等都被安全编码
  return `media://video?path=${encodeURIComponent(absPath)}`;
}

/** 从视频里均匀抽取若干帧，返回 WebP data URL 数组。 */
export function extractFirstFrames(absPath: string, frameCount = 10): Promise<string[]> {
  return new Promise<string[]>((resolve, reject) => {
    const count = Number.isFinite(frameCount) ? Math.max(1, Math.floor(frameCount)) : 1;
    const frames: string[] = [];
    const video = document.createElement('video');
    video.muted = true;
    video.preload = 'auto';
    video.crossOrigin = 'anonymous'; // 配合 CORS 头，防止 canvas 污染

    let timePoints: number[] = [];
    let frameIndex = 0;
    let settled = false;

    function cleanup(): void {
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
      video.removeEventListener('seeked', handleSeeked);
      video.removeAttribute('src');
      video.load();
    }

    function fail(message: string): void {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error(message));
    }

    function seekNextFrame(): void {
      const time = timePoints[frameIndex];
      if (time === undefined) {
        settled = true;
        cleanup();
        resolve(frames);
        return;
      }
      video.currentTime = time;
    }

    function captureFrame(): void {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 360;

      const context = canvas.getContext('2d');
      if (!context) {
        fail('无法创建封面画布');
        return;
      }

      try {
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        frames.push(canvas.toDataURL('image/webp', 0.8));
      } catch (error) {
        fail(`封面截取失败: ${error instanceof Error ? error.message : 'unknown'}`);
        return;
      }

      frameIndex += 1;
      seekNextFrame();
    }

    function handleSeeked(): void {
      captureFrame();
    }

    function handleLoadedMetadata(): void {
      const duration = video.duration;
      if (!Number.isFinite(duration) || duration <= 0) {
        fail('视频时长无效，无法提取画面');
        return;
      }

      // 均匀取帧（封面选择通常比"物理前 10 帧"更实用）
      const start = duration * 0.1;
      const end = duration * 0.9;
      const step = count > 1 ? (end - start) / (count - 1) : 0;
      timePoints = Array.from({ length: count }, (_, index) => start + step * index);
      seekNextFrame();
    }

    function handleError(): void {
      fail(`视频加载失败: ${video.error?.message || 'unknown'}`);
    }

    video.addEventListener('loadedmetadata', handleLoadedMetadata, { once: true });
    video.addEventListener('error', handleError);
    video.addEventListener('seeked', handleSeeked);
    video.src = pathToMediaUrl(absPath);
  });
}

// ===== 使用示例 =====
// const videoPath = 'C:\\Users\\me\\Videos\\demo.mp4';
// extractFirstFrames(videoPath, 10).then(frames => {
//   // frames 是 10 张 base64 图，渲染成缩略图让用户挑封面
// });
