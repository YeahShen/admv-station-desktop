import { $request } from '~/composables/useRequest';
import type {
  CreateVideoEpisodeDto,
  UpdateVideoEpisodeDto,
  VideoEpisodePageVo,
  VideoEpisodeQueryDto,
  VideoEpisodeVo,
} from '~/types/episode';
import { parseVideoEpisode, parseVideoEpisodePage } from './video-episode-parsers';

export const EPISODE_STILL_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const EPISODE_STILL_MAX_BYTES = 5 * 1024 * 1024;

export const EPISODE_STILL_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const RESOURCE = '/video-episode';
const ALLOWED_STILL_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** 与后端 EpisodeStillStorage 的校验保持一致，提交前先拦下不合法的文件。 */
export function validateEpisodeStill(file: File): string {
  if (file.size <= 0) return '剧照文件不能为空';
  if (file.size > EPISODE_STILL_MAX_BYTES) return '剧照文件大小不能超过 5MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_STILL_EXTENSIONS.has(extension)) {
    return '剧照仅支持 JPG、PNG、GIF、WebP';
  }

  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseCreatedEpisodeId(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);

  throw new Error('分集创建结果格式异常');
}

function appendCreateFields(form: FormData, payload: CreateVideoEpisodeDto): void {
  form.append('seriesId', payload.seriesId);
  form.append('title', payload.title);
  form.append('episodeNumber', payload.episodeNumber);
  if (payload.stillFile) form.append('stillFile', payload.stillFile, payload.stillFile.name);
}

function appendUpdateFields(form: FormData, payload: UpdateVideoEpisodeDto): void {
  form.append('id', payload.id);
  if (payload.seriesId !== undefined) form.append('seriesId', payload.seriesId);
  if (payload.title !== undefined) form.append('title', payload.title);
  if (payload.episodeNumber !== undefined) form.append('episodeNumber', payload.episodeNumber);
  if (payload.stillFile) form.append('stillFile', payload.stillFile, payload.stillFile.name);
}

export async function fetchVideoEpisodePage(
  query: VideoEpisodeQueryDto,
): Promise<VideoEpisodePageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoEpisodePage(data);
}

export async function fetchVideoEpisodeDetail(id: string): Promise<VideoEpisodeVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoEpisode(data);
}

export async function createVideoEpisode(payload: CreateVideoEpisodeDto): Promise<string> {
  const form = new FormData();
  appendCreateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: form,
  });

  return parseCreatedEpisodeId(data);
}

export async function updateVideoEpisode(payload: UpdateVideoEpisodeDto): Promise<VideoEpisodeVo> {
  const form = new FormData();
  appendUpdateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: form,
  });

  return parseVideoEpisode(data);
}

export async function deleteVideoEpisode(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('分集删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoEpisodeErrorMessage(error: unknown, fallback: string): string {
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
