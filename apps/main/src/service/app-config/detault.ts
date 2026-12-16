import { type Schema } from 'electron-store';
import { screen } from 'electron';

import type {
  AppConfig,
  BaseUrl,
  FloatWindowPosition,
  LoginConfig,
  UploadSettings,
} from '@admv-station/shared-types';

export function getDefaultConfig() {
  const { width: screenWidth, height: screenHeight } = screen.getPrimaryDisplay().workAreaSize;

  const DEFAULT_FLOAT_WINDOW_POSITION: FloatWindowPosition = {
    x: Math.round(screenWidth * 0.8),
    y: Math.round(screenHeight * 0.1) - 100,
  };

  const DEFAULT_LOGIN: LoginConfig = {
    autoLogin: false,
    rememberMe: false,
  };

  const DEFAULT_UPLOAD_SETTINGS: UploadSettings = {
    sameTimeUploadCount: 3,
  };

  const DEFAULT_BASE_URL: BaseUrl = {
    enableUrl: BASE_URL,
    urls: [BASE_URL],
  };

  const schema: Schema<AppConfig> = {
    floatWindow: {
      type: 'object',
      default: {
        position: DEFAULT_FLOAT_WINDOW_POSITION,
        show: false,
      },
    },

    login: {
      type: 'object',
      default: DEFAULT_LOGIN,
      properties: {
        autoLogin: { type: 'boolean', default: DEFAULT_LOGIN.autoLogin },
        rememberMe: { type: 'boolean', default: DEFAULT_LOGIN.rememberMe },
      },
      required: ['autoLogin', 'rememberMe'],
      additionalProperties: false,
    },

    colorMode: {
      type: 'string',
      enum: ['light', 'dark', 'system'],
      default: 'system',
    },

    hideHomeWindowOrExit: {
      type: 'string',
      enum: ['hide', 'exit'],
      default: 'hide',
    },

    uploadHugeFile: {
      type: 'object',
      default: DEFAULT_UPLOAD_SETTINGS,
      properties: {
        sameTimeUploadCount: {
          type: 'number',
          default: DEFAULT_UPLOAD_SETTINGS.sameTimeUploadCount,
          minimum: 1,
          maximum: 10,
        },
      },
      required: ['sameTimeUploadCount'],
      additionalProperties: false,
    },

    baseUrl: {
      type: 'object',
      default: DEFAULT_BASE_URL,
      properties: {
        enableUrl: {
          type: 'string',
          default: DEFAULT_BASE_URL.enableUrl,
        },
        urls: {
          type: 'array',
          items: { type: 'string' },
          default: DEFAULT_BASE_URL.urls,
        },
      },
      required: ['enableUrl', 'urls'],
      additionalProperties: false,
    },
  };

  return schema;
}
