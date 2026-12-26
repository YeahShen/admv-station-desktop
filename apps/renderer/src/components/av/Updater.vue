<script setup lang="ts">
import { onClickOutside, useEventListener } from '@vueuse/core';
import type { UpdateState, UpdateStatus } from '@admv-station/shared-types';

/**
 * 登录窗右下角的更新入口。
 *
 * 检查 / 下载 / 安装全在主进程 `service/updater.ts`：app 启动 3s 后自己检查，有更新就静默下载。
 * 这里只做两件事 —— 把 `updates:state` 翻成文案与进度，以及在需要用户拍板时
 * （重启安装、失败重试）把指令送回主进程。所以它不轮询、也不拿自己的版本号去比对。
 */
const STATUS_LABELS: Record<UpdateStatus, string> = {
  disabled: '开发模式',
  idle: '未检查',
  checking: '检查中',
  available: '有新版本',
  downloading: '下载中',
  downloaded: '待安装',
  'not-available': '已是最新',
  error: '更新失败',
};

// 只有这几种状态点下去才有意义：checking / available / downloading 是主进程自己在跑，
// 期间给按钮反而会让用户以为卡住了
const ACTIONABLE_STATUS: UpdateStatus[] = ['idle', 'not-available', 'downloaded', 'error'];

const updateState = ref<UpdateState | null>(null);
const open = ref(false);
const acting = ref(false);
const rootRef = ref<HTMLElement | null>(null);
let unsubscribe: (() => void) | undefined;

const status = computed<UpdateStatus>(() => updateState.value?.status ?? 'idle');
const progress = computed(() => updateState.value?.progress ?? null);

/** 展示用的整数百分比 */
const percent = computed(() => {
  if (status.value === 'downloaded') return 100;

  const value = progress.value?.percent ?? 0;
  return Math.min(100, Math.max(0, Math.round(value)));
});

/** 进度条宽度用未取整的原始值，避免尾段一格一格地跳 */
const progressWidth = computed(() => {
  if (status.value === 'downloaded') return 100;

  const value = progress.value?.percent ?? 0;
  return Math.min(100, Math.max(0, value));
});

/** 增量下载省下的流量：fullSize 是整包大小，total 是本次真正要传的字节数 */
const savedPercent = computed(() => {
  const current = progress.value;

  if (!current?.differential || current.fullSize <= 0 || current.total <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(99, Math.round((1 - current.total / current.fullSize) * 100)));
});

const statusLabel = computed(() => (updateState.value ? STATUS_LABELS[status.value] : '读取中'));

const versionText = computed(() => {
  const current = updateState.value?.currentVersion;
  return current ? `当前 v${current}` : '';
});

const availableVersion = computed(() => {
  const version = updateState.value?.availableVersion;
  return version ? `v${version}` : '新版本';
});

const title = computed(() => {
  const version = availableVersion.value;

  const titles: Record<UpdateStatus, string> = {
    disabled: '应用更新',
    idle: '应用更新',
    checking: '正在检查更新',
    available: `发现新版本 ${version}`,
    downloading: `正在下载 ${version}`,
    downloaded: `${version} 已准备就绪`,
    'not-available': '已是最新版本',
    error: '更新没有完成',
  };

  return titles[status.value];
});

const description = computed(() => {
  const state = updateState.value;

  if (!state) return '正在读取更新状态…';

  switch (state.status) {
    case 'disabled':
      return state.message ?? '开发模式不检查更新。';
    case 'idle':
      return '启动后会自动检查，有新版本时在后台静默下载。';
    case 'checking':
      return '正在连接更新服务器…';
    case 'available':
      return '更新包即将开始下载。';
    case 'downloading':
      return '正在下载更新包…';
    case 'downloaded':
      return '重启应用即可完成安装。';
    case 'not-available':
      return '有新版本时会自动下载。';
    case 'error':
      // 状态标签已经写了「更新失败」，这里只放具体原因，不再重复一遍结论
      return state.error ?? '请稍后重试，或检查网络与代理设置。';
  }

  return '正在读取更新状态…';
});

const actionLabel = computed(() => {
  switch (status.value) {
    case 'not-available':
      return '再次检查';
    case 'downloaded':
      return '重启并安装';
    case 'error':
      return '重试';
    default:
      return '检查更新';
  }
});

const showAction = computed(() => !!updateState.value && ACTIONABLE_STATUS.includes(status.value));

const showStats = computed(() => status.value === 'downloading' && !!progress.value);

const transferredText = computed(() => formatBytes(progress.value?.transferred ?? 0));
const totalText = computed(() => formatBytes(progress.value?.total ?? 0));
const speedText = computed(() => `${formatBytes(progress.value?.bytesPerSecond ?? 0)}/s`);

/** 触发器上永远只放一个短词：面板没展开时也能看出当前在干什么 */
const triggerText = computed(() => {
  switch (status.value) {
    case 'checking':
      return '检查中';
    case 'available':
      return '发现新版本';
    case 'downloading':
      return `${percent.value}%`;
    case 'downloaded':
      return '可安装';
    case 'not-available':
      return '已是最新';
    case 'error':
      return '更新失败';
    case 'disabled':
      return '开发模式';
    default:
      return '检查更新';
  }
});

const triggerIcon = computed(() => {
  switch (status.value) {
    case 'checking':
      return 'solar:refresh-outline';
    case 'downloading':
      return 'solar:cloud-download-outline';
    case 'downloaded':
      return 'solar:restart-outline';
    case 'error':
      return 'solar:danger-triangle-outline';
    default:
      return 'solar:cloud-check-outline';
  }
});

const hasTriggerDot = computed(() => ['available', 'error'].includes(status.value));

const triggerTitle = computed(() => {
  const current = updateState.value?.currentVersion;
  return `应用更新：${statusLabel.value}${current ? `（当前 v${current}）` : ''}`;
});

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  const value = bytes / 1024 ** exponent;
  const digits = value >= 100 || exponent === 0 ? 0 : 1;

  return `${value.toFixed(digits)} ${units[exponent]}`;
}

async function handleAction(): Promise<void> {
  const api = window.electronAPI;
  const state = updateState.value;

  if (!api || !state || acting.value) return;

  acting.value = true;

  try {
    if (state.status === 'downloaded') {
      await api.installUpdate();
      return;
    }

    if (['idle', 'not-available', 'error'].includes(state.status)) {
      await api.checkForUpdates();
    }
  } catch (error) {
    // 主进程自己的失败会通过 updates:state 广播回来；这里兜的是 IPC 本身失败（窗口已销毁等）
    updateState.value = {
      ...state,
      status: 'error',
      error: error instanceof Error ? error.message : '更新指令执行失败',
    };
  } finally {
    acting.value = false;
  }
}

function closePanel(event: KeyboardEvent) {
  if (event.key === 'Escape') open.value = false;
}

onClickOutside(rootRef, () => {
  open.value = false;
});

onMounted(async () => {
  // 放到 onMounted 里：登录窗是预渲染的，setup 阶段在 Node 里跑，此时没有 window
  useEventListener(window, 'keydown', closePanel);

  const api = window.electronAPI;

  if (!api) {
    updateState.value = {
      status: 'disabled',
      currentVersion: '',
      message: '静态预览模式：更新功能仅在 Electron 桌面应用中可用。',
    };
    return;
  }

  unsubscribe = api.onUpdateState((state) => {
    updateState.value = state;
  });

  try {
    const initialState = await api.getUpdateState();

    // 等待 IPC 返回时可能已经收到更新的广播，别拿稍旧的快照盖掉它
    if (!updateState.value) updateState.value = initialState;
  } catch (error) {
    updateState.value = {
      status: 'error',
      currentVersion: '',
      error: error instanceof Error ? error.message : '无法读取更新状态',
    };
  }
});

onBeforeUnmount(() => {
  unsubscribe?.();
});
</script>

<template>
  <div
    ref="rootRef"
    class="login-updater"
    :data-status="status"
    :style="{ '--updater-progress': `${progressWidth}%` }"
  >
    <button
      type="button"
      class="login-updater__trigger"
      :title="triggerTitle"
      :aria-label="triggerTitle"
      aria-haspopup="dialog"
      :aria-expanded="open"
      aria-controls="login-updater-panel"
      @click="open = !open"
    >
      <span class="login-updater__fill" aria-hidden="true"></span>

      <NuxtIcon
        :name="triggerIcon"
        :size="14"
        class="login-updater__icon"
        :class="{ 'is-spinning': status === 'checking' }"
        aria-hidden="true"
      />

      <span class="login-updater__label">{{ triggerText }}</span>

      <span v-if="hasTriggerDot" class="login-updater__dot" aria-hidden="true"></span>
    </button>

    <Transition name="login-updater-panel">
      <div
        v-if="open"
        id="login-updater-panel"
        class="login-updater__panel"
        role="dialog"
        aria-label="应用更新"
      >
        <div class="login-updater__head">
          <span class="login-updater__status-dot" aria-hidden="true"></span>
          <span class="login-updater__status" aria-live="polite">{{ statusLabel }}</span>
          <span v-if="versionText" class="login-updater__version">{{ versionText }}</span>
        </div>

        <p class="login-updater__title">{{ title }}</p>
        <p class="login-updater__copy" :title="description">{{ description }}</p>

        <div v-if="showStats" class="login-updater__stats">
          <span class="login-updater__percent">{{ percent }}%</span>
          <span class="login-updater__size">{{ transferredText }} / {{ totalText }}</span>
          <span class="login-updater__speed">{{ speedText }}</span>
        </div>

        <span v-if="savedPercent > 0" class="login-updater__saving">
          增量更新 · 节省 {{ savedPercent }}%
        </span>

        <div v-if="showAction" class="login-updater__actions">
          <UButton
            class="login-updater__action"
            :class="{ 'is-primary': status === 'downloaded' }"
            color="neutral"
            variant="ghost"
            size="md"
            block
            :label="actionLabel"
            :loading="acting"
            @click="handleAction"
          />
        </div>

        <div
          class="login-updater__rail"
          role="progressbar"
          aria-label="更新下载进度"
          :aria-valuemin="0"
          :aria-valuemax="100"
          :aria-valuenow="status === 'checking' ? undefined : percent"
        >
          <span class="login-updater__rail-fill" aria-hidden="true"></span>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped lang="scss">
/* 奶油配色（--login-*）声明在 pages/login/index.vue 的 .login-page 上，靠继承拿到，
   所以这个组件只能在登录布局里用；换容器要一起把变量带过去。 */
.login-updater {
  position: relative;
  display: inline-flex;
  vertical-align: middle;
}

/* ---------- 触发器 ---------- */

.login-updater__trigger {
  position: relative;
  display: inline-flex;
  gap: 6px;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 8px;
  overflow: hidden;
  font-size: 11px;
  font-weight: 500;
  line-height: 1;
  color: var(--login-muted);
  background: #fffdf7;
  border: 1px solid color-mix(in srgb, var(--login-line) 45%, transparent);
  border-radius: 999px;
  transition:
    color 140ms var(--login-ease, ease),
    background-color 140ms var(--login-ease, ease),
    border-color 140ms var(--login-ease, ease);

  &:hover {
    color: var(--login-ink);
    background: color-mix(in srgb, #fffdf7 70%, var(--login-accent) 12%);
    border-color: color-mix(in srgb, var(--login-line) 75%, transparent);
  }

  &:focus-visible {
    outline: 2px solid var(--login-focus);
    outline-offset: 2px;
  }
}

.login-updater__icon,
.login-updater__label,
.login-updater__dot {
  position: relative;
  z-index: 1;
}

.login-updater__icon {
  display: inline-flex;
  flex: none;
}

.login-updater__label {
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* 下载中：进度从左往右吃掉底色，右侧文字保持墨色 */
.login-updater__fill {
  position: absolute;
  inset: 0 auto 0 0;
  width: var(--updater-progress);
  pointer-events: none;
  background: color-mix(in srgb, var(--login-accent) 24%, transparent);
  opacity: 0;
  transition:
    width 320ms ease,
    opacity 160ms ease;
}

.login-updater[data-status='downloading'] .login-updater__trigger {
  color: var(--login-ink);
  border-color: color-mix(in srgb, var(--login-accent) 65%, var(--login-line));
}

.login-updater[data-status='downloading'] .login-updater__fill {
  opacity: 1;
}

.login-updater[data-status='downloaded'] .login-updater__trigger {
  color: var(--login-ink);
  background: var(--login-accent);
  border-color: color-mix(in srgb, var(--login-ink) 45%, transparent);

  &:hover {
    background: var(--login-accent-hover);
  }
}

.login-updater[data-status='error'] .login-updater__trigger {
  color: var(--login-danger);
  border-color: color-mix(in srgb, var(--login-danger) 35%, transparent);

  &:hover {
    background: color-mix(in srgb, var(--login-danger) 8%, #fffdf7);
    border-color: color-mix(in srgb, var(--login-danger) 55%, transparent);
  }
}

.login-updater__dot {
  position: absolute;
  top: 3px;
  right: 3px;
  width: 5px;
  height: 5px;
  background: var(--login-accent);
  border-radius: 50%;
  box-shadow: 0 0 0 2px #fffdf7;
}

.login-updater[data-status='error'] .login-updater__dot {
  background: var(--login-danger);
}

.is-spinning {
  animation: login-updater-spin 1s linear infinite;
}

/* ---------- 面板 ---------- */

.login-updater__panel {
  position: absolute;
  right: 0;
  bottom: calc(100% + 8px);
  z-index: 2;
  width: 264px;
  padding: 12px 14px 16px;
  overflow: hidden;
  text-align: left;
  background: #fffdf7;
  border: 1px solid color-mix(in srgb, var(--login-line) 45%, transparent);
  border-radius: 14px;
  box-shadow:
    0 18px 40px -20px rgba(51, 36, 29, 0.35),
    0 2px 8px rgba(51, 36, 29, 0.08);
}

.login-updater__head {
  display: flex;
  gap: 6px;
  align-items: center;
  font-size: 11px;
  color: var(--login-muted);
}

.login-updater__status-dot {
  flex: none;
  width: 6px;
  height: 6px;
  background: var(--login-line);
  border-radius: 50%;
}

.login-updater[data-status='available'] .login-updater__status-dot,
.login-updater[data-status='downloading'] .login-updater__status-dot,
.login-updater[data-status='downloaded'] .login-updater__status-dot {
  background: var(--login-accent);
}

.login-updater[data-status='checking'] .login-updater__status-dot {
  background: var(--login-accent);
  animation: login-updater-pulse 1.2s ease-in-out infinite;
}

.login-updater[data-status='error'] .login-updater__status-dot {
  background: var(--login-danger);
}

.login-updater__version {
  margin-left: auto;
  color: var(--login-line);
  font-variant-numeric: tabular-nums;
}

.login-updater__title {
  margin: 10px 0 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.45;
  color: var(--login-ink);
}

.login-updater__copy {
  display: -webkit-box;
  margin: 4px 0 0;
  overflow: hidden;
  font-size: 12px;
  line-height: 1.55;
  color: var(--login-muted);
  overflow-wrap: anywhere;
  /* reset.css 全局禁选，错误详情要能复制给运维 */
  user-select: text;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.login-updater__stats {
  display: flex;
  gap: 8px;
  align-items: baseline;
  margin-top: 10px;
}

.login-updater__percent {
  font-size: 17px;
  font-weight: 600;
  line-height: 1;
  color: var(--login-ink);
  font-variant-numeric: tabular-nums;
}

.login-updater__size,
.login-updater__speed {
  font-size: 11px;
  color: var(--login-muted);
  font-variant-numeric: tabular-nums;
}

.login-updater__speed {
  margin-left: auto;
}

.login-updater__saving {
  display: inline-flex;
  align-items: center;
  height: 20px;
  margin-top: 8px;
  padding: 0 8px;
  font-size: 11px;
  line-height: 1;
  color: #6d5a47;
  background: color-mix(in srgb, var(--login-accent) 14%, transparent);
  border-radius: 999px;
}

.login-updater__actions {
  margin-top: 12px;
}

.login-updater__action {
  width: 100%;
  height: 32px;
  justify-content: center;
  font-size: 12px;
  font-weight: 500;
  color: var(--login-ink);
  background: transparent;
  border: 1px solid color-mix(in srgb, var(--login-line) 55%, transparent);
  border-radius: 10px;
  transition:
    color 140ms var(--login-ease, ease),
    background-color 140ms var(--login-ease, ease),
    border-color 140ms var(--login-ease, ease);

  &:hover {
    color: var(--login-ink);
    background: color-mix(in srgb, var(--login-accent) 14%, transparent);
    border-color: color-mix(in srgb, var(--login-accent) 55%, var(--login-line));
  }

  /* 黄底必须压深墨字，Nuxt UI ghost 的默认前景对比度在奶油底上不够 */
  &.is-primary {
    color: var(--login-ink);
    background: var(--login-accent);
    border-color: color-mix(in srgb, var(--login-ink) 45%, transparent);

    &:hover {
      color: var(--login-ink);
      background: var(--login-accent-hover);
    }
  }
}

/* 贴在面板底边的进度条：下载中显示真实进度，检查中跑一段不确定动画 */
.login-updater__rail {
  position: absolute;
  inset: auto 0 0 0;
  height: 3px;
  overflow: hidden;
  background: color-mix(in srgb, var(--login-line) 22%, transparent);
}

.login-updater__rail-fill {
  display: block;
  width: var(--updater-progress);
  height: 100%;
  background: var(--login-accent);
  border-radius: 999px;
  transition: width 320ms ease;
}

.login-updater[data-status='checking'] .login-updater__rail-fill {
  width: 34%;
  animation: login-updater-scan 1.35s cubic-bezier(0.45, 0, 0.2, 1) infinite;
}

/* ---------- 动效 ---------- */

.login-updater-panel-enter-active,
.login-updater-panel-leave-active {
  transform-origin: bottom right;
  transition:
    opacity 160ms ease,
    transform 160ms ease;
}

.login-updater-panel-enter-from,
.login-updater-panel-leave-to {
  opacity: 0;
  transform: translateY(4px);
}

@keyframes login-updater-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes login-updater-pulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }

  50% {
    opacity: 0.35;
    transform: scale(0.72);
  }
}

@keyframes login-updater-scan {
  0% {
    opacity: 0.3;
    transform: translateX(-130%);
  }

  55% {
    opacity: 1;
  }

  100% {
    opacity: 0.3;
    transform: translateX(320%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .login-updater__trigger,
  .login-updater__fill,
  .login-updater__action,
  .login-updater__rail-fill,
  .login-updater-panel-enter-active,
  .login-updater-panel-leave-active {
    transition: none;
  }

  .is-spinning,
  .login-updater[data-status='checking'] .login-updater__status-dot,
  .login-updater[data-status='checking'] .login-updater__rail-fill {
    animation: none;
  }
}
</style>
