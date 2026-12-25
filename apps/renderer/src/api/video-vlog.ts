import { $request } from '~/composables/useRequest';
import type {
  CreateVideoVlogDto,
  UpdateVideoVlogDto,
  VideoVlogPageVo,
  VideoVlogQueryDto,
  VideoVlogVo,
} from '~/types/vlog';
import { parseVideoVlog, parseVideoVlogPage } from './video-vlog-parsers';

export const VLOG_COVER_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const VLOG_COVER_MAX_BYTES = 5 * 1024 * 1024;

export const VLOG_COVER_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const RESOURCE = '/video-vlog';
const ALLOWED_COVER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** 与后端 VlogCoverStorage 的校验保持一致，提交前先拦下不合法的文件。 */
export function validateVlogCover(file: File): string {
  if (file.size <= 0) return '封面文件不能为空';
  if (file.size > VLOG_COVER_MAX_BYTES) return '封面文件大小不能超过 5MB';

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

function parseCreatedVlogId(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  throw new Error('Vlog 创建结果格式异常');
}

function appendCreateFields(form: FormData, payload: CreateVideoVlogDto): void {
  form.append('actressId', payload.actressId);
  form.append('title', payload.title);
  if (payload.description) form.append('description', payload.description);
  form.append('coverFile', payload.coverFile, payload.coverFile.name);
  if (payload.durationSeconds !== undefined) {
    form.append('durationSeconds', String(payload.durationSeconds));
  }
  if (payload.publishedAt) form.append('publishedAt', payload.publishedAt);
  if (payload.rating !== undefined) form.append('rating', String(payload.rating));
}

function appendUpdateFields(form: FormData, payload: UpdateVideoVlogDto): void {
  form.append('id', payload.id);
  if (payload.actressId !== undefined) form.append('actressId', payload.actressId);
  if (payload.title !== undefined) form.append('title', payload.title);
  if (payload.description !== undefined) form.append('description', payload.description);
  if (payload.coverFile) form.append('coverFile', payload.coverFile, payload.coverFile.name);
  if (payload.durationSeconds !== undefined) {
    form.append('durationSeconds', String(payload.durationSeconds));
  }
  if (payload.publishedAt) form.append('publishedAt', payload.publishedAt);
  if (payload.rating !== undefined) form.append('rating', String(payload.rating));
}

export async function fetchVideoVlogPage(query: VideoVlogQueryDto): Promise<VideoVlogPageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoVlogPage(data);
}

export async function fetchVideoVlogDetail(id: string): Promise<VideoVlogVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoVlog(data);
}

export async function createVideoVlog(payload: CreateVideoVlogDto): Promise<string> {
  const form = new FormData();
  appendCreateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: form,
  });

  return parseCreatedVlogId(data);
}

export async function updateVideoVlog(payload: UpdateVideoVlogDto): Promise<VideoVlogVo> {
  const form = new FormData();
  appendUpdateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: form,
  });

  return parseVideoVlog(data);
}

export async function deleteVideoVlog(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('Vlog 删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoVlogErrorMessage(error: unknown, fallback: string): string {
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
