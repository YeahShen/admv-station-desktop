import type { PageVo } from '~/types/pager';
import type {
  CreatePhotobookDto,
  PhotobookImageVo,
  PhotobookQueryDto,
  PhotobookVo,
  UpdatePhotobookDto,
  UploadPhotobookImagesDto,
} from '~/types/photobook';

const PHOTOBOOK_RESOURCE = '/photobook';
const PHOTOBOOK_IMAGE_RESOURCE = '/photobook/image';

/**
 * 分页查询写真集列表。
 * 支持标题模糊搜索，以及演员、精选标识精确筛选；按创建时间倒序。
 */
export function fetchPhotobookPage(query: PhotobookQueryDto): Promise<PageVo<PhotobookVo>> {
  return $request<PageVo<PhotobookVo>>(`${PHOTOBOOK_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询写真集详情。 */
export function fetchPhotobookDetail(id: string): Promise<PhotobookVo> {
  return $request<PhotobookVo>(`${PHOTOBOOK_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/** 创建写真集（multipart/form-data）；登记写真集信息并上传封面文件。 */
export function createPhotobook(payload: CreatePhotobookDto): Promise<PhotobookVo> {
  const body = new FormData();
  body.append('title', payload.title);
  body.append('coverFile', payload.coverFile);
  body.append('actressId', payload.actressId);
  if (payload.isFeatured !== undefined) {
    body.append('isFeatured', String(payload.isFeatured));
  }

  return $request<PhotobookVo>(`${PHOTOBOOK_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新写真集（multipart/form-data）。
 * 按 ID 局部更新，未传字段保持不变，可上传新封面。
 */
export function updatePhotobook(payload: UpdatePhotobookDto): Promise<PhotobookVo> {
  const body = new FormData();
  body.append('id', payload.id);
  if (payload.title !== undefined) body.append('title', payload.title);
  if (payload.coverFile !== undefined) body.append('coverFile', payload.coverFile);
  if (payload.actressId !== undefined) body.append('actressId', payload.actressId);
  if (payload.isFeatured !== undefined) {
    body.append('isFeatured', String(payload.isFeatured));
  }

  return $request<PhotobookVo>(`${PHOTOBOOK_RESOURCE}/update`, {
    method: 'POST',
    body,
  });
}

/** 软删除写真集，只写入 deleted_at；后续详情与列表不再返回。 */
export function deletePhotobook(id: string): Promise<boolean> {
  return $request<boolean>(`${PHOTOBOOK_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 批量上传写真集图片（multipart/form-data）。
 * 一次上传 1~20 张（jpg/jpeg/png/gif/webp，单张不超过 10MB），按上传顺序追加到写真集末尾。
 */
export function uploadPhotobookImages(
  payload: UploadPhotobookImagesDto,
): Promise<PhotobookImageVo[]> {
  const body = new FormData();
  body.append('photobookId', payload.photobookId);
  for (const image of payload.images) body.append('images', image);

  return $request<PhotobookImageVo[]>(`${PHOTOBOOK_IMAGE_RESOURCE}/upload`, {
    method: 'POST',
    body,
  });
}
