export interface VideoEpisodeVo {
  id: string;
  seriesId: string;
  title: string;
  episodeNumber: string;
  durationSeconds: number;
  stillUrl: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface VideoEpisodePageVo {
  records: VideoEpisodeVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface VideoEpisodeQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  seriesId?: string;
}

export interface CreateVideoEpisodeDto {
  seriesId: string;
  title: string;
  episodeNumber: string;
  stillFile?: File;
}

export interface UpdateVideoEpisodeDto {
  id: string;
  seriesId?: string;
  title?: string;
  episodeNumber?: string;
  stillFile?: File;
}
