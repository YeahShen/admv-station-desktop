import type {
  SeriesActressVo,
  SeriesCountryVo,
  SeriesLanguageVo,
  SeriesMosaicTypeVo,
  SeriesPublisherVo,
  SeriesTagVo,
  VideoSeriesPageVo,
  VideoSeriesVo,
} from '~/types/series';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;

  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readIdentifier(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

function parseLanguage(value: unknown): SeriesLanguageVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return { id: value.id, name: value.name };
}

function parseCountry(value: unknown): SeriesCountryVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return { id: value.id, code: readString(value.code), name: value.name };
}

function parseMosaicType(value: unknown): SeriesMosaicTypeVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return null;
  }

  return { id: value.id, title: value.title };
}

function parsePublisher(value: unknown): SeriesPublisherVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    description: readString(value.description),
  };
}

function parseTag(value: unknown): SeriesTagVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    description: readString(value.description),
    color: readString(value.color),
    sortOrder: readFiniteNumber(value.sortOrder) ?? 0,
  };
}

function parseActress(value: unknown): SeriesActressVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    avatarUrl: readString(value.avatarUrl),
  };
}

function parseList<T>(value: unknown, parser: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];

  return value.map((item: unknown) => parser(item)).filter((item): item is T => item !== null);
}

export function parseVideoSeries(value: unknown): VideoSeriesVo {
  if (!isRecord(value)) {
    throw new Error('剧集数据格式异常');
  }

  const id = readIdentifier(value.id);
  if (!id || typeof value.title !== 'string') {
    throw new Error('剧集数据格式异常');
  }

  return {
    id,
    title: value.title,
    description: readString(value.description),
    coverUrl: readString(value.coverUrl),
    serialNumber: readString(value.serialNumber),
    language: parseLanguage(value.language),
    country: parseCountry(value.country),
    viewCountTotal: readFiniteNumber(value.viewCountTotal) ?? 0,
    rating: readFiniteNumber(value.rating),
    mosaicType: parseMosaicType(value.mosaicType),
    publisher: parsePublisher(value.publisher),
    createdAt: readString(value.createdAt),
    releasedAt: readString(value.releasedAt),
    updatedAt: readString(value.updatedAt),
    createdByUserId: readString(value.createdByUserId),
    episodeCount: readFiniteNumber(value.episodeCount) ?? 0,
    tags: parseList(value.tags, parseTag),
    actresses: parseList(value.actresses, parseActress),
  };
}

export function parseVideoSeriesPage(value: unknown): VideoSeriesPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    readFiniteNumber(value.pageNumber) === null ||
    readFiniteNumber(value.pageSize) === null ||
    readFiniteNumber(value.totalPage) === null ||
    readFiniteNumber(value.totalRow) === null
  ) {
    throw new Error('剧集列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoSeries(item)),
    pageNumber: readFiniteNumber(value.pageNumber) ?? 1,
    pageSize: readFiniteNumber(value.pageSize) ?? 10,
    totalPage: readFiniteNumber(value.totalPage) ?? 0,
    totalRow: readFiniteNumber(value.totalRow) ?? 0,
  };
}
