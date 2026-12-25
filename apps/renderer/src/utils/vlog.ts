import dayjs from 'dayjs';

export const ALL_VLOG_ACTRESSES_VALUE = '__all_vlog_actresses__';
export const NO_VLOG_ACTRESS_VALUE = '__no_vlog_actress__';

/** Vlog 时长以秒存储，0 视为尚未写入时长。 */
export function formatVlogDuration(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return '—';

  const totalSeconds = Math.floor(value);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`;
  }

  return `${minutes}:${seconds}`;
}

export function formatVlogViewCount(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return String(Math.max(0, Math.trunc(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatVlogRating(value: unknown): string {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(2) : '—';
}

export function formatVlogDate(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD') : '—';
}

export function formatVlogStatus(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '—';
}

/** 用不带扩展名的视频文件名作为默认 Vlog 标题。 */
export function getVlogTitleFromVideoFileName(fileName: string): string {
  const trimmed = fileName.trim();
  const dotIndex = trimmed.lastIndexOf('.');
  const title = dotIndex > 0 ? trimmed.slice(0, dotIndex) : trimmed;
  return title.trim().slice(0, 200);
}

/** 后端 LocalDateTime 字符串转 datetime-local 输入框使用的分钟精度值。 */
export function toVlogDateTimeInput(value: string): string {
  if (!value) return '';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DDTHH:mm') : '';
}

/** datetime-local 只给到分钟，提交前补秒以匹配后端 ISO LocalDateTime。 */
export function toVlogDateTimeApi(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed) ? `${trimmed}:00` : trimmed;
}
