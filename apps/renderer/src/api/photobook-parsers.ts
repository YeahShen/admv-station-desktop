import type {
  PhotobookFeatured,
  PhotobookImageVo,
  PhotobookPageVo,
  PhotobookVo,
} from '~/types/photobook';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function readNumber(value: unknown): number {
  return isFiniteNumber(value) ? value : 0;
}

function readFeatured(value: unknown): PhotobookFeatured {
  return value === 1 ? 1 : 0;
}

export function parsePhotobook(value: unknown): PhotobookVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.title !== 'string') {
    throw new Error('写真集数据格式异常');
  }

  return {
    id: value.id,
    title: value.title,
    coverUrl: readString(value.coverUrl),
    actressId: readString(value.actressId),
    createdByUserId: readString(value.createdByUserId),
    imageCount: readNumber(value.imageCount),
    isFeatured: readFeatured(value.isFeatured),
    viewCount: readNumber(value.viewCount),
    createdAt: readString(value.createdAt),
    updatedAt: readString(value.updatedAt),
  };
}

export function parsePhotobookPage(value: unknown): PhotobookPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('写真集列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parsePhotobook(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export function parsePhotobookImage(value: unknown): PhotobookImageVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.imageUrl !== 'string') {
    throw new Error('图片数据格式异常');
  }

  return {
    id: value.id,
    photobookId: readString(value.photobookId),
    imageUrl: value.imageUrl,
    thumbUrl: readString(value.thumbUrl),
    width: readNumber(value.width),
    height: readNumber(value.height),
    fileSize: readNumber(value.fileSize),
    caption: readString(value.caption),
    sort: readNumber(value.sort),
    status: readNumber(value.status),
    createdAt: readString(value.createdAt),
  };
}

export function parsePhotobookImages(value: unknown): PhotobookImageVo[] {
  if (!Array.isArray(value)) {
    throw new Error('图片上传结果格式异常');
  }

  return value.map((item: unknown) => parsePhotobookImage(item));
}
