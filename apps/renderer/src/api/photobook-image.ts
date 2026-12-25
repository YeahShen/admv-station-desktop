import { $request } from '~/composables/useRequest';
import type { PhotobookImageVo, UploadPhotobookImagesDto } from '~/types/photobook';
import { parsePhotobookImages } from './photobook-parsers';

export const PHOTOBOOK_IMAGE_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const PHOTOBOOK_IMAGE_MAX_BYTES = 10 * 1024 * 1024;
export const PHOTOBOOK_IMAGE_MAX_COUNT = 20;
export const PHOTOBOOK_IMAGE_HINT = 'JPG、PNG、GIF、WebP，单张不超过 10MB，一次最多 20 张';

const RESOURCE = '/photobook/image';
const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** 与后端 PhotobookImageStorage 的校验保持一致。 */
export function validatePhotobookImage(file: Pick<File, 'name' | 'size'>): string {
  if (file.size <= 0) return '图片文件不能为空';
  if (file.size > PHOTOBOOK_IMAGE_MAX_BYTES) return '图片文件大小不能超过 10MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
    return '图片格式仅支持 JPG、PNG、GIF、WebP';
  }

  return '';
}

export async function uploadPhotobookImages(
  payload: UploadPhotobookImagesDto,
): Promise<PhotobookImageVo[]> {
  const form = new FormData();
  form.append('photobookId', payload.photobookId);
  for (const image of payload.images) form.append('images', image, image.name);

  const data = await $request<unknown>(`${RESOURCE}/upload`, {
    method: 'POST',
    body: form,
  });

  return parsePhotobookImages(data);
}
