<script setup lang="ts">
import type { ColorMode, HideHomeWindowOrExit } from '@admv-station/shared-types';
import { usePreferredDark } from '@vueuse/core';
import MainContainer from '~/components/layout/MainContainer.vue';
import SettingsCard from '~/components/settings/SettingsCard.vue';
import SettingsCloseBehavior from '~/components/settings/SettingsCloseBehavior.vue';
import SettingsLoadError from '~/components/settings/SettingsLoadError.vue';
import SettingsSkeleton from '~/components/settings/SettingsSkeleton.vue';
import SettingsSwitchRow from '~/components/settings/SettingsSwitchRow.vue';
import SettingsThemePicker from '~/components/settings/SettingsThemePicker.vue';
import { useColorMode } from '~/composables/useColorMode';

useHead({ title: '设置 · ADMV STATION' });

const colorModeSetting = useAppSettings('colorMode');
const rememberMeSetting = useAppSettings('login.rememberMe');
const autoLoginSetting = useAppSettings('login.autoLogin');
const floatWindowSetting = useAppSettings('floatWindow.show');
const closeBehaviorSetting = useAppSettings('hideHomeWindowOrExit');

const settingStates = [
  colorModeSetting,
  rememberMeSetting,
  autoLoginSetting,
  floatWindowSetting,
  closeBehaviorSetting,
];

const isLoading = computed(() => settingStates.some((state) => state.loading.value));
const loadError = computed(
  () => settingStates.find((state) => state.error.value !== '')?.error.value ?? '',
);
const isLoaded = computed(() => settingStates.every((state) => state.value.value !== undefined));
const isReady = computed(() => isLoaded.value && !isLoading.value && loadError.value === '');

const themePreference = computed<ColorMode>({
  get: () => colorModeSetting.value.value ?? 'system',
  set: (mode) => {
    colorModeSetting.value.value = mode;
  },
});

const rememberPassword = computed<boolean>({
  get: () => rememberMeSetting.value.value === true,
  set: (enabled) => {
    rememberMeSetting.value.value = enabled;
    if (!enabled) autoLoginSetting.value.value = false;
  },
});

const autoLoginEnabled = computed<boolean>({
  get: () => rememberMeSetting.value.value === true && autoLoginSetting.value.value === true,
  set: (enabled) => {
    if (enabled) rememberMeSetting.value.value = true;
    autoLoginSetting.value.value = enabled;
  },
});

const floatWindowEnabled = computed<boolean>({
  get: () => floatWindowSetting.value.value === true,
  set: (enabled) => {
    floatWindowSetting.value.value = enabled;
  },
});

const closeBehavior = computed<HideHomeWindowOrExit>({
  get: () => closeBehaviorSetting.value.value ?? 'hide',
  set: (value) => {
    closeBehaviorSetting.value.value = value;
  },
});

const THEME_META: Record<ColorMode, { label: string; icon: string; hint: string }> = {
  light: { label: '浅色', icon: 'solar:sun-outline', hint: '始终使用浅色外观' },
  dark: { label: '深色', icon: 'solar:moon-outline', hint: '始终使用深色外观' },
  system: { label: '跟随系统', icon: 'solar:monitor-outline', hint: '随系统外观自动切换' },
};

const themeSummary = computed(() => THEME_META[themePreference.value].label);
const themeIcon = computed(() => THEME_META[themePreference.value].icon);
const themeHint = computed(() => THEME_META[themePreference.value].hint);
const loginSummary = computed(() => {
  if (!rememberPassword.value) return '不保存登录信息';
  return autoLoginEnabled.value ? '自动登录已开启' : '仅记住密码';
});
const floatWindowSummary = computed(() => (floatWindowEnabled.value ? '已开启' : '已关闭'));
const closeSummary = computed(() => (closeBehavior.value === 'hide' ? '最小化到托盘' : '退出应用'));

// 自动登录必须建立在记住密码之上；历史配置若只剩 autoLogin=true，载入后拉回一致状态。
watch(isLoaded, (loaded) => {
  if (!loaded) return;
  if (autoLoginSetting.value.value === true && rememberMeSetting.value.value !== true) {
    autoLoginSetting.value.value = false;
  }
});

const { colorMode: resolvedColorMode } = useColorMode();
const prefersDark = usePreferredDark();

// 主进程只在启动时解析 system，运行中切到「跟随系统」要立即按当前系统外观应用主题。
watch(
  [() => colorModeSetting.value.value, prefersDark],
  ([mode, dark]) => {
    if (mode === undefined) return;
    const resolved = mode === 'system' ? (dark ? 'dark' : 'light') : mode;
    if (resolvedColorMode.value !== resolved) resolvedColorMode.value = resolved;
  },
  { immediate: true },
);

// 左侧栏的主题按钮也会直接切换主题并写回配置；cookie 变化时同步回本页的选中项。
watch(resolvedColorMode, (resolved) => {
  if (resolved !== 'dark' && resolved !== 'light') return;
  const preference = colorModeSetting.value.value;
  if (preference === undefined) return;
  const expected = preference === 'system' ? (prefersDark.value ? 'dark' : 'light') : preference;
  if (resolved !== expected) colorModeSetting.value.value = resolved;
});

function reloadSettings(): void {
  void Promise.all(settingStates.map((state) => state.reload()));
}
</script>

<template>
  <MainContainer>
    <main class="settings-page" :aria-busy="isLoading">
      <header class="settings-page__header">
        <h1 class="settings-page__title">设置</h1>
        <span class="settings-page__saved">
          <span class="settings-page__saved-dot" aria-hidden="true"></span>
          更改会自动保存
        </span>
      </header>

      <div class="settings-content">
        <div v-if="isReady" class="settings-grid">
          <section
            id="settings-appearance"
            class="settings-hero"
            aria-labelledby="settings-appearance-title"
          >
            <header class="settings-hero__header">
              <div class="settings-hero__copy">
                <div class="settings-hero__eyebrow">
                  <UIcon name="solar:palette-outline" size="16" aria-hidden="true" />
                  <h2 id="settings-appearance-title" class="settings-hero__title">外观</h2>
                </div>
                <p class="settings-hero__value">{{ themeSummary }}</p>
                <p class="settings-hero__hint">{{ themeHint }}</p>
              </div>

              <span class="settings-hero__art" aria-hidden="true">
                <UIcon :name="themeIcon" size="42" />
              </span>
            </header>

            <SettingsThemePicker v-model="themePreference" />
          </section>

          <SettingsCard id="settings-login" title="登录" icon="solar:user-outline">
            <template #aside>{{ loginSummary }}</template>
            <div class="settings-login">
              <div class="settings-login__row">
                <SettingsSwitchRow v-model="rememberPassword" label="记住密码" />
              </div>
              <div class="settings-login__row">
                <SettingsSwitchRow
                  v-model="autoLoginEnabled"
                  label="自动登录"
                  :description="rememberPassword ? '下次启动自动登录' : '需要先开启记住密码'"
                  :disabled="!rememberPassword"
                />
              </div>
            </div>
          </SettingsCard>

          <SettingsCard id="settings-float-window" title="悬浮窗" icon="solar:pip-outline">
            <template #aside>{{ floatWindowSummary }}</template>
            <SettingsSwitchRow
              v-model="floatWindowEnabled"
              label="显示悬浮窗"
              description="在桌面显示"
            />
            <p class="settings-float-note">
              <UIcon
                name="solar:upload-square-broken"
                size="16"
                class="settings-float-note__icon"
                aria-hidden="true"
              />
              <span>拖入视频即可快速上传</span>
            </p>
          </SettingsCard>

          <SettingsCard
            id="settings-window"
            title="关闭主窗口"
            icon="solar:window-frame-outline"
            class="settings-card--wide"
          >
            <template #aside>{{ closeSummary }}</template>
            <SettingsCloseBehavior v-model="closeBehavior" />
          </SettingsCard>
        </div>

        <SettingsSkeleton v-else-if="isLoading || loadError === ''" />
        <SettingsLoadError v-else :message="loadError" @retry="reloadSettings" />
      </div>
    </main>
  </MainContainer>
</template>

<style scoped lang="scss">
.settings-page {
  /* 强调色直接取应用主题主色，只在文字、描边等需要对比度的地方与墨色混合。 */
  --settings-accent: var(--ui-primary);
  --settings-accent-strong: color-mix(in srgb, var(--ui-primary) 50%, var(--settings-ink));
  --settings-accent-soft: color-mix(in srgb, var(--ui-primary) 14%, var(--settings-card-surface));
  --settings-ink: #182235;
  --settings-muted: #5b6a7e;
  --settings-card-surface: #ffffff;
  --settings-card-border: #e7edf5;
  --settings-card-shadow: 0 1px 2px rgba(16, 24, 40, 0.035);
  --settings-hero-bg: linear-gradient(
    135deg,
    color-mix(in srgb, var(--ui-primary) 22%, #ffffff) 0%,
    color-mix(in srgb, var(--ui-primary) 8%, #ffffff) 52%,
    #ffffff 100%
  );
  --settings-hero-border: color-mix(in srgb, var(--ui-primary) 30%, #e7edf5);

  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
  width: 100%;
  min-height: calc(100vh - var(--navbar-height) - 16px);
  margin: 0;
  padding: 20px;
  color: var(--settings-ink);

  .dark & {
    --settings-accent-strong: color-mix(in srgb, var(--ui-primary) 55%, var(--settings-ink));
    --settings-accent-soft: color-mix(in srgb, var(--ui-primary) 16%, var(--settings-card-surface));
    --settings-ink: #eef2f8;
    --settings-muted: #93a1b4;
    --settings-card-surface: #1e1e21;
    --settings-card-border: rgba(255, 255, 255, 0.08);
    --settings-card-shadow: 0 1px 2px rgba(0, 0, 0, 0.4);
    --settings-hero-bg: linear-gradient(
      135deg,
      color-mix(in srgb, var(--ui-primary) 20%, #1e1e21) 0%,
      color-mix(in srgb, var(--ui-primary) 9%, #1e1e21) 52%,
      #1e1e21 100%
    );
    --settings-hero-border: color-mix(in srgb, var(--ui-primary) 28%, #1e1e21);
  }

  &__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 24px;
  }

  &__title {
    margin: 0;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--settings-ink);
  }

  &__saved {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
    white-space: nowrap;
  }

  &__saved-dot {
    flex: none;
    width: 6px;
    height: 6px;
    border-radius: 999px;
    background-color: var(--settings-accent);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--settings-accent) 18%, transparent);
  }
}

.settings-content {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
}

.settings-grid {
  display: grid;
  flex: 1;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: stretch;
  gap: 16px;
}

.settings-card--wide {
  grid-column: 1 / -1;
}

.settings-hero {
  box-sizing: border-box;
  grid-column: 1 / -1;
  padding: 24px;
  border: 1px solid var(--settings-hero-border);
  border-radius: 14px;
  background: var(--settings-hero-bg);
  scroll-margin-top: 16px;

  &__header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 20px;
  }

  &__copy {
    min-width: 0;
  }

  &__eyebrow {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--settings-muted);
  }

  &__title {
    margin: 0;
    font-size: 14px;
    font-weight: 500;
    line-height: 1.4;
    color: inherit;
  }

  &__value {
    margin: 8px 0 0;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.01em;
    color: var(--settings-ink);
  }

  &__hint {
    margin: 8px 0 0;
    font-size: 12px;
    line-height: 1.5;
    color: var(--settings-muted);
  }

  &__art {
    display: grid;
    flex: none;
    place-items: center;
    width: 64px;
    height: 64px;
    border-radius: 16px;
    background-color: color-mix(in srgb, var(--settings-accent) 14%, var(--settings-card-surface));
    color: var(--settings-accent-strong);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--settings-accent-strong) 22%, transparent);
  }
}

.settings-login {
  display: flex;
  flex-direction: column;

  &__row {
    padding: 12px 0;
  }

  &__row:first-child {
    padding-top: 0;
  }

  &__row:last-child {
    padding-bottom: 0;
  }

  &__row + &__row {
    border-top: 1px solid var(--settings-card-border);
  }
}

.settings-float-note {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 16px 0 0;
  padding: 12px 14px;
  border-radius: 10px;
  background-color: var(--settings-accent-soft);
  color: var(--settings-accent-strong);
  font-size: 12px;
  line-height: 1.5;

  &__icon {
    flex: none;
    color: var(--settings-accent-strong);
  }
}

@media (max-width: 980px) {
  .settings-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .settings-card--wide {
    grid-column: auto;
  }
}

@media (max-width: 640px) {
  .settings-page {
    padding: 16px;
  }

  .settings-hero {
    padding: 16px;

    &__value {
      font-size: 21px;
    }

    &__art {
      width: 56px;
      height: 56px;
    }
  }
}
</style>
