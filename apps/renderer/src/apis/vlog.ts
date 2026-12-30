import type { PageVo } from '~/types/pager';
import type { CreateVlogDto, UpdateVlogDto, VlogQueryDto, VlogVo } from '~/types/vlog';

const VIDEO_VLOG_RESOURCE = '/video-vlog';

/** 分页查询 Vlog 列表；支持标题模糊搜索，以及演员、状态精确筛选。 */
export function fetchVlogPage(query: VlogQueryDto): Promise<PageVo<VlogVo>> {
  return $request<PageVo<VlogVo>>(`${VIDEO_VLOG_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询 Vlog 详情。 */
export function fetchVlogDetail(id: string): Promise<VlogVo> {
  return $request<VlogVo>(`${VIDEO_VLOG_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 创建 Vlog（multipart/form-data）。
 * 登记 Vlog 元数据并上传封面，返回 Vlog ID。
 */
export function createVlog(payload: CreateVlogDto): Promise<string> {
  const body = new FormData();
  body.append('actressId', payload.actressId);
  body.append('title', payload.title);
  if (payload.description !== undefined) body.append('description', payload.description);
  body.append('coverFile', payload.coverFile);
  if (payload.durationSeconds !== undefined) {
    body.append('durationSeconds', String(payload.durationSeconds));
  }
  if (payload.publishedAt !== undefined) body.append('publishedAt', payload.publishedAt);

  return $request<string>(`${VIDEO_VLOG_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新 Vlog（multipart/form-data）。
 * 按 ID 局部更新，未传字段保持不变；可上传新封面，description 传空串表示清空。
 */
export function updateVlog(payload: UpdateVlogDto): Promise<VlogVo> {
  const body = new FormData();
  body.append('id', payload.id);
  if (payload.actressId !== undefined) body.append('actressId', payload.actressId);
  if (payload.title !== undefined) body.append('title', payload.title);
  if (payload.description !== undefined) body.append('description', payload.description);
  if (payload.coverFile !== undefined) body.append('coverFile', payload.coverFile);
  if (payload.durationSeconds !== undefined) {
    body.append('durationSeconds', String(payload.durationSeconds));
  }
  if (payload.publishedAt !== undefined) body.append('publishedAt', payload.publishedAt);

  return $request<VlogVo>(`${VIDEO_VLOG_RESOURCE}/update`, {
    method: 'POST',
    body,
  });
}

/** 删除 Vlog 及其媒体资源、清晰度记录和封面文件。 */
export function deleteVlog(id: string): Promise<boolean> {
  return $request<boolean>(`${VIDEO_VLOG_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}
