import { $request } from '~/composables/useRequest';

/** 演员列表/详情里的创建人信息，对应后端 User 实体中界面需要的字段。 */
export interface ActressCreatorVo {
  id: string;
  username: string;
  nickname: string;
}

export interface ActressVo {
  id: string;
  name: string;
  avatarUrl: string;
  type: string;
  country: string;
  sort: number;
  createdAt: string;
  createdBy: ActressCreatorVo | null;
}

export interface ActressPageVo {
  records: ActressVo[];
  pageNumber: number;
  pageSize: number;
  totalPage: number;
  totalRow: number;
}

export interface ActressQueryDto {
  pageNumber: number;
  pageSize: number;
  keyword?: string;
  type?: string;
  country?: string;
}

export interface CreateActressDto {
  name: string;
  type?: string;
  country?: string;
  sort?: number;
  avatar?: File;
}

export interface UpdateActressDto {
  id: string;
  name?: string;
  /** 传空串表示清空头像，未传保持原值。 */
  avatarUrl?: string;
  type?: string;
  country?: string;
  sort?: number;
}

export interface UploadActressAvatarDto {
  id: string;
  file: File;
}

export const ACTRESS_AVATAR_ACCEPT =
  'image/jpeg,image/png,image/gif,image/webp,.jpg,.jpeg,.png,.gif,.webp';

export const ACTRESS_AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export const ACTRESS_AVATAR_HINT = 'JPG、PNG、GIF、WebP，不超过 5MB';

const RESOURCE = '/actress';

const ALLOWED_AVATAR_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** 与后端 ActressAvatarStorage 的校验保持一致，提交前先拦下不合法的文件。 */
export function validateActressAvatar(file: File): string {
  if (file.size <= 0) return '头像文件不能为空';
  if (file.size > ACTRESS_AVATAR_MAX_BYTES) return '头像不能超过 5MB';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_AVATAR_EXTENSIONS.has(extension)) {
    return '头像仅支持 JPG、PNG、GIF、WebP';
  }

  return '';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function readString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function parseCreator(value: unknown): ActressCreatorVo | null {
  if (typeof value === 'string') {
    const username = value.trim();
    return username ? { id: '', username, nickname: '' } : null;
  }

  if (!isRecord(value)) return null;

  const creator: ActressCreatorVo = {
    id: readString(value.id),
    username: readString(value.username),
    nickname: readString(value.nickname),
  };

  return creator.id || creator.username || creator.nickname ? creator : null;
}

function parseActress(value: unknown): ActressVo {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.name !== 'string') {
    throw new Error('演员数据格式异常');
  }

  return {
    id: value.id,
    name: value.name,
    avatarUrl: readString(value.avatarUrl),
    type: readString(value.type),
    country: readString(value.country),
    sort: isFiniteNumber(value.sort) ? value.sort : 0,
    createdAt: readString(value.createdAt),
    createdBy: parseCreator(value.createdBy),
  };
}

function parseActressPage(value: unknown): ActressPageVo {
  if (
    !isRecord(value) ||
    !Array.isArray(value.records) ||
    !isFiniteNumber(value.pageNumber) ||
    !isFiniteNumber(value.pageSize) ||
    !isFiniteNumber(value.totalPage) ||
    !isFiniteNumber(value.totalRow)
  ) {
    throw new Error('演员列表数据格式异常');
  }

  return {
    records: value.records.map((item: unknown) => parseActress(item)),
    pageNumber: value.pageNumber,
    pageSize: value.pageSize,
    totalPage: value.totalPage,
    totalRow: value.totalRow,
  };
}

export async function fetchActressPage(query: ActressQueryDto): Promise<ActressPageVo> {
  const data = await $request<unknown>(`${RESOURCE}/getList`, {
    method: 'POST',
    body: query,
  });

  return parseActressPage(data);
}

export async function fetchActressDetail(id: string): Promise<ActressVo> {
  const data = await $request<unknown>(`${RESOURCE}/getDetail`, {
    method: 'POST',
    body: { id },
  });

  return parseActress(data);
}

export async function createActress(payload: CreateActressDto): Promise<ActressVo> {
  const body = new FormData();
  body.append('name', payload.name);
  if (payload.type) body.append('type', payload.type);
  if (payload.country) body.append('country', payload.country);
  if (payload.sort !== undefined) body.append('sort', String(payload.sort));
  if (payload.avatar) body.append('avatar', payload.avatar, payload.avatar.name);

  const data = await $request<unknown>(`${RESOURCE}/create`, {
    method: 'POST',
    body,
  });

  return parseActress(data);
}

export async function updateActress(payload: UpdateActressDto): Promise<ActressVo> {
  const data = await $request<unknown>(`${RESOURCE}/update`, {
    method: 'POST',
    body: payload,
  });

  return parseActress(data);
}

export async function uploadActressAvatar(payload: UploadActressAvatarDto): Promise<ActressVo> {
  const body = new FormData();
  body.append('id', payload.id);
  body.append('file', payload.file, payload.file.name);

  const data = await $request<unknown>(`${RESOURCE}/uploadAvatar`, {
    method: 'POST',
    body,
  });

  return parseActress(data);
}

export async function deleteActress(id: string): Promise<boolean> {
  const data = await $request<unknown>(`${RESOURCE}/delete`, {
    method: 'POST',
    body: { id },
  });

  if (typeof data !== 'boolean') {
    throw new Error('演员删除结果格式异常');
  }

  return data;
}

/**
 * 后端业务错误统一是 `{ code, message, path }`，而 `$fetch` 抛出的错误
 * 会把响应体放在 `data` 上。只把可读的 message 透出给界面，避免把整页
 * HTML 错误响应当成提示文案。
 */
export function getActressErrorMessage(error: unknown, fallback: string): string {
  if (isRecord(error)) {
    if (error.statusCode === 401 || error.status === 401) {
      return '登录已失效，请重新登录';
    }

    const body = error.data;
    if (isRecord(body) && typeof body.message === 'string' && body.message.trim()) {
      return body.message.trim();
    }

    // HTTP 错误但响应体不是后端的业务 JSON（例如容器返回的 HTML 500）时，
    // error.message 是 "[POST] ... 500" 这类技术细节，不直接给用户看。
    if (typeof error.statusCode === 'number' || typeof error.status === 'number') {
      return fallback;
    }

    if (typeof error.message === 'string' && error.message.trim()) {
      return error.message.trim();
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}
