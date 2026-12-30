import type { PageQuery } from './pager';

export type VideoTag = {
  id?: string;
  title?: string;
  description?: string;
  /** 标签颜色，如 #FFFFFF */
  color?: string;
  sortOrder?: number;
  createdAt?: string;
  createdBy?: string;
};

export type VideoTagQueryDto = PageQuery & { keyword?: string };

export type CreateVideoTagDto = Required<Pick<VideoTag, 'title'>> &
  Pick<VideoTag, 'description' | 'color' | 'sortOrder'>;

export type UpdateVideoTagDto = Required<Pick<VideoTag, 'id'>> &
  Pick<VideoTag, 'title' | 'description' | 'color' | 'sortOrder'>;

export type VideoMosaicType = {
  id?: string;
  title?: string;
};

export type VideoMosaicTypeQueryDto = PageQuery & { keyword?: string };

export type CreateVideoMosaicTypeDto = Required<Pick<VideoMosaicType, 'title'>>;

export type UpdateVideoMosaicTypeDto = Required<Pick<VideoMosaicType, 'title' | 'id'>>;

export type VideoPublisher = {
  id?: string;
  name?: string;
  description?: string;
  createdAt?: string;
  createdBy?: string;
};

export type VideoPublisherQueryDto = PageQuery & { keyword?: string };

export type CreateVideoPublisherDto = Required<Pick<VideoPublisher, 'name'>> &
  Pick<VideoPublisher, 'description'>;

export type UpdateVideoPublisherDto = Required<Pick<VideoPublisher, 'id'>> &
  Pick<VideoPublisher, 'name' | 'description'>;
