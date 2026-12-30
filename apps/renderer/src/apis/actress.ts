import type {
  Actress,
  ActressQueryDto,
  ActressType,
  ActressTypeQueryDto,
  CreateActressDto,
  CreateActressTypeDto,
  UpdateActressDto,
  UpdateActressTypeDto,
  UploadActressAvatarDto,
} from '~/types/actress';
import type { PageVo } from '~/types/pager';

const ACTRESS_RESOURCE = '/actress';
const ACTRESS_TYPE_RESOURCE = '/actress-type';

/**
 * 分页查询演员列表。
 * 支持姓名模糊搜索、类型与国家/地区精确筛选；按 sort 升序、创建时间倒序。
 */
export function fetchActressPage(query: ActressQueryDto): Promise<PageVo<Actress>> {
  return $request<PageVo<Actress>>(`${ACTRESS_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询演员详情；不返回头像在服务端的绝对路径。 */
export function fetchActressDetail(id: string): Promise<Actress> {
  return $request<Actress>(`${ACTRESS_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/**
 * 创建演员（multipart/form-data）。
 * 可选上传头像文件（jpg/jpeg/png/gif/webp，最大 5MB）；演员类型必须存在。
 */
export function createActress(payload: CreateActressDto): Promise<Actress> {
  const body = new FormData();
  body.append('name', payload.name);
  if (payload.type !== undefined) body.append('type', payload.type);
  if (payload.country !== undefined) body.append('country', payload.country);
  if (payload.sort !== undefined) body.append('sort', String(payload.sort));
  if (payload.avatar !== undefined) body.append('avatar', payload.avatar);

  return $request<Actress>(`${ACTRESS_RESOURCE}/create`, {
    method: 'POST',
    body,
  });
}

/**
 * 更新演员。
 * 按 ID 局部更新，未传字段保持不变；type、country、avatarUrl 传空串表示清空。
 */
export function updateActress(payload: UpdateActressDto): Promise<Actress> {
  return $request<Actress>(`${ACTRESS_RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });
}

/**
 * 上传或更换演员头像（multipart/form-data）。
 * 支持 jpg/jpeg/png/gif/webp，最大 5MB；更新后清理旧头像文件。
 */
export function uploadActressAvatar(payload: UploadActressAvatarDto): Promise<Actress> {
  const body = new FormData();
  body.append('id', payload.id);
  body.append('file', payload.file);

  return $request<Actress>(`${ACTRESS_RESOURCE}/uploadAvatar`, {
    method: 'POST',
    body,
  });
}

/** 删除演员及其视频关联记录并清理头像文件；已关联写真集时拒绝删除。 */
export function deleteActress(id: string): Promise<boolean> {
  return $request<boolean>(`${ACTRESS_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}

/** 分页查询演员类型列表；支持名称模糊搜索，按创建时间升序。 */
export function fetchActressTypePage(query: ActressTypeQueryDto): Promise<PageVo<ActressType>> {
  return $request<PageVo<ActressType>>(`${ACTRESS_TYPE_RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });
}

/** 查询演员类型详情。 */
export function fetchActressTypeDetail(id: string): Promise<ActressType> {
  return $request<ActressType>(`${ACTRESS_TYPE_RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });
}

/** 创建演员类型；名称不能重复。 */
export function createActressType(payload: CreateActressTypeDto): Promise<ActressType> {
  return $request<ActressType>(`${ACTRESS_TYPE_RESOURCE}/create`, {
    method: 'POST',
    body: payload,
  });
}

/** 更新演员类型名称；名称不能与其他类型重复。 */
export function updateActressType(payload: UpdateActressTypeDto): Promise<ActressType> {
  return $request<ActressType>(`${ACTRESS_TYPE_RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });
}

/** 删除演员类型；仍被演员引用时拒绝删除。 */
export function deleteActressType(id: string): Promise<boolean> {
  return $request<boolean>(`${ACTRESS_TYPE_RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });
}
