import { $request } from '~/composables/useRequest';
import type {
  CreatePhotobookDto,
  PhotobookPageVo,
  PhotobookQueryDto,
  PhotobookVo,
  UpdatePhotobookDto,
} from '~/types/photobook';
import { parsePhotobook, parsePhotobookPage } from './photobook-parsers';

export const PHOTOBOOK_COVER_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const PHOTOBOOK_COVER_MAX_BYTES = 5 * 1024 * 1024;

export const PHOTOBOOK_COVER_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const RESOURCE = '/photobook';
const ALLOWED_COVER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** 与后端 PhotobookCoverStorage 的校验保持一致，提交前先拦下不合法的文件。 */
export function validatePhotobookCover(file: Pick<File, 'name' | 'size'>): string {
  if (file.size <= 0) return '封面文件不能为空';
  if (file.size > PHOTOBOOK_COVER_MAX_BYTES) return '封面文件大小不能超过 5MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_COVER_EXTENSIONS.has(extension)) {
    return '封面仅支持 JPG、PNG、GIF、WebP';
  }

  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function appendCoverFields(form: FormData, payload: CreatePhotobookDto): void {
  form.append('title', payload.title);
  form.append('actressId', payload.actressId);
  form.append('coverFile', payload.coverFile, payload.coverFile.name);
  if (payload.isFeatured !== undefined) form.append('isFeatured', String(payload.isFeatured));
}

function appendUpdateFields(form: FormData, payload: UpdatePhotobookDto): void {
  form.append('id', payload.id);
  if (payload.title !== undefined) form.append('title', payload.title);
  if (payload.actressId !== undefined) form.append('actressId', payload.actressId);
  if (payload.isFeatured !== undefined) form.append('isFeatured', String(payload.isFeatured));
  if (payload.coverFile) form.append('coverFile', payload.coverFile, payload.coverFile.name);
}

export async function fetchPhotobookPage(query: PhotobookQueryDto): Promise<PhotobookPageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parsePhotobookPage(data);
}

export async function fetchPhotobookDetail(id: string): Promise<PhotobookVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parsePhotobook(data);
}

export async function createPhotobook(payload: CreatePhotobookDto): Promise<PhotobookVo> {
  const form = new FormData();
  appendCoverFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: form,
  });

  return parsePhotobook(data);
}

export async function updatePhotobook(payload: UpdatePhotobookDto): Promise<PhotobookVo> {
  const form = new FormData();
  appendUpdateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: form,
  });

  return parsePhotobook(data);
}

export async function deletePhotobook(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('写真集删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getPhotobookErrorMessage(error: unknown, fallback: string): string {
  if (isRecord(error)) {
    if (error.statusCode === 401 || error.status === 401) {
      return '登录已失效，请重新登录';
    }

    const body = error.data;
    if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }

    if (typeof error.statusCode === 'number' || typeof error.status === 'number') {
      return fallback;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
