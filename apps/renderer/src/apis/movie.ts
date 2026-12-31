import type { CreateMovieDto, MovieQueryDto, MovieVo, UpdateMovieDto } from '~/types/movie';
import type { PageVo } from '~/types/pager';

const VIDEO_MOVIE_RESOURCE = '/video-movie';

/** 空列表也要提交字段（空串），后端据此清空关联。 */
function appendIdList(body: FormData, key: string, ids: readonly string[]): void {
  if (ids.length === 0) {
    body.append(key, '');
    return;
  }

  for (const id of ids) body.append(key, id);
}

/**
 * 分页查询电影列表。
 * 支持标题模糊搜索，以及语言、国家/地区、马赛克类型、发行商、状态筛选。
 */
export function fetchMoviePage(query: MovieQueryDto): Promise<PageVo<MovieVo>> {
  return $request<PageVo<MovieVo>>(`${VIDEO_MOVIE_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询电影详情，包含标签与演员关联信息。 */
export function fetchMovieDetail(id: string): Promise<MovieVo> {
  return $request<MovieVo>(`${VIDEO_MOVIE_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 创建电影（multipart/form-data）。
 * 登记电影元数据、封面、标签与演员关联，返回电影 ID；视频文件由大文件上传模块处理。
 */
export function createMovie(payload: CreateMovieDto): Promise<string> {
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

  return $request<string>(`${VIDEO_MOVIE_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新电影（multipart/form-data）。
 * 按 ID 局部更新，未传字段保持不变；可上传新封面，tagIds / actresses 传空列表表示清空关联。
 */
export function updateMovie(payload: UpdateMovieDto): Promise<MovieVo> {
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

  return $request<MovieVo>(`${VIDEO_MOVIE_RESOURCE}/update`, {
    method: 'POST',
    body,
  });
}

/** 删除电影及其标签、演员、媒体资源、清晰度记录和封面文件；上传中或转码中返回 409。 */
export function deleteMovie(id: string): Promise<boolean> {
  return $request<boolean>(`${VIDEO_MOVIE_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}
