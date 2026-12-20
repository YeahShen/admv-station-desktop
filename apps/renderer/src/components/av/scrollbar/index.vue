<script setup lang="ts">
import { useEventListener, useResizeObserver } from '@vueuse/core';
import type { CSSProperties, StyleValue } from 'vue';

type ScrollbarAxis = 'vertical' | 'horizontal';
type ScrollbarDirection = 'top' | 'bottom' | 'left' | 'right';

interface ScrollbarScrollPayload {
  scrollTop: number;
  scrollLeft: number;
}

interface ScrollbarScrollToOptions {
  top?: number;
  left?: number;
  behavior?: 'auto' | 'instant' | 'smooth';
}

interface ScrollbarProps {
  /** 距离端点多少 px 时触发 end-reached，0 表示滑到端点即触发 */
  distance?: number;
  /** 滚动区高度，数字按 px 处理 */
  height?: number | string;
  /** 滚动区最大高度 */
  maxHeight?: number | string;
  /** 使用浏览器原生滚动条，不渲染自定义滚动条 */
  native?: boolean;
  /** 滚动容器（wrap）的额外 class */
  wrapClass?: any;
  /** 滚动容器（wrap）的额外 style */
  wrapStyle?: StyleValue;
  /** 内容容器（view）的额外 class */
  viewClass?: any;
  /** 内容容器（view）的额外 style */
  viewStyle?: StyleValue;
  /** 不监听容器和内容尺寸变化，内容尺寸固定时可用来省一次监听 */
  noresize?: boolean;
  /** 内容容器的标签 */
  tag?: string;
  /** 始终显示滚动条 */
  always?: boolean;
  /** 滑块最小长度（px） */
  minSize?: number;
  /** 滚动容器的 tabindex，默认 0 让键盘可以聚焦后滚动；传 -1 可退出 Tab 顺序 */
  tabindex?: number | string;
  /** 滚动容器的 id */
  id?: string;
  /** 滚动容器的 role，配合 ariaLabel 使用；不传 role 但传了 ariaLabel 时自动用 region */
  role?: string;
  /** 滚动容器的 aria-label */
  ariaLabel?: string;
  /** 滚动容器的 aria-orientation */
  ariaOrientation?: 'horizontal' | 'vertical';
}

defineOptions({
  name: 'AvScrollbar',
});

const props = withDefaults(defineProps<ScrollbarProps>(), {
  distance: 0,
  height: '',
  maxHeight: '',
  wrapClass: '',
  wrapStyle: '',
  viewClass: '',
  viewStyle: '',
  native: false,
  noresize: false,
  tag: 'div',
  always: false,
  minSize: 20,
  tabindex: 0,
  id: undefined,
  role: undefined,
  ariaLabel: undefined,
  ariaOrientation: undefined,
});

const emit = defineEmits<{
  scroll: [payload: ScrollbarScrollPayload];
  'end-reached': [direction: ScrollbarDirection];
}>();

const COMPONENT_NAME = 'AvScrollbar';
// 滚动条轨道上下（或左右）各留 2px，换算滑块长度时要扣掉
const TRACK_INSET = 4;
const HIDE_DELAY = 700;
const DIRECTIONS = ['top', 'bottom', 'left', 'right'] as const;

const rootRef = ref<HTMLDivElement>();
const wrapRef = ref<HTMLDivElement>();
const viewRef = ref<HTMLElement>();

const metrics = reactive({
  scrollTop: 0,
  scrollLeft: 0,
  scrollHeight: 0,
  scrollWidth: 0,
  clientHeight: 0,
  clientWidth: 0,
});

const hovered = ref(false);
const focused = ref(false);
const scrolling = ref(false);
const draggingAxis = ref<ScrollbarAxis | null>(null);

const reached: Record<ScrollbarDirection, boolean> = {
  top: false,
  bottom: false,
  left: false,
  right: false,
};

interface DragState {
  axis: ScrollbarAxis;
  pointerId: number;
  startPosition: number;
  startScroll: number;
  trackSize: number;
  thumbSize: number;
  maxScroll: number;
}

let dragState: DragState | null = null;
let hideTimer: ReturnType<typeof setTimeout> | undefined;
let updateFrame = 0;
let lastScrollTop = 0;
let lastScrollLeft = 0;

const hasVertical = computed(() => metrics.scrollHeight - metrics.clientHeight > 1);
const hasHorizontal = computed(() => metrics.scrollWidth - metrics.clientWidth > 1);

const showVertical = computed(
  () =>
    hasVertical.value &&
    (props.always ||
      hovered.value ||
      focused.value ||
      scrolling.value ||
      draggingAxis.value !== null),
);
const showHorizontal = computed(
  () =>
    hasHorizontal.value &&
    (props.always ||
      hovered.value ||
      focused.value ||
      scrolling.value ||
      draggingAxis.value !== null),
);

const vertical = computed(() => {
  const track = Math.max(0, metrics.clientHeight - TRACK_INSET);
  const content = Math.max(metrics.scrollHeight, metrics.clientHeight);
  const thumb =
    content > 0
      ? Math.min(track, Math.max(props.minSize, (track * metrics.clientHeight) / content))
      : track;
  const maxScroll = Math.max(0, metrics.scrollHeight - metrics.clientHeight);
  const maxMove = Math.max(0, track - thumb);
  const offset = maxScroll > 0 && maxMove > 0 ? (metrics.scrollTop / maxScroll) * maxMove : 0;

  return { track, thumb, offset, maxMove };
});

const horizontal = computed(() => {
  const track = Math.max(0, metrics.clientWidth - TRACK_INSET);
  const content = Math.max(metrics.scrollWidth, metrics.clientWidth);
  const thumb =
    content > 0
      ? Math.min(track, Math.max(props.minSize, (track * metrics.clientWidth) / content))
      : track;
  const maxScroll = Math.max(0, metrics.scrollWidth - metrics.clientWidth);
  const maxMove = Math.max(0, track - thumb);
  const offset = maxScroll > 0 && maxMove > 0 ? (metrics.scrollLeft / maxScroll) * maxMove : 0;

  return { track, thumb, offset, maxMove };
});

const verticalThumbStyle = computed<CSSProperties>(() => ({
  height: `${vertical.value.thumb}px`,
  transform: `translate3d(0, ${vertical.value.offset}px, 0)`,
}));

const horizontalThumbStyle = computed<CSSProperties>(() => ({
  width: `${horizontal.value.thumb}px`,
  transform: `translate3d(${horizontal.value.offset}px, 0, 0)`,
}));

const resolvedWrapStyle = computed<StyleValue>(() => {
  const style: CSSProperties = {};
  const height = addUnit(props.height);
  const maxHeight = addUnit(props.maxHeight);
  if (height) style.height = height;
  if (maxHeight) style.maxHeight = maxHeight;
  return [props.wrapStyle, style];
});

const rootStyle = computed<CSSProperties>(() => {
  // 高度交给 wrap 后，根节点必须收缩到 wrap 的高度，不能再吃父级的 100%
  if (!addUnit(props.height) && !addUnit(props.maxHeight)) return {};
  return { height: 'auto' };
});

const resolvedRole = computed(() => props.role ?? (props.ariaLabel ? 'region' : undefined));

function addUnit(value?: string | number): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value === 'number') return `${value}px`;
  return /^\d+(\.\d+)?$/.test(value) ? `${value}px` : value;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function warn(message: string) {
  if (import.meta.dev) console.warn(`[${COMPONENT_NAME}] ${message}`);
}

function revealBars() {
  scrolling.value = true;
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    scrolling.value = false;
    hideTimer = undefined;
  }, HIDE_DELAY);
}

function updateReached(allowEmit: boolean) {
  const wrap = wrapRef.value;
  if (!wrap) return;

  const verticalOverflow = metrics.scrollHeight - metrics.clientHeight > 1;
  const horizontalOverflow = metrics.scrollWidth - metrics.clientWidth > 1;
  const edges: Record<ScrollbarDirection, boolean> = {
    top: verticalOverflow && wrap.scrollTop <= props.distance,
    bottom:
      verticalOverflow && wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - props.distance,
    left: horizontalOverflow && wrap.scrollLeft <= props.distance,
    right:
      horizontalOverflow && wrap.scrollLeft + wrap.clientWidth >= wrap.scrollWidth - props.distance,
  };

  for (const direction of DIRECTIONS) {
    if (allowEmit && edges[direction] && !reached[direction]) {
      emit('end-reached', direction);
    }
    reached[direction] = edges[direction];
  }
}

function update() {
  const wrap = wrapRef.value;
  if (!wrap) return;

  metrics.scrollTop = wrap.scrollTop;
  metrics.scrollLeft = wrap.scrollLeft;
  metrics.scrollHeight = wrap.scrollHeight;
  metrics.scrollWidth = wrap.scrollWidth;
  metrics.clientHeight = wrap.clientHeight;
  metrics.clientWidth = wrap.clientWidth;
  lastScrollTop = wrap.scrollTop;
  lastScrollLeft = wrap.scrollLeft;

  updateReached(false);
}

function scheduleUpdate() {
  if (typeof requestAnimationFrame === 'undefined' || updateFrame) return;
  updateFrame = requestAnimationFrame(() => {
    updateFrame = 0;
    update();
  });
}

function handleScroll() {
  const wrap = wrapRef.value;
  if (!wrap) return;

  const scrollTop = wrap.scrollTop;
  const scrollLeft = wrap.scrollLeft;

  metrics.scrollTop = scrollTop;
  metrics.scrollLeft = scrollLeft;
  lastScrollTop = scrollTop;
  lastScrollLeft = scrollLeft;

  emit('scroll', { scrollTop, scrollLeft });
  updateReached(true);
  revealBars();
}

function onPointerEnter() {
  hovered.value = true;
}

function onPointerLeave() {
  hovered.value = false;
}

function onFocusIn() {
  focused.value = true;
  revealBars();
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget;
  if (next instanceof Node && rootRef.value?.contains(next)) return;
  focused.value = false;
}

function onThumbPointerDown(event: PointerEvent, axis: ScrollbarAxis) {
  if (event.button !== 0) return;

  const wrap = wrapRef.value;
  if (!wrap) return;

  const data = axis === 'vertical' ? vertical.value : horizontal.value;
  dragState = {
    axis,
    pointerId: event.pointerId,
    startPosition: axis === 'vertical' ? event.clientY : event.clientX,
    startScroll: axis === 'vertical' ? wrap.scrollTop : wrap.scrollLeft,
    trackSize: data.track,
    thumbSize: data.thumb,
    maxScroll: Math.max(
      0,
      axis === 'vertical'
        ? wrap.scrollHeight - wrap.clientHeight
        : wrap.scrollWidth - wrap.clientWidth,
    ),
  };
  draggingAxis.value = axis;

  event.preventDefault();
  event.stopPropagation();

  const thumb = event.currentTarget as HTMLElement;
  try {
    thumb.setPointerCapture?.(event.pointerId);
  } catch {
    // 指针已经释放时 setPointerCapture 会抛错，忽略即可，拖动仍靠 thumb 上的事件处理
  }

  revealBars();
}

function onThumbPointerMove(event: PointerEvent) {
  const state = dragState;
  const wrap = wrapRef.value;
  if (!state || !wrap || event.pointerId !== state.pointerId) return;

  const delta = (state.axis === 'vertical' ? event.clientY : event.clientX) - state.startPosition;
  const maxMove = state.trackSize - state.thumbSize;
  if (maxMove <= 0 || state.maxScroll <= 0) return;

  const next = clamp(state.startScroll + (delta / maxMove) * state.maxScroll, 0, state.maxScroll);
  if (state.axis === 'vertical') {
    wrap.scrollTop = next;
  } else {
    wrap.scrollLeft = next;
  }
}

function onThumbPointerUp(event: PointerEvent) {
  const state = dragState;
  if (!state || event.pointerId !== state.pointerId) return;

  const thumb = event.currentTarget as HTMLElement;
  try {
    if (thumb.hasPointerCapture?.(event.pointerId)) {
      thumb.releasePointerCapture(event.pointerId);
    }
  } catch {
    // 指针已经失效，无需处理
  }

  dragState = null;
  draggingAxis.value = null;
  revealBars();
}

function onTrackPointerDown(event: PointerEvent, axis: ScrollbarAxis) {
  if (event.button !== 0) return;
  if ((event.target as HTMLElement | null)?.closest('.av-scrollbar__thumb')) return;

  const wrap = wrapRef.value;
  if (!wrap) return;

  const bar = event.currentTarget as HTMLElement;
  const rect = bar.getBoundingClientRect();

  if (axis === 'vertical') {
    const { track, thumb } = vertical.value;
    const maxMove = track - thumb;
    const maxScroll = wrap.scrollHeight - wrap.clientHeight;
    if (maxMove <= 0 || maxScroll <= 0) return;
    const offset = clamp(event.clientY - rect.top - thumb / 2, 0, maxMove);
    wrap.scrollTop = (offset / maxMove) * maxScroll;
  } else {
    const { track, thumb } = horizontal.value;
    const maxMove = track - thumb;
    const maxScroll = wrap.scrollWidth - wrap.clientWidth;
    if (maxMove <= 0 || maxScroll <= 0) return;
    const offset = clamp(event.clientX - rect.left - thumb / 2, 0, maxMove);
    wrap.scrollLeft = (offset / maxMove) * maxScroll;
  }

  event.preventDefault();
  revealBars();
}

function scrollTo(arg1: ScrollbarScrollToOptions | number, arg2?: number): void {
  const wrap = wrapRef.value;
  if (!wrap) return;

  if (typeof arg1 === 'object') {
    wrap.scrollTo(arg1);
  } else if (typeof arg1 === 'number' && typeof arg2 === 'number') {
    wrap.scrollTo(arg1, arg2);
  }
}

function setScrollTop(value: number) {
  if (typeof value !== 'number') {
    warn('setScrollTop 只接受 number');
    return;
  }
  if (wrapRef.value) wrapRef.value.scrollTop = value;
}

function setScrollLeft(value: number) {
  if (typeof value !== 'number') {
    warn('setScrollLeft 只接受 number');
    return;
  }
  if (wrapRef.value) wrapRef.value.scrollLeft = value;
}

function onWindowResize() {
  if (!props.noresize) scheduleUpdate();
}

// 尺寸变化统一走 ResizeObserver；noresize 时把观察目标切到 null，避免再监听
useResizeObserver(
  computed(() => (props.noresize ? null : (wrapRef.value ?? null))),
  scheduleUpdate,
);
useResizeObserver(
  computed(() => (props.noresize ? null : (viewRef.value ?? null))),
  scheduleUpdate,
);

if (import.meta.client) {
  useEventListener(window, 'resize', onWindowResize);
}

watch(
  () => [props.height, props.maxHeight, props.native],
  () => nextTick(scheduleUpdate),
);

watch(
  () => props.noresize,
  () => scheduleUpdate(),
);

onMounted(() => {
  nextTick(scheduleUpdate);
});

onUpdated(() => {
  scheduleUpdate();
});

onActivated(() => {
  const wrap = wrapRef.value;
  if (!wrap) return;
  wrap.scrollTop = lastScrollTop;
  wrap.scrollLeft = lastScrollLeft;
  nextTick(scheduleUpdate);
});

onBeforeUnmount(() => {
  if (updateFrame) {
    cancelAnimationFrame(updateFrame);
    updateFrame = 0;
  }
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = undefined;
  }
  dragState = null;
});

defineExpose({
  /** 滚动容器（wrap）的 ref */
  wrapRef,
  /** 手动重新计算滑块尺寸和位置 */
  update,
  /** 滚动到指定坐标或 ScrollToOptions */
  scrollTo,
  /** 设置纵向滚动位置 */
  setScrollTop,
  /** 设置横向滚动位置 */
  setScrollLeft,
  /** 处理滚动事件（挂在 wrap 的 scroll 上） */
  handleScroll,
});
</script>

<template>
  <div
    ref="rootRef"
    class="av-scrollbar"
    :class="{
      'av-scrollbar--native': native,
      'is-dragging': draggingAxis !== null,
    }"
    :style="rootStyle"
    @pointerenter="onPointerEnter"
    @pointerleave="onPointerLeave"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <div
      :id="id"
      ref="wrapRef"
      class="av-scrollbar__wrap"
      :class="[wrapClass, { 'av-scrollbar__wrap--virtual': !native }]"
      :style="resolvedWrapStyle"
      :role="resolvedRole"
      :aria-label="ariaLabel"
      :aria-orientation="ariaOrientation"
      :tabindex="tabindex"
      @scroll.passive="handleScroll"
      @transitionend="scheduleUpdate"
      @animationend="scheduleUpdate"
    >
      <component
        :is="tag"
        ref="viewRef"
        class="av-scrollbar__view"
        :class="viewClass"
        :style="viewStyle"
      >
        <slot />
      </component>
    </div>

    <template v-if="!native">
      <div
        class="av-scrollbar__bar av-scrollbar__bar--vertical"
        :class="{ 'is-visible': showVertical }"
        aria-hidden="true"
        @pointerdown="onTrackPointerDown($event, 'vertical')"
      >
        <div
          class="av-scrollbar__thumb av-scrollbar__thumb--vertical"
          :class="{ 'is-dragging': draggingAxis === 'vertical' }"
          :style="verticalThumbStyle"
          @pointerdown.stop="onThumbPointerDown($event, 'vertical')"
          @pointermove="onThumbPointerMove"
          @pointerup="onThumbPointerUp"
          @pointercancel="onThumbPointerUp"
          @lostpointercapture="onThumbPointerUp"
        />
      </div>

      <div
        class="av-scrollbar__bar av-scrollbar__bar--horizontal"
        :class="{ 'is-visible': showHorizontal }"
        aria-hidden="true"
        @pointerdown="onTrackPointerDown($event, 'horizontal')"
      >
        <div
          class="av-scrollbar__thumb av-scrollbar__thumb--horizontal"
          :class="{ 'is-dragging': draggingAxis === 'horizontal' }"
          :style="horizontalThumbStyle"
          @pointerdown.stop="onThumbPointerDown($event, 'horizontal')"
          @pointermove="onThumbPointerMove"
          @pointerup="onThumbPointerUp"
          @pointercancel="onThumbPointerUp"
          @lostpointercapture="onThumbPointerUp"
        />
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped>
@layer components {
  .av-scrollbar {
    position: relative;
    height: 100%;
    min-height: 0;
    overflow: hidden;

    &.is-dragging {
      user-select: none;
    }

    &__wrap {
      height: 100%;
      overflow: auto;

      &:focus {
        outline: none;
      }

      &:focus-visible {
        outline: 2px solid var(--ui-text, currentColor);
        outline-offset: -2px;
      }

      &--virtual {
        -ms-overflow-style: none;
        scrollbar-width: none;

        &::-webkit-scrollbar {
          width: 0;
          height: 0;
        }
      }
    }

    &--native &__wrap {
      // Chromium 一声明 scrollbar-color/scrollbar-width 就会弃用 ::-webkit-scrollbar，
      // 退回系统经典滚动条；Electron 里只保留 webkit 伪元素来维持细滚动条外观

      &::-webkit-scrollbar {
        width: 8px;
        height: 8px;
      }

      &::-webkit-scrollbar-track {
        background: transparent;
      }

      &::-webkit-scrollbar-thumb {
        border-radius: 999px;
        background: var(--ui-scrollbar-muted, rgba(128, 128, 128, 0.25));

        &:hover {
          background: var(--ui-scrollbar-toned, rgba(128, 128, 128, 0.45));
        }
      }
    }

    &__bar {
      position: absolute;
      z-index: 2;
      border-radius: 999px;
      opacity: 0;
      pointer-events: none;
      touch-action: none;
      transition: opacity 160ms ease;

      &.is-visible {
        opacity: 1;
        pointer-events: auto;
      }

      &--vertical {
        top: 2px;
        right: 2px;
        bottom: 2px;
        width: 10px;
        cursor: pointer;
      }

      &--horizontal {
        left: 2px;
        right: 2px;
        bottom: 2px;
        height: 10px;
        cursor: pointer;
      }
    }

    &__thumb {
      position: absolute;
      border-radius: 999px;
      background: var(--ui-scrollbar-muted, rgba(128, 128, 128, 0.25));
      cursor: grab;
      transition: background-color 160ms ease;
      will-change: transform;

      &:hover,
      &.is-dragging {
        background: var(--ui-scrollbar-toned, rgba(128, 128, 128, 0.45));
      }

      &.is-dragging {
        cursor: grabbing;
      }

      &--vertical {
        top: 0;
        left: 2px;
        width: 6px;
      }

      &--horizontal {
        top: 2px;
        left: 0;
        height: 6px;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .av-scrollbar__bar,
    .av-scrollbar__thumb {
      transition: none;
    }
  }
}
</style>
