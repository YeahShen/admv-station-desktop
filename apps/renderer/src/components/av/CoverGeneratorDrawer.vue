<script setup lang="ts">
import { extractFirstFrames } from '~/utils/cover';

type FrameState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'ready'; frames: string[]; loadId: number }
  | { status: 'error'; message: string };

const { videoFile, frameCount = 10 } = defineProps<{
  videoFile: string;
  frameCount?: number;
}>();

const open = defineModel<boolean>('open', {
  default: false,
});

const emit = defineEmits<{
  select: [cover: string];
}>();

const drawerUi = {
  content: 'w-[560px] max-w-[calc(100vw-2rem)]',
  container: 'h-full w-full gap-0 overflow-hidden p-0',
  header: 'shrink-0 border-b border-default px-6 py-4',
  title: 'm-0 text-[15px] font-semibold',
  body: 'min-h-0 flex-1 overflow-y-auto px-6 py-5',
  footer: 'shrink-0 flex-row items-center justify-end gap-2 border-t border-default px-6 py-4',
};

const state = ref<FrameState>({ status: 'idle' });
const selectedIndex = ref(-1);
let requestId = 0;

const selectedCover = computed(() => {
  if (state.value.status !== 'ready') return undefined;
  return state.value.frames[selectedIndex.value];
});

function getErrorMessage(error: unknown): string {
  return error instanceof Error && error.message.trim() ? error.message.trim() : '封面提取失败';
}

async function loadFrames(): Promise<void> {
  const request = ++requestId;
  selectedIndex.value = -1;

  const path = videoFile.trim();
  if (!path) {
    state.value = { status: 'error', message: '请先选择视频文件' };
    return;
  }

  state.value = { status: 'loading' };

  try {
    const frames = await extractFirstFrames(path, frameCount);
    if (request !== requestId) return;

    if (!frames.length) {
      state.value = { status: 'error', message: '未提取到可用画面' };
      return;
    }

    state.value = { status: 'ready', frames, loadId: request };
  } catch (error: unknown) {
    if (request !== requestId) return;
    state.value = { status: 'error', message: getErrorMessage(error) };
  }
}

function selectFrame(index: number): void {
  selectedIndex.value = index;
}

function confirmSelection(): void {
  const cover = selectedCover.value;
  if (!cover) return;

  emit('select', cover);
  open.value = false;
}

function retry(): void {
  void loadFrames();
}

watch(
  [open, () => videoFile, () => frameCount],
  ([isOpen]) => {
    if (isOpen) {
      void loadFrames();
      return;
    }

    requestId += 1;
  },
  { immediate: true },
);

onScopeDispose(() => {
  requestId += 1;
});
</script>

<template>
  <UDrawer
    v-model:open="open"
    direction="right"
    title="选择封面"
    nested
    close
    :handle="false"
    :handle-only="true"
    :ui="drawerUi"
  >
    <template #body>
      <div
        v-if="state.status === 'loading' || state.status === 'idle'"
        class="cover-generator__state"
        role="status"
      >
        <span class="cover-generator__spinner" aria-hidden="true" />
        正在提取画面
      </div>

      <div
        v-else-if="state.status === 'error'"
        class="cover-generator__state cover-generator__state--error"
        role="alert"
      >
        <NuxtIcon name="solar:gallery-remove-outline" :size="28" aria-hidden="true" />
        <p class="cover-generator__message">{{ state.message }}</p>
        <UButton label="重试" color="neutral" variant="outline" size="sm" @click="retry" />
      </div>

      <ul v-else class="cover-generator__grid" aria-label="可选封面">
        <li v-for="(frame, index) in state.frames" :key="`${state.loadId}-${index}`">
          <button
            type="button"
            class="cover-generator__frame"
            :class="{ 'is-selected': selectedIndex === index }"
            :aria-pressed="selectedIndex === index"
            :aria-label="`第 ${index + 1} 帧`"
            @click="selectFrame(index)"
          >
            <img class="cover-generator__image" :src="frame" alt="" draggable="false" />
            <span v-if="selectedIndex === index" class="cover-generator__check" aria-hidden="true">
              <NuxtIcon name="solar:check-circle-bold" :size="16" />
            </span>
          </button>
        </li>
      </ul>
    </template>

    <template #footer>
      <UButton label="取消" color="neutral" variant="outline" size="md" @click="open = false" />
      <UButton
        label="使用封面"
        color="primary"
        size="md"
        class="av-primary-button"
        :disabled="!selectedCover"
        @click="confirmSelection"
      />
    </template>
  </UDrawer>
</template>

<style scoped lang="scss">
.cover-generator__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 240px;
  padding: 24px;
  color: var(--ui-text-toned);
  font-size: 13px;
  line-height: 1.5;
  text-align: center;
}

.cover-generator__state--error {
  color: var(--ui-error);
}

.cover-generator__message {
  max-width: 340px;
  margin: 0;
}

.cover-generator__spinner {
  width: 16px;
  height: 16px;
  border: 2px solid color-mix(in srgb, var(--ui-text) 18%, transparent);
  border-top-color: var(--ui-text-toned);
  border-radius: 9999px;
  animation: cover-generator-spin 800ms linear infinite;
}

.cover-generator__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.cover-generator__frame {
  position: relative;
  display: block;
  width: 100%;
  padding: 0;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border: 1px solid var(--ui-border);
  border-radius: 10px;
  background-color: var(--ui-bg-muted);
  cursor: pointer;
  transition:
    border-color 140ms ease,
    box-shadow 140ms ease;

  &:hover {
    border-color: var(--ui-border-accented);
  }

  &:focus-visible {
    outline: 2px solid var(--ui-primary);
    outline-offset: 2px;
  }

  &.is-selected {
    border-color: var(--ui-primary);
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--ui-primary) 32%, transparent);
  }
}

.cover-generator__image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.cover-generator__check {
  position: absolute;
  top: 6px;
  right: 6px;
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 9999px;
  background-color: var(--ui-primary);
  color: #3f2109;
  box-shadow: 0 1px 3px color-mix(in srgb, #000 28%, transparent);
}

@keyframes cover-generator-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 520px) {
  .cover-generator__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .cover-generator__spinner {
    animation: none;
  }

  .cover-generator__frame {
    transition: none;
  }
}
</style>
