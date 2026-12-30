import type { PageQuery } from './pager';

export type Actress = {
  id?: string;
  name?: string;
  avatarUrl?: string;
  /** 演员类型 ID，关联 actress_type.id */
  type?: string;
  /** 国家/地区 ID */
  country?: string;
  sort?: number;
  createdAt?: string;
  createdBy?: string;
};

export type ActressType = {
  id?: string;
  title?: string;
  createdAt?: string;
  createdBy?: string;
};

export type SaveActressBaseDto = Omit<Actress, 'id' | 'createdAt' | 'createdBy' | 'avatarUrl'>;

export type CreateActressDto = Required<Pick<SaveActressBaseDto, 'name'>> &
  Omit<SaveActressBaseDto, 'name'> & { avatar?: File | Blob };

export type UpdateActressDto = Required<Pick<Actress, 'id'>> &
  SaveActressBaseDto & { avatarUrl?: string };

export type CreateActressTypeDto = Required<Pick<ActressType, 'title'>>;

export type UpdateActressTypeDto = Required<Pick<ActressType, 'title' | 'id'>>;

export type UploadActressAvatarDto = Required<Pick<Actress, 'id'>> & { file: File | Blob };

export type ActressQueryDto = Pick<Actress, 'type' | 'country'> & { keyword?: string } & PageQuery;

export type ActressTypeQueryDto = PageQuery & { keyword?: string };
