<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue';
import { useResizeObserver } from '@vueuse/core';
import type { CSSProperties } from 'vue';
import { formContextKey, formItemContextKey } from '../constants';

defineOptions({ name: 'AvLabelWrap' });

const { isAutoWidth, updateAll } = defineProps<{
  isAutoWidth: boolean;
  updateAll: boolean;
}>();

const formContext = inject(formContextKey, undefined);
const formItemContext = inject(formItemContextKey, undefined);
if (!formItemContext) {
  throw new Error('[AvLabelWrap] usage: <AvFormItem><AvLabelWrap /></AvFormItem>');
}

const el = ref<HTMLDivElement>();
const computedWidth = ref(0);

const getLabelWidth = (): number => {
  const firstElementChild = el.value?.firstElementChild;
  if (!firstElementChild) return 0;
  const width = window.getComputedStyle(firstElementChild).width;
  const parsedWidth = Number.parseFloat(width);
  return Number.isNaN(parsedWidth) ? 0 : Math.ceil(parsedWidth);
};

const updateLabelWidth = (action: 'update' | 'remove' = 'update'): void => {
  void nextTick(() => {
    if (!formItemContext.hasLabel || !isAutoWidth) return;
    if (action === 'update') {
      computedWidth.value = getLabelWidth();
    } else {
      formContext?.deregisterLabelWidth(computedWidth.value);
    }
  });
};

const updateLabelWidthFn = (): void => updateLabelWidth('update');

onMounted(updateLabelWidthFn);
onBeforeUnmount(() => updateLabelWidth('remove'));
onUpdated(updateLabelWidthFn);

watch(computedWidth, (val, oldVal) => {
  if (updateAll) {
    formContext?.registerLabelWidth(val, oldVal ?? 0);
  }
});

const labelElement = computed<HTMLElement | null>(() => {
  const firstElementChild = el.value?.firstElementChild;
  return typeof HTMLElement !== 'undefined' && firstElementChild instanceof HTMLElement
    ? firstElementChild
    : null;
});

useResizeObserver(labelElement, updateLabelWidthFn);

const wrapperStyle = computed<CSSProperties>(() => {
  if (!isAutoWidth) return {};
  const autoLabelWidth = formContext?.autoLabelWidth;
  if (!formItemContext.hasLabel || !autoLabelWidth || autoLabelWidth === 'auto') return {};

  const labelWidth = Number.parseInt(autoLabelWidth, 10);
  if (Number.isNaN(labelWidth)) return {};

  const marginWidth = Math.max(0, labelWidth - computedWidth.value);
  if (!marginWidth) return {};

  const labelPosition = formItemContext.labelPosition || formContext?.labelPosition;
  const marginPosition = labelPosition === 'left' ? 'marginRight' : 'marginLeft';
  return { [marginPosition]: `${marginWidth}px` };
});
</script>

<template>
  <div v-if="isAutoWidth" ref="el" class="av-form-item__label-wrap flex" :style="wrapperStyle">
    <slot />
  </div>
  <slot v-else />
</template>
