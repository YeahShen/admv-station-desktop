import type { Actress } from './actress';
import type { Country, Language } from './entity';
import type { PageQuery } from './pager';
import type { VideoSeries, VideoSeriesEpisode } from './video';
import type { VideoMosaicType, VideoPublisher, VideoTag } from './videoAddition';

type SeriesSaveFields = Pick<VideoSeries, 'title' | 'serialNumber' | 'description' | 'rating'>;

export type SeriesVo = Omit<
  VideoSeries,
  | 'language'
  | 'country'
  | 'mosaicType'
  | 'publisher'
  | 'coverAbsolutePath'
  | 'status'
  | 'viewCount'
  | 'durationSeconds'
> & {
  language?: Language;
  country?: Country;
  mosaicType?: VideoMosaicType;
  publisher?: VideoPublisher;
  tags?: VideoTag[];
  actresses?: Actress[];
};

export type SeriesQueryDto = PageQuery & {
  keyword?: string;
  languageId?: string;
  countryId?: string;
  mosaicTypeId?: string;
  publisherId?: string;
};

export type CreateSeriesDto = Required<Pick<SeriesSaveFields, 'title' | 'serialNumber'>> &
  Omit<SeriesSaveFields, 'title' | 'serialNumber'> & {
    coverFile: File | Blob;
    languageId: string;
    countryId: string;
    mosaicTypeId?: string;
    publisherId?: string;
    releaseAt?: string;
    tagIds?: string[];
    actresses?: string[];
  };

export type UpdateSeriesDto = Partial<CreateSeriesDto> & { id: string };

export type EpisodeVo = Omit<
  VideoSeriesEpisode,
  | 'description'
  | 'coverUrl'
  | 'coverAbsolutePath'
  | 'language'
  | 'country'
  | 'createdByUserId'
  | 'rating'
  | 'serialNumber'
  | 'mosaicType'
  | 'publisher'
>;

export type EpisodeQueryDto = PageQuery &
  Pick<EpisodeVo, 'status'> & {
    seriesId?: string;
    keyword?: string;
  };

export type CreateEpisodeDto = Required<
  Pick<VideoSeriesEpisode, 'seriesId' | 'title' | 'episodeNumber'>
> & {
  stillFile?: File | Blob;
};

export type UpdateEpisodeDto = Partial<CreateEpisodeDto> & { id: string };
