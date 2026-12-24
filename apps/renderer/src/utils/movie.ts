import dayjs from 'dayjs';

export const ALL_MOVIE_LANGUAGES_VALUE = '__all_movie_languages__';
export const ALL_MOVIE_COUNTRIES_VALUE = '__all_movie_countries__';
export const ALL_MOVIE_MOSAIC_TYPES_VALUE = '__all_movie_mosaic_types__';
export const ALL_MOVIE_PUBLISHERS_VALUE = '__all_movie_publishers__';
export const ALL_MOVIE_STATUSES_VALUE = '__all_movie_statuses__';

export const NO_MOVIE_LANGUAGE_VALUE = '__no_movie_language__';
export const NO_MOVIE_COUNTRY_VALUE = '__no_movie_country__';
export const NO_MOVIE_MOSAIC_TYPE_VALUE = '__no_movie_mosaic_type__';
export const NO_MOVIE_PUBLISHER_VALUE = '__no_movie_publisher__';

export type MovieStatusColor = 'success' | 'info' | 'warning' | 'error' | 'neutral';

export interface MovieStatusMeta {
  label: string;
  color: MovieStatusColor;
}

const MOVIE_STATUS_META: Record<string, MovieStatusMeta> = {
  normal: { label: '正常', color: 'success' },
  uploading: { label: '上传中', color: 'info' },
  conversion: { label: '转码中', color: 'warning' },
  delete: { label: '已删除', color: 'error' },
};

export const MOVIE_STATUS_FILTER_OPTIONS = [
  { label: '上传中', value: 'uploading' },
  { label: '转码中', value: 'conversion' },
  { label: '正常', value: 'normal' },
  { label: '已删除', value: 'delete' },
];

export function getMovieStatusMeta(status: string): MovieStatusMeta {
  return MOVIE_STATUS_META[status] ?? { label: status || '未知', color: 'neutral' };
}

export function formatMovieDateTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

export function formatMovieDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : '—';
}

export function formatMovieRating(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '—';
}

export function formatMovieText(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value : '—';
}

/** 用不带扩展名的视频文件名作为默认电影标题。 */
export function getMovieTitleFromVideoFileName(fileName: string): string {
  const trimmed = fileName.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  const title = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  return title.trim().slice(0, 255);
}

/** 后端 LocalDateTime 字符串转 datetime-local 输入框使用的分钟精度值。 */
export function toMovieDateTimeInput(value: string): string {
  if (!value) return '';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DDTHH:mm') : '';
}

/** datetime-local 只给到分钟，提交前补秒以匹配后端 ISO LocalDateTime。 */
export function toMovieDateTimeApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
}
