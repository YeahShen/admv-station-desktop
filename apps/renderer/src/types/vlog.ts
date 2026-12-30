import type { PageQuery } from './pager';
import type { VideoVlog } from './video';

type VlogSaveFields = Pick<
  VideoVlog,
  'actressId' | 'title' | 'description' | 'durationSeconds' | 'publishedAt'
>;

export type VlogVo = Omit<
  VideoVlog,
  | 'coverAbsolutePath'
  | 'language'
  | 'country'
  | 'updatedAt'
  | 'rating'
  | 'serialNumber'
  | 'mosaicType'
  | 'publisher'
>;

export type VlogQueryDto = PageQuery &
  Pick<VlogVo, 'status'> & {
    keyword?: string;
    actressId?: string;
  };

export type CreateVlogDto = Required<Pick<VlogSaveFields, 'actressId' | 'title'>> &
  Omit<VlogSaveFields, 'actressId' | 'title'> & {
    coverFile: File | Blob;
  };

export type UpdateVlogDto = Partial<CreateVlogDto> & { id: string };
