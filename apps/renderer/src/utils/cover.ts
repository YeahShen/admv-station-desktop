/** 视频封面表单值：新选的本地文件、已保存的封面地址，或清空后的 null。 */
export type CoverValue = File | string | null;

export const COVER_ACCEPT = 'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

/** 与后端封面存储的校验保持一致，避免选中文件后提交才被拒绝。 */
export const COVER_MAX_BYTES = 5 * 1024 * 1024;

export const COVER_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const ALLOWED_COVER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
const ALLOWED_COVER_TYPES = new Set(['image/jpeg', 'image/png', 'image/gif', 'image/webp']);

/** 不合法时返回可直接展示给用户的提示，合法时返回空字符串。 */
export function validateCoverFile(file: File): string {
  if (file.size <= 0) return '封面文件不能为空';
  if (file.size > COVER_MAX_BYTES) return '封面文件大小不能超过 5MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_COVER_EXTENSIONS.has(extension) && !ALLOWED_COVER_TYPES.has(file.type)) {
    return '封面仅支持 JPG、PNG、GIF、WebP 图片';
  }

  return '';
}
