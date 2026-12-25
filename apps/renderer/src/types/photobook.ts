export type PhotobookFeatured = 0 | 1;

export interface PhotobookVo {
  id: string;
  title: string;
  coverUrl: string;
  actressId: string;
  createdByUserId: string;
  imageCount: number;
  isFeatured: PhotobookFeatured;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PhotobookPageVo {
  records: PhotobookVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface PhotobookQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  actressId?: string;
  isFeatured?: PhotobookFeatured;
}

export interface CreatePhotobookDto {
  title: string;
  coverFile: File;
  actressId: string;
  isFeatured?: PhotobookFeatured;
}

export interface UpdatePhotobookDto {
  id: string;
  title?: string;
  coverFile?: File;
  actressId?: string;
  isFeatured?: PhotobookFeatured;
}

export interface PhotobookImageVo {
  id: string;
  photobookId: string;
  imageUrl: string;
  thumbUrl: string;
  width: number;
  height: number;
  fileSize: number;
  caption: string;
  sort: number;
  status: number;
  createdAt: string;
}

export interface UploadPhotobookImagesDto {
  photobookId: string;
  images: File[];
}
