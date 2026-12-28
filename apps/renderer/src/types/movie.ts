export interface MovieLanguageVo {
  id: string;
  name: string;
}

export interface MovieCountryVo {
  id: string;
  code: string;
  name: string;
}

export interface MovieMosaicTypeVo {
  id: string;
  title: string;
}

export interface MoviePublisherVo {
  id: string;
  name: string;
  description: string;
}

export interface MovieTagVo {
  id: string;
  title: string;
  description: string;
  color: string;
  sortOrder: number;
}

export interface MovieActressVo {
  id: string;
  name: string;
  avatarUrl: string;
}

export interface VideoMovieVo {
  id: string;
  title: string;
  description: string;
  coverUrl: string;
  serialNumber: string;
  language: MovieLanguageVo | null;
  country: MovieCountryVo | null;
  status: string;
  rating: number | null;
  viewCount: number;
  durationSeconds: number | null;
  mosaicType: MovieMosaicTypeVo | null;
  publisher: MoviePublisherVo | null;
  createdAt: string;
  releaseAt: string;
  createdByUserId: string;
  tags: MovieTagVo[];
  actresses: MovieActressVo[];
}

export interface VideoMoviePageVo {
  records: VideoMovieVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoMovieQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  languageId?: string;
  countryId?: string;
  mosaicTypeId?: string;
  publisherId?: string;
  status?: string;
}

export interface CreateVideoMovieDto {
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

export interface UpdateVideoMovieDto {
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

export interface MovieSelectItem {
  label: string;
  value: string;
}

export interface MovieChipItem {
  id: string;
  label: string;
  color?: string;
}
