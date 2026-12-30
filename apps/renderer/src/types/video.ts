export type VideoStatus = 'normal' | 'delete' | 'conversion' | 'uploading';

/** 视频基础类型，包含各视频类型共有的字段 */
export type VideoBase = {
  id?: string | number;
  title?: string;
  description?: string;
  coverUrl?: string;
  coverAbsolutePath?: string;
  /** 语言（语言代码或名称） */
  language?: string;
  /** 国家/地区（国家代码或名称） */
  country?: string;
  status?: VideoStatus;
  viewCount?: number;
  /** 视频时长（秒） */
  durationSeconds?: number;
  createdAt?: string;
  createdByUserId?: string;
  updatedAt?: string;
  /** 评分，0.00-9.99 */
  rating?: number;
  serialNumber?: string;
  mosaicType?: string;
  publisher?: string;
};

export type VideoMovie = VideoBase & {
  /** 发行时间 */
  releaseAt?: string;
};

export type VideoSeries = VideoBase & {
  /** 覆盖为基础类型中更具体的 number */
  id?: number;
  viewCountTotal?: number;
  episodeCount?: number;
  /** 发行时间 */
  releasedAt?: string;
};

export type VideoSeriesEpisode = VideoBase & {
  /** 覆盖为基础类型中更具体的 string */
  id?: string;
  seriesId?: string;
  /** 集数/编号（如 1、S01E01） */
  episodeNumber?: string;
  stillUrl?: string;
};

export type VideoVlog = VideoBase & {
  id?: string;
  actressId?: string;
  /** 发布时间 */
  publishedAt?: string;
};

export type VideoMediaAsset = {
  id?: string;
  videoId?: string;
  assetType?: string;
  url?: string;
  absoluteFilePath?: string;
  /** mp4、m3u8、srt 等 */
  format?: string;
  durationSeconds?: number;
  isPrimary?: boolean;
  status?: string;
  createdAt?: string;
};

export type VideoMosaicType = {
  id?: string;
  title?: string;
};

export type VideoResolutionAsset = {
  id?: number;
  videoId?: string;
  /** vlog / movie / series / erp */
  videoType?: string;
  resolution?: string;
  indexFilePath?: string;
  url?: string;
  /** 是否启用 */
  enabled?: number;
  createdAt?: string;
};
