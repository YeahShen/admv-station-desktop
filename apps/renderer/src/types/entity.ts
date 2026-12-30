/**
 * 对应服务端 common/entity 下的 Java 实体。
 * 时间字段（LocalDateTime）为 ISO-8601 字符串，Long / Integer / BigDecimal 对应 number。
 */

/** 视频状态，对应 Java VideoStatus 的 @EnumValue 值 */
export type VideoStatus = 'normal' | 'delete' | 'conversion' | 'uploading';

/** 大文件上传状态，对应 Java HugeFileUploadStatus 的 @EnumValue 值 */
export type HugeFileUploadStatus = 'uploading' | 'merge' | 'finish';

export type Country = {
  id?: string;
  code?: string;
  name?: string;
};

export type Language = {
  id?: string;
  name?: string;
};

export type Photobook = {
  id?: string;
  /** 关联 actress.id（归属表演者，可空） */
  actress?: string;
  /** 关联 user.id（上传者/作者账号，可空） */
  createByUserId?: string;
  title?: string;
  coverUrl?: string;
  imageCount?: number;
  /** 是否精选：1 是 0 否 */
  isFeatured?: number;
  viewCount?: number;
  createdAt?: string;
  updatedAt?: string;
  deletedAt?: string;
};

export type PhotobookImage = {
  id?: string;
  photobookId?: string;
  imageUrl?: string;
  thumbUrl?: string;
  /** 宽（px） */
  width?: number;
  /** 高（px） */
  height?: number;
  /** 文件大小（字节） */
  fileSize?: number;
  caption?: string;
  sort?: number;
  /** 状态：1 正常 0 隐藏 */
  status?: number;
  createdAt?: string;
};
