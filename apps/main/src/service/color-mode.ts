import { nativeTheme, session } from 'electron';

export async function initColorMode() {
  await session.defaultSession.cookies.set({
    url: BASE_URL_PATH,
    path: '/',
    name: COLOR_MODEL_KEY,
    value: await getColorModel(),
  });
}

export async function getColorModel() {
  // 用户偏好持久化在运行时配置（amy-setting.json）；未切换过时为 system，跟随系统主题
  const userSetColorModel = getAppConfig('colorMode');

  let colorModel;

  if (userSetColorModel === 'system') {
    const isDark = nativeTheme.shouldUseDarkColors;

    colorModel = isDark ? 'dark' : 'light';
  } else {
    colorModel = userSetColorModel;
  }

  return colorModel;
}

export async function isDark() {
  return (await getColorModel()) === 'dark';
}
