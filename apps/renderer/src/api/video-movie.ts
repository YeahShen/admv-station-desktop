import { $request } from '~/composables/useRequest';
import type {
  CreateVideoMovieDto,
  UpdateVideoMovieDto,
  VideoMoviePageVo,
  VideoMovieQueryDto,
  VideoMovieVo,
} from '~/types/movie';
import { parseVideoMovie, parseVideoMoviePage } from './video-movie-parsers';

export const MOVIE_COVER_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const MOVIE_COVER_MAX_BYTES = 5 * 1024 * 1024;

export const MOVIE_COVER_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

export const MOVIE_VIDEO_ACCEPT =
  'video/*,.mp4,.mkv,.mov,.avi,.wmv,.flv,.webm,.m4v,.mpeg,.mpg,.ts,.m2ts,.3gp';

export const MOVIE_VIDEO_HINT = 'MP4、MKV、MOV 等常见视频格式';

const RESOURCE = '/video-movie';
const ALLOWED_COVER_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
const ALLOWED_VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mkv',
  'mov',
  'avi',
  'wmv',
  'flv',
  'webm',
  'm4v',
  'mpeg',
  'mpg',
  'ts',
  'm2ts',
  '3gp',
]);

/** 与后端 MovieCoverStorage 的校验保持一致，提交前先拦下不合法的文件。 */
export function validateMovieCover(file: File): string {
  if (file.size <= 0) return '封面文件不能为空';
  if (file.size > MOVIE_COVER_MAX_BYTES) return '封面文件大小不能超过 5MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_COVER_EXTENSIONS.has(extension)) {
    return '封面仅支持 JPG、PNG、GIF、WebP';
  }

  return '';
}

/** 视频文件只接受常见视频扩展名或 video/* MIME，避免把图片等文件排进上传队列。 */
export function validateMovieVideo(file: Pick<File, 'name' | 'size' | 'type'>): string {
  if (file.size <= 0) return '视频文件不能为空';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_VIDEO_EXTENSIONS.has(extension) && !file.type.startsWith('video/')) {
    return '请选择视频文件';
  }

  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function appendIdArray(form: FormData, key: string, values: string[]): void {
  // 更新接口把“未传”和“空列表”区分开：空列表必须仍然让后端收到该字段。
  if (values.length === 0) {
    form.append(key, '');
    return;
  }

  for (const value of values) form.append(key, value);
}

function appendCreateFields(form: FormData, payload: CreateVideoMovieDto): void {
  form.append('title', payload.title);
  form.append('serialNumber', payload.serialNumber);
  if (payload.description) form.append('description', payload.description);
  form.append('coverFile', payload.coverFile, payload.coverFile.name);
  form.append('languageId', payload.languageId);
  form.append('countryId', payload.countryId);
  if (payload.rating !== undefined) form.append('rating', String(payload.rating));
  if (payload.mosaicTypeId) form.append('mosaicTypeId', payload.mosaicTypeId);
  if (payload.publisherId) form.append('publisherId', payload.publisherId);
  if (payload.releaseAt) form.append('releaseAt', payload.releaseAt);
  if (payload.tagIds?.length) appendIdArray(form, 'tagIds', payload.tagIds);
  if (payload.actresses?.length) appendIdArray(form, 'actresses', payload.actresses);
}

function appendUpdateFields(form: FormData, payload: UpdateVideoMovieDto): void {
  form.append('id', payload.id);
  if (payload.title !== undefined) form.append('title', payload.title);
  if (payload.serialNumber !== undefined) form.append('serialNumber', payload.serialNumber);
  if (payload.description !== undefined) form.append('description', payload.description);
  if (payload.coverFile) form.append('coverFile', payload.coverFile, payload.coverFile.name);
  if (payload.languageId !== undefined) form.append('languageId', payload.languageId);
  if (payload.countryId !== undefined) form.append('countryId', payload.countryId);
  if (payload.rating !== undefined) form.append('rating', String(payload.rating));
  if (payload.mosaicTypeId !== undefined) form.append('mosaicTypeId', payload.mosaicTypeId);
  if (payload.publisherId !== undefined) form.append('publisherId', payload.publisherId);
  if (payload.releaseAt) form.append('releaseAt', payload.releaseAt);
  if (payload.tagIds !== undefined) appendIdArray(form, 'tagIds', payload.tagIds);
  if (payload.actresses !== undefined) appendIdArray(form, 'actresses', payload.actresses);
}

export async function fetchVideoMoviePage(query: VideoMovieQueryDto): Promise<VideoMoviePageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseVideoMoviePage(data);
}

export async function fetchVideoMovieDetail(id: string): Promise<VideoMovieVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseVideoMovie(data);
}

export async function createVideoMovie(payload: CreateVideoMovieDto): Promise<string> {
  const form = new FormData();
  appendCreateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body: form,
  });

  if (typeof data !== 'string' || !data) {
    throw new Error('电影创建结果格式异常');
  }

  return data;
}

export async function updateVideoMovie(payload: UpdateVideoMovieDto): Promise<VideoMovieVo> {
  const form = new FormData();
  appendUpdateFields(form, payload);

  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: form,
  });

  return parseVideoMovie(data);
}

export async function deleteVideoMovie(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('电影删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getVideoMovieErrorMessage(error: unknown, fallback: string): string {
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
