import { loadEnv } from '@admv-station/shared';
import type { Configuration } from 'electron-builder';

loadEnv();

const AppName = process.env['ADMV_APP_NAME'];
const AppNameCamel = AppName?.toLowerCase().replaceAll(' ', '-');

const UPDATE_BASE_URL = process.env['ADMV_UPGRADE_URL'];

/**
 * generic 更新源。`${arch}` 是 electron-builder 的宏，打包时按目标架构
 * （x64 / arm64）展开并写入 resources/app-update.yml。
 */
function createPublishConfig(platform: 'win32' | 'linux' | 'mac') {
  return [
    {
      provider: 'generic' as const,
      url: `${UPDATE_BASE_URL}app/${encodeURIComponent(AppName ?? '')}/${platform}/\${arch}/`,
    },
  ];
}

export default {
  appId: process.env['AMY_APP_ID'],
  productName: AppName,
  // 打包后的 package.json 也要带 productName：Electron 用它算 app.getName()，
  // 进而决定默认的 userData / crashDumps 路径（否则退回 package.json 的 name，
  // 也就是 `@admv-station/main-process`）。运行时的目录解析见 src/app/user-data.ts。
  extraMetadata: {
    productName: AppName,
  },
  directories: {
    buildResources: 'build',
  },
  electronDownload: {
    mirror: 'https://npmmirror.com/mirrors/electron/',
  },
  files: [
    '!**/.vscode/*',
    '!src/*',
    '!scripts/*',
    '!electron.vite.config.{js,ts,mjs,cjs}',
    '!electron-builder.config.{js,ts,mjs,cjs}',
    '!{.eslintcache,eslint.config.mjs,.prettierignore,.prettierrc.yaml,dev-app-update.yml,CHANGELOG.md,README.md}',
    '!{.env,.env.*,.npmrc,pnpm-lock.yaml}',
    '!{tsconfig.json,tsconfig.node.json,tsconfig.web.json}',
    { from: 'build/script', to: 'script' },
    { from: '../renderer/.output', to: 'renderer' },
  ],
  asarUnpack: ['resources/**'],
  extraResources: [
    // 托盘图标必须落在 asar 之外：nativeImage.createFromPath 读不了包内路径，
    // 而 build/ 是 buildResources 目录，默认不会被打进安装包
    { from: 'build/icons/win/favicon.ico', to: 'icons/tray.ico' },
    { from: 'build/icons/png/24x24.png', to: 'icons/tray.png' },
  ],
  win: {
    executableName: process.env['AMY_APP_NAME'],
    icon: 'build/icons/win/favicon.ico',
    publish: createPublishConfig('win32'),
  },
  nsis: {
    include: 'build/installer.nsh',
    artifactName: AppNameCamel + '-${version}-setup.${ext}',
    shortcutName: '${productName}',
    uninstallDisplayName: '${productName}',
    createDesktopShortcut: 'always',
    oneClick: false,
    allowToChangeInstallationDirectory: true,
    differentialPackage: 'store-asar',
    // 向导视觉：品牌侧栏 / 顶栏位图，文案见 build/installer.nsh
    installerHeader: 'build/installerHeader.bmp',
    installerSidebar: 'build/installerSidebar.bmp',
    // 应用只有中文界面，安装向导固定简体中文，避免中英混排
    installerLanguages: ['zh_CN'],
  },
  linux: {
    target: ['AppImage', 'deb'],
    executableName: AppNameCamel,
    icon: 'build/icons/png',
    maintainer: AppNameCamel,
    category: 'Utility',
    publish: createPublishConfig('linux'),
  },
  deb: {
    artifactName: AppNameCamel + '_${version}_${arch}.${ext}',
  },
  npmRebuild: false,
} satisfies Configuration;
