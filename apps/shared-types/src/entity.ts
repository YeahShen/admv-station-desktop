/**
 * 对应服务端 common/entity 下的实体类型。
 * 时间字段（LocalDateTime）为 ISO-8601 字符串，Long / BigDecimal 对应 number。
 */

/** 对应 Java HugeFileUploadStatus 的 @EnumValue 值 */
export type HugeFileUploadStatus = 'uploading' | 'merge' | 'finish';

export interface Actress {
  id?: string;
  name?: string;
  avatarUrl?: string;
  avatarAbsolutePath?: string;
  type?: string;
  country?: string;
  sort?: number;
  createdAt?: string;
  createdBy?: string;
}

export interface ActressType {
  id?: string;
  title?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface ActressVideoRef {
  id?: string;
  videoId?: string;
  actressId?: string;
  videoType?: string;
}

export interface Country {
  id?: string;
  code?: string;
  name?: string;
}

export interface HugeFileUploadRecord {
  id?: string;
  status?: HugeFileUploadStatus;
  jsonData?: string;
  errorMessage?: string;
  fileType?: string;
  fileName?: string;
  fileExt?: string;
  fileSize?: number;
  chunkSize?: number;
  totalChunks?: number;
  tempDirPath?: string;
  uploaderPrincipal?: string;
  createdAt?: string;
  updateAt?: string;
}

export interface Language {
  id?: string;
  name?: string;
}

export interface Photobook {
  id?: string;
  actress?: string;
  createByUserId?: string;
  title?: string;
  coverUrl?: string;
  imageCount?: number;
  isFeatured?: number;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
}

export interface PhotobookImage {
  id?: string;
  photobookId?: string;
  imageUrl?: string;
  thumbUrl?: string;
  width?: number;
  height?: number;
  fileSize?: number;
  caption?: string;
  sort?: number;
  status?: number;
  createdAt?: string;
}

export interface VideoMediaAsset {
  id?: string;
  videoId?: string;
  assetType?: string;
  url?: string;
  absoluteFilePath?: string;
  format?: string;
  durationSeconds?: number;
  isPrimary?: boolean;
  status?: string;
  createdAt?: string;
}

export interface VideoMosaicType {
  id?: string;
  title?: string;
}

export interface VideoMovie {
  id?: string;
  title?: string;
  description?: string;
  coverUrl?: string;
  coverAbsolutePath?: string;
  language?: string;
  serialNumber?: string;
  country?: string;
  status?: string;
  rating?: number;
  viewCount?: number;
  durationSeconds?: number;
  mosaicType?: string;
  publisher?: string;
  createdAt?: string;
  releaseAt?: string;
  createdByUserId?: string;
}

export interface VideoPublisher {
  id?: string;
  name?: string;
  description?: string;
  createdAt?: string;
  createdBy?: string;
}

export interface VideoResolutionAsset {
  id?: number;
  videoId?: string;
  videoType?: string;
  resolution?: string;
  indexFilePath?: string;
  url?: string;
  enabled?: number;
  createdAt?: string;
}

export interface VideoSeries {
  id?: number;
  title?: string;
  description?: string;
  coverUrl?: string;
  coverAbsolutePath?: string;
  serialNumber?: string;
  language?: string;
  country?: string;
  viewCountTotal?: number;
  mosaicType?: string;
  publisher?: string;
  createdAt?: string;
  releasedAt?: string;
  createdByUserId?: string;
  rating?: number;
  episodeCount?: number;
  updatedAt?: string;
}

export interface VideoSeriesEpisode {
  id?: string;
  seriesId?: string;
  title?: string;
  episodeNumber?: string;
  durationSeconds?: number;
  stillUrl?: string;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface VideoTag {
  id?: string;
  title?: string;
  description?: string;
  color?: string;
  sortOrder?: number;
  createdAt?: string;
  createdBy?: string;
}

export interface VideoTagRef {
  videoId?: string;
  tagId?: string;
}

export interface VideoVlog {
  id?: number;
  userId?: number;
  title?: string;
  description?: string;
  coverUrl?: string;
  coverAbsolutePath?: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  status?: number;
  publishedAt?: string;
  createdAt?: string;
  viewCount?: number;
  rating?: number;
}
