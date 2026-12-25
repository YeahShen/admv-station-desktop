import type { VideoEpisodePageVo, VideoEpisodeVo } from '~/types/episode';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readIdentifier(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

function readFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function parseVideoEpisode(value: unknown): VideoEpisodeVo {
  if (!isRecord(value)) {
    throw new Error('分集数据格式异常');
  }

  const id = readIdentifier(value.id);
  if (!id || typeof value.title !== 'string') {
    throw new Error('分集数据格式异常');
  }

  return {
    id,
    seriesId: readIdentifier(value.seriesId),
    title: value.title,
    episodeNumber: readString(value.episodeNumber),
    durationSeconds: readFiniteNumber(value.durationSeconds) ?? 0,
    stillUrl: readString(value.stillUrl),
    viewCount: readFiniteNumber(value.viewCount) ?? 0,
    createdAt: readString(value.createdAt),
    updatedAt: readString(value.updatedAt),
  };
}

export function parseVideoEpisodePage(value: unknown): VideoEpisodePageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    readFiniteNumber(value.pageNumber) === null ||
    readFiniteNumber(value.pageSize) === null ||
    readFiniteNumber(value.totalPage) === null ||
    readFiniteNumber(value.totalRow) === null
  ) {
    throw new Error('分集列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoEpisode(item)),
    pageNumber: readFiniteNumber(value.pageNumber) ?? 1,
    pageSize: readFiniteNumber(value.pageSize) ?? 10,
    totalPage: readFiniteNumber(value.totalPage) ?? 0,
    totalRow: readFiniteNumber(value.totalRow) ?? 0,
  };
}
