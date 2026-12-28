import type { Flatten } from './function-tools';

export type VideoScraper = {
  url: string;
  enabled: boolean;
  name: string;
  icon: string;
};

export type LoginConfig = {
  autoLogin: boolean;
  rememberMe: boolean;
};

export type FloatWindowPosition = {
  x: number;
  y: number;
};

export interface UploadSettings {
  sameTimeUploadCount: number;
}

export type ColorMode = 'dark' | 'light' | 'system';
export type HideHomeWindowOrExit = 'hide' | 'exit';

export type BaseUrl = {
  enableUrl: string;
  urls: string[];
};

export type AppConfig = {
  floatWindow: {
    position: FloatWindowPosition;
    show: boolean;
  };
  colorMode: ColorMode;
  hideHomeWindowOrExit: HideHomeWindowOrExit;
  uploadHugeFile: UploadSettings;
  baseUrl: BaseUrl;
  login: LoginConfig;
  videoScraper: VideoScraper[];
};

export type AppConfigFlatten = Flatten<AppConfig>;

export type AppConfigKeys = keyof AppConfigFlatten;

export type SetAbleAppConfig = Pick<
  AppConfig,
  'colorMode' | 'hideHomeWindowOrExit' | 'login' | 'floatWindow'
>;

export type SetAbleAppConfigFlatten = Flatten<SetAbleAppConfig>;
export type SetAbleAppConfigKeys = keyof SetAbleAppConfigFlatten;
