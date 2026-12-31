import type { PageVo } from '~/types/pager';
import type {
  CreateEpisodeDto,
  CreateSeriesDto,
  EpisodeQueryDto,
  EpisodeVo,
  SeriesQueryDto,
  SeriesVo,
  UpdateEpisodeDto,
  UpdateSeriesDto,
} from '~/types/videoSeries';

const SERIES_RESOURCE = '/video-series';
const EPISODE_RESOURCE = '/video-episode';

/** 空列表也要提交字段（空串），后端据此清空关联。 */
function appendIdList(body: FormData, key: string, ids: readonly string[]): void {
  if (ids.length === 0) {
    body.append(key, '');
    return;
  }

  for (const id of ids) body.append(key, id);
}

/**
 * 分页查询剧集列表。
 * 支持标题模糊搜索，以及语言、国家/地区、马赛克类型、发行商筛选。
 */
export function fetchVideoSeriesPage(query: SeriesQueryDto): Promise<PageVo<SeriesVo>> {
  return $request<PageVo<SeriesVo>>(`${SERIES_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询剧集详情，包含标签与演员关联。 */
export function fetchVideoSeriesDetail(id: string): Promise<SeriesVo> {
  return $request<SeriesVo>(`${SERIES_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 创建剧集（multipart/form-data）。
 * 登记剧集元数据、封面、标签与演员关联，返回剧集 ID。
 */
export function createVideoSeries(payload: CreateSeriesDto): Promise<number> {
  const body = new FormData();
  body.append('title', payload.title);
  body.append('serialNumber', payload.serialNumber);
  if (payload.description !== undefined) body.append('description', payload.description);
  body.append('coverFile', payload.coverFile);
  body.append('languageId', payload.languageId);
  body.append('countryId', payload.countryId);
  if (payload.rating !== undefined) body.append('rating', String(payload.rating));
  if (payload.mosaicTypeId !== undefined) body.append('mosaicTypeId', payload.mosaicTypeId);
  if (payload.publisherId !== undefined) body.append('publisherId', payload.publisherId);
  if (payload.releaseAt !== undefined) body.append('releaseAt', payload.releaseAt);
  if (payload.tagIds !== undefined && payload.tagIds.length > 0) {
    appendIdList(body, 'tagIds', payload.tagIds);
  }
  if (payload.actresses !== undefined && payload.actresses.length > 0) {
    appendIdList(body, 'actresses', payload.actresses);
  }

  return $request<number>(`${SERIES_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新剧集（multipart/form-data）。
 * 按 ID 局部更新，未传字段保持不变；可上传新封面，tagIds / actresses 传空列表表示清空关联。
 */
export function updateVideoSeries(payload: UpdateSeriesDto): Promise<SeriesVo> {
  const body = new FormData();
  body.append('id', payload.id);
  if (payload.title !== undefined) body.append('title', payload.title);
  if (payload.serialNumber !== undefined) body.append('serialNumber', payload.serialNumber);
  if (payload.description !== undefined) body.append('description', payload.description);
  if (payload.coverFile !== undefined) body.append('coverFile', payload.coverFile);
  if (payload.languageId !== undefined) body.append('languageId', payload.languageId);
  if (payload.countryId !== undefined) body.append('countryId', payload.countryId);
  if (payload.rating !== undefined) body.append('rating', String(payload.rating));
  if (payload.mosaicTypeId !== undefined) body.append('mosaicTypeId', payload.mosaicTypeId);
  if (payload.publisherId !== undefined) body.append('publisherId', payload.publisherId);
  if (payload.releaseAt !== undefined) body.append('releaseAt', payload.releaseAt);
  if (payload.tagIds !== undefined) appendIdList(body, 'tagIds', payload.tagIds);
  if (payload.actresses !== undefined) appendIdList(body, 'actresses', payload.actresses);

  return $request<SeriesVo>(`${SERIES_RESOURCE}/update`, {
    method: 'POST',
    body,
  });
}

/** 删除剧集及其标签、演员关联、分集、媒体资源记录和封面文件。 */
export function deleteVideoSeries(id: string): Promise<boolean> {
  return $request<boolean>(`${SERIES_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}

/** 分页查询分集列表；支持按所属剧集筛选与标题模糊搜索，按创建时间升序。 */
export function fetchVideoEpisodePage(query: EpisodeQueryDto): Promise<PageVo<EpisodeVo>> {
  return $request<PageVo<EpisodeVo>>(`${EPISODE_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询分集详情。 */
export function fetchVideoEpisodeDetail(id: string): Promise<EpisodeVo> {
  return $request<EpisodeVo>(`${EPISODE_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 创建分集（multipart/form-data）。
 * 在指定剧集下创建分集元数据，可选上传剧照文件，返回分集 ID。
 */
export function createVideoEpisode(payload: CreateEpisodeDto): Promise<string> {
  const body = new FormData();
  body.append('seriesId', payload.seriesId);
  body.append('title', payload.title);
  body.append('episodeNumber', payload.episodeNumber);
  if (payload.stillFile !== undefined) body.append('stillFile', payload.stillFile);

  return $request<string>(`${EPISODE_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新分集（multipart/form-data）。
 * 按 ID 局部更新，未传字段保持不变，可更换所属剧集与剧照。
 */
export function updateVideoEpisode(payload: UpdateEpisodeDto): Promise<EpisodeVo> {
  const body = new FormData();
  body.append('id', payload.id);
  if (payload.seriesId !== undefined) body.append('seriesId', payload.seriesId);
  if (payload.title !== undefined) body.append('title', payload.title);
  if (payload.episodeNumber !== undefined) body.append('episodeNumber', payload.episodeNumber);
  if (payload.stillFile !== undefined) body.append('stillFile', payload.stillFile);

  return $request<EpisodeVo>(`${EPISODE_RESOURCE}/update`, {
    method: 'POST',
    body,
  });
}

/** 删除分集及其媒体资源、清晰度记录与剧照文件，并刷新剧集总集数。 */
export function deleteVideoEpisode(id: string): Promise<boolean> {
  return $request<boolean>(`${EPISODE_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}
