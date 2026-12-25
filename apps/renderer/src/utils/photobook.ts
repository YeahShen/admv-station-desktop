import dayjs from 'dayjs';

export const ALL_PHOTOBOOK_ACTRESSES_VALUE = '__all_photobook_actresses__';
export const ALL_PHOTOBOOK_FEATURED_VALUE = '__all_photobook_featured__';
export const NO_PHOTOBOOK_ACTRESS_VALUE = '__no_photobook_actress__';

export const PHOTOBOOK_FEATURED_FILTER_OPTIONS = [
  { label: '精选', value: '1' },
  { label: '普通', value: '0' },
];

export function formatPhotobookDateTime(value: unknown): string {
  if (typeof value !== 'string' || !value) return '—';

  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

export function formatPhotobookCount(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '0';
  return String(Math.max(0, Math.trunc(value))).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
