import type { PageVo } from '~/types/pager';
import type {
  CreateVideoMosaicTypeDto,
  CreateVideoPublisherDto,
  CreateVideoTagDto,
  UpdateVideoMosaicTypeDto,
  UpdateVideoPublisherDto,
  UpdateVideoTagDto,
  VideoMosaicType,
  VideoMosaicTypeQueryDto,
  VideoPublisher,
  VideoPublisherQueryDto,
  VideoTag,
  VideoTagQueryDto,
} from '~/types/videoAddition';

const VIDEO_TAG_RESOURCE = '/video-tag';
const VIDEO_PUBLISHER_RESOURCE = '/video-publisher';
const VIDEO_MOSAIC_TYPE_RESOURCE = '/video-mosaic-type';

/** 分页查询视频标签列表；支持标签名称模糊搜索，按 sortOrder 升序、创建时间倒序。 */
export function fetchVideoTagPage(query: VideoTagQueryDto): Promise<PageVo<VideoTag>> {
  return $request<PageVo<VideoTag>>(`${VIDEO_TAG_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询视频标签详情。 */
export function fetchVideoTagDetail(id: string): Promise<VideoTag> {
  return $request<VideoTag>(`${VIDEO_TAG_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/** 创建视频标签；标签名称不能重复，sortOrder 未传时默认 0。 */
export function createVideoTag(payload: CreateVideoTagDto): Promise<VideoTag> {
  return $request<VideoTag>(`${VIDEO_TAG_RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });
}

/**
 * 更新视频标签。
 * 按 ID 局部更新，未传字段保持不变；description、color 传空串表示清空。
 */
export function updateVideoTag(payload: UpdateVideoTagDto): Promise<VideoTag> {
  return $request<VideoTag>(`${VIDEO_TAG_RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });
}

/** 删除视频标签；标签仍被视频引用时拒绝删除。 */
export function deleteVideoTag(id: string): Promise<boolean> {
  return $request<boolean>(`${VIDEO_TAG_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}

/** 分页查询发行商列表；支持发行商名称模糊搜索，按创建时间倒序。 */
export function fetchVideoPublisherPage(
  query: VideoPublisherQueryDto,
): Promise<PageVo<VideoPublisher>> {
  return $request<PageVo<VideoPublisher>>(`${VIDEO_PUBLISHER_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询发行商详情；createdBy 为创建人用户信息。 */
export function fetchVideoPublisherDetail(id: string): Promise<VideoPublisher> {
  return $request<VideoPublisher>(`${VIDEO_PUBLISHER_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/** 创建发行商；发行商名称不能重复。 */
export function createVideoPublisher(payload: CreateVideoPublisherDto): Promise<VideoPublisher> {
  return $request<VideoPublisher>(`${VIDEO_PUBLISHER_RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });
}

/**
 * 更新发行商。
 * 按 ID 局部更新，未传字段保持不变；description 传空串表示清空。
 */
export function updateVideoPublisher(payload: UpdateVideoPublisherDto): Promise<VideoPublisher> {
  return $request<VideoPublisher>(`${VIDEO_PUBLISHER_RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });
}

/** 删除发行商；仍被电影或剧集引用时拒绝删除。 */
export function deleteVideoPublisher(id: string): Promise<boolean> {
  return $request<boolean>(`${VIDEO_PUBLISHER_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}

/** 分页查询马赛克类型列表；支持名称模糊搜索，按名称升序。 */
export function fetchVideoMosaicTypePage(
  query: VideoMosaicTypeQueryDto,
): Promise<PageVo<VideoMosaicType>> {
  return $request<PageVo<VideoMosaicType>>(`${VIDEO_MOSAIC_TYPE_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询马赛克类型详情。 */
export function fetchVideoMosaicTypeDetail(id: string): Promise<VideoMosaicType> {
  return $request<VideoMosaicType>(`${VIDEO_MOSAIC_TYPE_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/** 创建马赛克类型；名称不能重复。 */
export function createVideoMosaicType(payload: CreateVideoMosaicTypeDto): Promise<VideoMosaicType> {
  return $request<VideoMosaicType>(`${VIDEO_MOSAIC_TYPE_RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });
}

/** 更新马赛克类型名称；名称不能与其他类型重复。 */
export function updateVideoMosaicType(payload: UpdateVideoMosaicTypeDto): Promise<VideoMosaicType> {
  return $request<VideoMosaicType>(`${VIDEO_MOSAIC_TYPE_RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });
}

/** 删除马赛克类型；仍被电影或剧集引用时拒绝删除。 */
export function deleteVideoMosaicType(id: string): Promise<boolean> {
  return $request<boolean>(`${VIDEO_MOSAIC_TYPE_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}
