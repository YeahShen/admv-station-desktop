/**
 * 主进程 / preload / 渲染进程共用的 IPC 通道契约。
 * 只放常量与类型，不要引入 Electron / Vue 等运行时依赖。
 */

/** 渲染进程 → 主进程：单向事件（ipcMain.on） */
export enum ON_EVENT {
  OPEN_DEV_TOOLS = 'app:open-dev-tools',
  MIN_WINDOW = 'app:min-window',
  CLOSE_WINDOW = 'app:close-window',
  HID_WINDOW = 'app:hid-window',
  MAX_WINDOW = 'app:max-window',
  RESTORE_WINDOW = 'app:restore-window',
  SET_IGNORE_MOUSE_EVENTS = 'app:set-ignore-mouse-events',
  SET_FLOAT_WINDOW_POSITIONS = 'app:set-window-position',
  OPEM_MAIN_WINDOW = 'app:open-main-window',
  SET_RUNTIME_CONFIG = 'app:set-run-time-config',
  SHOW_ITEM_IN_FOLDER = 'app:show-item-in-folder',

  LOGIN = 'user:login',
  SET_USER_INFO = 'user:set-user-info',

  PLAY_VIDEO = 'mda:play-video',

  ADD_UPLOAD_TASK = 'upload:add-upload-task',

  OPEN_CREATE_MOVIE = 'video-movie:open-create',
  OPEN_CREATE_SERIES = 'video-series:open-create',
  OPEN_CREATE_VLOG = 'video-vlog:open-create',
}

/** 渲染进程 → 主进程：请求 / 响应（ipcMain.handle） */
export enum HANDLE_EVENT {
  GET_APP_CLIENT_ID = 'app:get-client-id',
  GET_SCREEN_RECT = 'app:get-screen-rect',
  GET_WINDOW_POSITIONS = 'app:get-window-position',
  GET_RUNTIME_CONFIG = 'app:get-run-time-config',
  OPEN_DIALOG = 'app:open-dialog',
  SET_VIDEO_POSTER = 'app:set-video-poster',
  TAKE_VIDEO_POSTER = 'app:take-video-poster',
  GET_USER_DETAIL = 'user:get-user-detail',

  // huge file upload
  PAUSE_UPLOAD_TASK = 'upload:pause-upload-task',
  DELETE_UPLOAD_TASK = 'upload:delete-upload-task',
  START_UPLOAD_TASK = 'upload:start-upload-task',
  GET_UPLOAD_TASKS = 'upload:get-upload-tasks',
}

/** 主进程 → 渲染进程：单向事件（webContents.send） */
export enum SEND_EVENT {
  MAIN_WINDOW_IS_MAX_SIZE = 'app:main-window-is-max-size',
  NOTIFY_MESSAGE = 'app:notify-message',

  AYNC_UPLOAD_ITEM = 'upload:sync-item',
  REPORT_UPLOAD_ERROR = 'upload:report-upload-error',

  PLAY_VIDEO = 'mda:play-video',
  VIDEO_INFO = 'mda:video-info',

  OPEN_CREATE_MOVIE = 'video-movie:open-create',
  OPEN_CREATE_SERIES = 'video-series:open-create',
  OPEN_CREATE_VLOG = 'video-vlog:open-create',

  VIDEO_CONVERSION_STATION = 'video-conversion-status',
}

/** 悬浮窗发起「上传视频」时，主窗口新建电影抽屉需要的本地文件路径。 */
export interface OpenCreateMoviePayload {
  filePath: string;
}

/** 悬浮窗发起「上传至合集」时，主窗口新建剧集抽屉需要的本地文件路径。 */
export interface OpenCreateSeriesPayload {
  filePath: string;
}

/** 悬浮窗发起「上传至Vlog」时，主窗口新建 Vlog 抽屉需要的本地文件路径。 */
export interface OpenCreateVlogPayload {
  filePath: string;
}

export type OnEventChannels = `${ON_EVENT}`;

export type HandleEventChannels = `${HANDLE_EVENT}`;

export type SendEventChannels = `${SEND_EVENT}`;
