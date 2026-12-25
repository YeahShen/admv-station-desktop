<script setup lang="ts">
import logo from '@/assets/images/logo-1024x1024.png';
import { ON_EVENT } from '@admv-station/shared-types';
import { captureVideoFirstFrame } from '~/utils/video-poster';

definePageMeta({
  layout: 'transparent',
  colorMode: 'light',
});

useHead({
  bodyAttrs: {
    class: 'float-window-body',
  },
});

const pointObj = Object.freeze({
  tl: { x: 215, y: 215 },
  tr: { x: 265, y: 215 },
  bl: { x: 215, y: 265 },
  br: { x: 265, y: 265 },
});

const showMenu = ref(false);

const showGlow = computed(() => {
  return false;
}); // 呼吸光晕开关

const wrapRef = useTemplateRef<HTMLDivElement>('wrapRef');

const files = ref<FileList>();
const menuHeigth = ref(155);

const screenRect = ref<{ primary?: { width: number; height: number } }>({});
const windowPosition = ref<{ x: number; y: number }>({ x: 0, y: 0 });

// const { open } = useNotification()

onMounted(async () => {
  screenRect.value = await window.electronAPI.invoke('app:get-screen-rect');
  windowPosition.value = await window.electronAPI.invoke('app:get-window-position');
});

/**
 * 拖进来的视频先在本窗口抽一帧，按路径存到主进程（见 utils/video-poster.ts），
 * 弹窗拿到 filePath 后自己取走当默认封面。解不出帧只是没有默认封面，不影响上传。
 */
let posterReady: Promise<void> = Promise.resolve();

async function saveVideoPoster(file: File, filePath: string): Promise<void> {
  try {
    const frame = await captureVideoFirstFrame(file);
    if (!frame) return;

    await window.electronAPI.setVideoPoster(filePath, await frame.arrayBuffer());
  } catch {
    // 没有默认封面不影响继续新建电影。
  }
}

// 菜单项定义
const menuItems = [
  {
    icon: 'amy:chat-round-video-line-duotone',
    label: '上传视频',
    select: async () => {
      const file = files.value?.[0];

      if (!file) return;

      const path = window.electronAPI.getPathForFile(file);

      if (!path) return;

      // 抽帧没跑完就开弹窗，封面必然取不到；失败也照常开，只是没有默认封面
      await posterReady;

      window.electronAPI.send(ON_EVENT.OPEN_CREATE_MOVIE, path);

      showMenu.value = false;
    },
  },
  {
    icon: 'amy:video-library-broken',
    label: '上传至合集',
    select: async () => {
      const file = files.value?.[0];

      if (!file) return;

      const path = window.electronAPI.getPathForFile(file);

      if (!path) return;

      await posterReady;
      window.electronAPI.send(ON_EVENT.OPEN_CREATE_SERIES, path);
      showMenu.value = false;
    },
  },
  {
    icon: 'amy:chat-round-video-line-duotone',
    label: '上传至Vlog',
    select: async () => {
      const file = files.value?.[0];

      if (!file) return;

      const path = window.electronAPI.getPathForFile(file);

      if (!path) return;

      await posterReady;
      window.electronAPI.send(ON_EVENT.OPEN_CREATE_VLOG, path);
      showMenu.value = false;
    },
  },
];

const positionStyle = computed(() => {
  if (showMenu.value) {
    const position = { top: pointObj.tl.y, left: pointObj.tl.x };

    if (screenRect.value.primary) {
      const { width, height } = screenRect.value.primary;

      const uleft = windowPosition.value.x + 250 + 65 + 50;
      const utop = windowPosition.value.y + menuHeigth.value + 65 + 100;

      if (uleft > width && utop > height) {
        position.top = pointObj.br.y - menuHeigth.value;
        position.left = pointObj.br.x - 140;
      }

      if (uleft > width && utop <= height) {
        position.top = pointObj.tr.y;
        position.left = pointObj.tr.x - 140;
      }

      if (uleft <= width && utop > height) {
        position.top = pointObj.bl.y - menuHeigth.value;
        position.left = pointObj.bl.x;
      }
    }

    return {
      top: `${position.top}px`,
      left: `${position.left}px`,
      width: '140px',
      height: menuHeigth.value + 'px',
      borderRadius: '16px',
    };
  }

  return {
    top: `${pointObj.tl.y}px`,
    left: `${pointObj.tl.x}px`,
    width: '50px',
    height: '50px',
    borderRadius: '100%',
  };
});

let initialMouseX = 0;
let initialMouseY = 0;

let windowInitialX = 0;
let windowInitialY = 0;

watchEffect(() => {
  if (wrapRef.value && import.meta.client) {
    wrapRef.value?.addEventListener('mouseenter', handleMouseEnter);
    wrapRef.value?.addEventListener('mouseleave', handleMouseLeave);
    wrapRef.value?.addEventListener('mousedown', handleMouseDown);
    wrapRef.value?.addEventListener('drop', handleDrop);

    wrapRef.value?.addEventListener('dragover', (e) => e.preventDefault());
    wrapRef.value?.addEventListener('dragover', (e) => e.preventDefault());

    handleMouseLeave();
  }
});

function handleMouseEnter() {
  window.electronAPI.send('app:set-ignore-mouse-events', false);
}

function handleMouseLeave() {
  window.electronAPI.send('app:set-ignore-mouse-events', true);
}

function handleMouseDown(e: MouseEvent) {
  initialMouseX = e.screenX; // 使用screenX/screenY获取相对于屏幕的坐标
  initialMouseY = e.screenY;

  window.electronAPI
    .invoke<{ x: number; y: number }>('app:get-window-position')
    .then(({ x, y }) => {
      windowInitialX = x;
      windowInitialY = y;

      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    });
}

function handleMouseUp() {
  document.removeEventListener('mousemove', handleMouseMove);
  document.removeEventListener('mouseup', handleMouseUp);
}

function handleMouseMove(e: MouseEvent) {
  const deltaX = e.screenX - initialMouseX;
  const deltaY = e.screenY - initialMouseY;

  const newX = windowInitialX + deltaX;
  const newY = windowInitialY + deltaY;

  windowPosition.value = { x: newX, y: newY };

  window.electronAPI.send('app:set-window-position', { x: newX, y: newY, window: 'float' });
}

function handleDrop(e: DragEvent) {
  e.preventDefault();

  const list = e.dataTransfer?.files; // 获取文件列表
  const file = list?.[0];

  if (!list || !file) return;

  files.value = list;
  showMenu.value = true;

  const path = window.electronAPI.getPathForFile(file);

  // 抽帧是异步的，弹窗那边要等它结束才取得到帧（见 utils/video-poster.ts 的说明）
  posterReady = path ? saveVideoPoster(file, path) : Promise.resolve();
}

function openHome() {
  window.electronAPI.send('app:open-main-window');
}
</script>

<template>
  <div class="w-full h-full px-4" :class="{ 'show-menu': showMenu, 'hid-glow': !showGlow }">
    <a-border-beam :size="30" :duration="1" :line-width="1" class="float-window-border-beam">
      <div
        ref="wrapRef"
        class="float-window-wrap glass-floating-window absolute cursor-pointer select-none h-fit"
        :style="{ ...positionStyle }"
        @dblclick="openHome"
      >
        <div v-if="!showMenu" class="bg-[#f6e57f]/80 rounded-full opacity-85">
          <img width="36" :src="logo" alt="" />
        </div>

        <div v-else class="flex flex-col h-full py-2">
          <!-- 菜单项列表 -->
          <template v-for="item in menuItems" :key="item.label">
            <button
              class="menu-item flex items-center gap-2 px-2 py-2 hover:bg-primary-bg-hover/30! hover:text-primary! text-default!"
              @click="item.select()"
            >
              <NuxtIcon :name="item.icon" />
              <span class="menu-item-label">{{ item.label }}</span>
            </button>
          </template>

          <a-divider class="my-px!" />

          <button
            class="menu-item flex items-center gap-2 px-2 py-2 text-error! hover:bg-error-bg-hover/30!"
            @click="showMenu = false"
          >
            <NuxtIcon name="amy:trash-bin-minimalistic-line-duotone" size="16" />
            <span class="menu-item-label">取消</span>
          </button>
        </div>
      </div>
    </a-border-beam>
  </div>
</template>

<style lang="scss">
/* ============================================
   页面级：隐藏 Nuxt DevTools 容器
   ============================================ */
.float-window-body {
  #nuxt-devtools-container {
    display: none !important;
  }
}

/* ============================================
   悬浮窗主体
   ============================================ */
.float-window-wrap {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  user-select: none;
}

.glass-floating-window {
  box-shadow: 0 0 16px rgba(255, 255, 255, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;

  background: rgba(255, 255, 255, 0.15);
  /* 模糊核心 */
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px); /* Safari兼容 */
}

.show-menu {
  .glass-floating-window {
    background: rgba(255, 255, 255, 1) !important;
    color: rgba($color: #000000, $alpha: 0.88);
  }

  .float-window-border-beam {
    &::before {
      display: none;
    }
  }
}

.hid-glow {
  .float-window-border-beam {
    &::before {
      display: none;
    }
  }
}

.menu-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* ============================================
   展开态：菜单面板
   ============================================ */
/* 头部 */
.menu-header {
  padding: 4px 12px 2px 14px;
  height: 36px;

  .menu-title {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.04em;
    color: rgba(0, 0, 0, 0.7);
  }

  .menu-close-btn {
    width: 22px;
    height: 22px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.06);
    border: none;
    cursor: pointer;
    transition: background 0.15s ease;
    padding: 0;

    &:hover {
      background: rgba(0, 0, 0, 0.12);
    }

    &:active {
      background: rgba(0, 0, 0, 0.08);
    }

    .close-icon {
      font-size: 14px;
      color: rgba(0, 0, 0, 0.55);
    }
  }
}

/* 分隔线 */
.menu-divider {
  height: 1px;
  margin: 4px 10px;
  background: linear-gradient(
    90deg,
    transparent 0%,
    rgba(0, 0, 0, 0.08) 20%,
    rgba(0, 0, 0, 0.08) 80%,
    transparent 100%
  );
}

.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  border-radius: 10px;
  background: transparent;
  border: none;
  cursor: pointer;
  transition: background 0.15s ease;

  .menu-item-icon {
    font-size: 17px;
    flex-shrink: 0;
    opacity: 0.7;
  }

  .menu-item-label {
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.02em;
    white-space: nowrap;
  }
}
</style>
