/** 视频文件表单值：选中的本地文件，清空后为 null。 */
export type VideoValue = File | null;

export const VIDEO_ACCEPT =
  'video/*,.mp4,.mkv,.mov,.avi,.wmv,.flv,.webm,.m4v,.mpeg,.mpg,.ts,.m2ts,.3gp';

export const VIDEO_HINT = 'MP4、MKV、MOV 等常见视频格式';

const ALLOWED_VIDEO_EXTENSIONS = new Set([
  'mp4',
  'mkv',
  'mov',
  'avi',
  'wmv',
  'flv',
  'webm',
  'm4v',
  'mpeg',
  'mpg',
  'ts',
  'm2ts',
  '3gp',
]);

/** 不合法时返回可直接展示给用户的提示，合法时返回空字符串。 */
export function validateVideoFile(file: File): string {
  if (file.size <= 0) return '视频文件不能为空';

  const dotIndex = file.name.lastIndexOf('.');
  const extension = dotIndex >= 0 ? file.name.slice(dotIndex + 1).toLowerCase() : '';
  if (!ALLOWED_VIDEO_EXTENSIONS.has(extension) && !file.type.startsWith('video/')) {
    return '请选择视频文件';
  }

  return '';
}
