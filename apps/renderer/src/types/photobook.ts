import type { Photobook, PhotobookImage } from './entity';
import type { PageQuery } from './pager';

export type PhotobookVo = Omit<Photobook, 'actress' | 'createByUserId' | 'deletedAt'> & {
  actressId?: string;
  createdByUserId?: string;
};

export type PhotobookQueryDto = PageQuery &
  Pick<Photobook, 'isFeatured'> & {
    keyword?: string;
    actressId?: string;
  };

export type CreatePhotobookDto = Required<Pick<Photobook, 'title'>> &
  Pick<Photobook, 'isFeatured'> & {
    coverFile: File | Blob;
    actressId: string;
  };

export type UpdatePhotobookDto = Partial<CreatePhotobookDto> & { id: string };

export type PhotobookImageVo = PhotobookImage;

export type UploadPhotobookImagesDto = {
  photobookId: string;
  images: File[];
};
