import type {
  MovieActressVo,
  MovieCountryVo,
  MovieLanguageVo,
  MovieMosaicTypeVo,
  MoviePublisherVo,
  MovieTagVo,
  VideoMoviePageVo,
  VideoMovieVo,
} from '~/types/movie';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseLanguage(value: unknown): MovieLanguageVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return { id: value.id, name: value.name };
}

function parseCountry(value: unknown): MovieCountryVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return { id: value.id, code: readString(value.code), name: value.name };
}

function parseMosaicType(value: unknown): MovieMosaicTypeVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return null;
  }

  return { id: value.id, title: value.title };
}

function parsePublisher(value: unknown): MoviePublisherVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null;
  }

  return {
    id: value.id,
    name: value.name,
    description: readString(value.description),
  };
}

function parseTag(value: unknown): MovieTagVo | null {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    description: readString(value.description),
    color: readString(value.color),
    sortOrder: isFiniteNumber(value.sortOrder) ? value.sortOrder : 0,
  };
}

function parseActress(value: unknown): MovieActressVo | null {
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

export function parseVideoMovie(value: unknown): VideoMovieVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('电影数据格式异常');
  }

  return {
    id: value.id,
    title: value.title,
    description: readString(value.description),
    coverUrl: readString(value.coverUrl),
    serialNumber: readString(value.serialNumber),
    language: parseLanguage(value.language),
    country: parseCountry(value.country),
    status: readString(value.status),
    rating: isFiniteNumber(value.rating) ? value.rating : null,
    viewCount: isFiniteNumber(value.viewCount) ? value.viewCount : 0,
    durationSeconds: isFiniteNumber(value.durationSeconds) ? value.durationSeconds : null,
    mosaicType: parseMosaicType(value.mosaicType),
    publisher: parsePublisher(value.publisher),
    createdAt: readString(value.createdAt),
    releaseAt: readString(value.releaseAt),
    createdByUserId: readString(value.createdByUserId),
    tags: parseList(value.tags, parseTag),
    actresses: parseList(value.actresses, parseActress),
  };
}

export function parseVideoMoviePage(value: unknown): VideoMoviePageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('电影列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseVideoMovie(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}
