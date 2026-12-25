export interface VideoVlogVo {
  id: string;
  actressId: string;
  title: string;
  description: string;
  coverUrl: string;
  durationSeconds: number;
  width: number;
  height: number;
  status: string;
  publishedAt: string;
  createdAt: string;
  viewCount: number;
  rating: number | null;
  createdByUserId: string;
}

export interface VideoVlogPageVo {
  records: VideoVlogVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoVlogQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  actressId?: string;
  status?: string;
}

export interface CreateVideoVlogDto {
  actressId: string;
  title: string;
  description?: string;
  coverFile: File;
  durationSeconds?: number;
  publishedAt?: string;
  rating?: number;
}

export interface UpdateVideoVlogDto {
  id: string;
  actressId?: string;
  title?: string;
  description?: string;
  coverFile?: File;
  durationSeconds?: number;
  publishedAt?: string;
  rating?: number;
}

export interface VlogSelectItem {
  label: string;
  value: string;
}
