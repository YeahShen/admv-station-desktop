export interface SeriesLanguageVo {
  id: string;
  name: string;
}

export interface SeriesCountryVo {
  id: string;
  code: string;
  name: string;
}

export interface SeriesMosaicTypeVo {
  id: string;
  title: string;
}

export interface SeriesPublisherVo {
  id: string;
  name: string;
  description: string;
}

export interface SeriesTagVo {
  id: string;
  title: string;
  description: string;
  color: string;
  sortOrder: number;
}

export interface SeriesActressVo {
  id: string;
  name: string;
  avatarUrl: string;
}

export interface VideoSeriesVo {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  serialNumber: string;
  language: SeriesLanguageVo | null;
  country: SeriesCountryVo | null;
  viewCountTotal: number;
  rating: number | null;
  mosaicType: SeriesMosaicTypeVo | null;
  publisher: SeriesPublisherVo | null;
  createdAt: string;
  releasedAt: string;
  updatedAt: string;
  createdByUserId: string;
  episodeCount: number;
  tags: SeriesTagVo[];
  actresses: SeriesActressVo[];
}

export interface VideoSeriesPageVo {
  records: VideoSeriesVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoSeriesQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  languageId?: string;
  countryId?: string;
  mosaicTypeId?: string;
  publisherId?: string;
}

export interface CreateVideoSeriesDto {
  title: string;
  serialNumber: string;
  description?: string;
  coverFile: File;
  languageId: string;
  countryId: string;
  rating?: number;
  mosaicTypeId?: string;
  publisherId?: string;
  releaseAt?: string;
  tagIds?: string[];
  actresses?: string[];
}

export interface UpdateVideoSeriesDto {
  id: string;
  title?: string;
  serialNumber?: string;
  description?: string;
  coverFile?: File;
  languageId?: string;
  countryId?: string;
  rating?: number;
  mosaicTypeId?: string;
  publisherId?: string;
  releaseAt?: string;
  tagIds?: string[];
  actresses?: string[];
}

export interface SeriesSelectItem {
  label: string;
  value: string;
}

export interface SeriesChipItem {
  id: string;
  label: string;
  color?: string;
}
