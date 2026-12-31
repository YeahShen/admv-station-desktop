import type { Actress } from './actress';
import type { Country, Language } from './entity';
import type { PageQuery } from './pager';
import type { VideoMovie } from './video';
import type { VideoMosaicType, VideoPublisher, VideoTag } from './videoAddition';

type MovieSaveFields = Pick<
  VideoMovie,
  'title' | 'serialNumber' | 'description' | 'rating' | 'releaseAt'
>;

export type MovieVo = Omit<
  VideoMovie,
  'id' | 'language' | 'country' | 'mosaicType' | 'publisher' | 'coverAbsolutePath' | 'updatedAt'
> & {
  id?: string;
  language?: Language;
  country?: Country;
  mosaicType?: VideoMosaicType;
  publisher?: VideoPublisher;
  tags?: VideoTag[];
  actresses?: Actress[];
};

export type MovieQueryDto = PageQuery &
  Pick<VideoMovie, 'status'> & {
    keyword?: string;
    languageId?: string;
    countryId?: string;
    mosaicTypeId?: string;
    publisherId?: string;
  };

export type CreateMovieDto = Required<Pick<MovieSaveFields, 'title' | 'serialNumber'>> &
  Omit<MovieSaveFields, 'title' | 'serialNumber'> & {
    coverFile: File | Blob;
    languageId: string;
    countryId: string;
    mosaicTypeId?: string;
    publisherId?: string;
    tagIds?: string[];
    actresses?: string[];
  };

export type UpdateMovieDto = Partial<CreateMovieDto> & { id: string };
