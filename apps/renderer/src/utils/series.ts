import dayjs from 'dayjs';

export const ALL_SERIES_LANGUAGES_VALUE = '__all_series_languages__';
export const ALL_SERIES_COUNTRIES_VALUE = '__all_series_countries__';
export const ALL_SERIES_MOSAIC_TYPES_VALUE = '__all_series_mosaic_types__';
export const ALL_SERIES_PUBLISHERS_VALUE = '__all_series_publishers__';

export const NO_SERIES_LANGUAGE_VALUE = '__no_series_language__';
export const NO_SERIES_COUNTRY_VALUE = '__no_series_country__';
export const NO_SERIES_MOSAIC_TYPE_VALUE = '__no_series_mosaic_type__';
export const NO_SERIES_PUBLISHER_VALUE = '__no_series_publisher__';

export function formatSeriesDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : '—';
}

export function formatSeriesRating(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(1) : '—';
}

export function formatSeriesEpisodeCount(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : '—';
}

/** 用不带扩展名的视频文件名作为默认剧集标题。 */
export function getSeriesTitleFromVideoFileName(fileName: string): string {
  const trimmed = fileName.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  const title = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  return title.trim().slice(0, 255);
}

/** 后端 LocalDateTime 字符串转 datetime-local 输入框使用的分钟精度值。 */
export function toSeriesDateTimeInput(value: string): string {
  if (!value) return '';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DDTHH:mm') : '';
}

/** datetime-local 只给到分钟，提交前补秒以匹配后端 ISO LocalDateTime。 */
export function toSeriesDateTimeApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
}
