import type { VideoVlogPageVo, VideoVlogVo } from '~/types/vlog';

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

export function parseVideoVlog(value: unknown): VideoVlogVo {
  if (!isRecord(value)) {
    throw new Error('Vlog 数据格式异常');
  }

  const id = readIdentifier(value.id);
  if (!id || typeof value.title !== 'string') {
    throw new Error('Vlog 数据格式异常');
  }

  return {
    id,
    actressId: readIdentifier(value.actressId),
    title: value.title,
    description: readString(value.description),
    coverUrl: readString(value.coverUrl),
    durationSeconds: readFiniteNumber(value.durationSeconds) ?? 0,
    width: readFiniteNumber(value.width) ?? 0,
    height: readFiniteNumber(value.height) ?? 0,
    status: readString(value.status),
    publishedAt: readString(value.publishedAt),
    createdAt: readString(value.createdAt),
    viewCount: readFiniteNumber(value.viewCount) ?? 0,
    rating: readFiniteNumber(value.rating),
    createdByUserId: readString(value.createdByUserId),
  };
}

export function parseVideoVlogPage(value: unknown): VideoVlogPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    readFiniteNumber(value.pageNumber) === null ||
    readFiniteNumber(value.pageSize) === null ||
    readFiniteNumber(value.totalPage) === null ||
    readFiniteNumber(value.totalRow) === null
  ) {
    throw new Error('Vlog 列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoVlog(item)),
    pageNumber: readFiniteNumber(value.pageNumber) ?? 1,
    pageSize: readFiniteNumber(value.pageSize) ?? 10,
    totalPage: readFiniteNumber(value.totalPage) ?? 0,
    totalRow: readFiniteNumber(value.totalRow) ?? 0,
  };
}
