<script setup lang="ts">
import { useEventListener, useResizeObserver } from '@vueuse/core'
import type { CSSProperties, StyleValue } from 'vue'

type AutocompleteValue = string | number
type AutocompleteItem = Record<string, any>
type AutocompleteData = AutocompleteItem[]
type AutocompletePlacement =
  'top' | 'top-start' | 'top-end' | 'bottom' | 'bottom-start' | 'bottom-end'
type FetchSuggestionsCallback = (data: AutocompleteData) => void
type FetchSuggestions =
  AutocompleteData | ((query: string, callback: FetchSuggestionsCallback) => unknown)

interface AutocompleteProps {
  /** 绑定值；输入过程中始终回传字符串 */
  modelValue?: AutocompleteValue
  /** 候选数据：静态数组，或接收 query 与 callback 的函数（也可返回 Promise） */
  fetchSuggestions?: FetchSuggestions
  /** 候选项里作为值/显示文本的字段名 */
  valueKey?: string
  /** 函数式取数时的防抖时间，单位 ms */
  debounce?: number
  /** 弹层方向 */
  placement?: AutocompletePlacement
  /** 聚焦时是否拉取候选 */
  triggerOnFocus?: boolean
  /** 回车没有高亮项时，是否仍触发 select */
  selectWhenUnmatched?: boolean
  /** 取数时不在弹层里显示 loading */
  hideLoading?: boolean
  /** 取到数据后是否默认高亮第一项 */
  highlightFirstItem?: boolean
  /** 没有高亮候选时，回车是否交给外层表单提交 */
  submitOnEnter?: boolean
  /** 弹层宽度是否与输入框一致 */
  fitInputWidth?: boolean
  /** 上下键是否在首尾之间循环 */
  loopNavigation?: boolean
  /** 显示清空按钮 */
  clearable?: boolean
  disabled?: boolean
  readonly?: boolean
  /** 是否把弹层 Teleport 到 appendTo */
  teleported?: boolean
  /** 弹层挂载目标 */
  appendTo?: string | HTMLElement
  /** 弹层自定义 class */
  popperClass?: any
  /** 弹层自定义 style */
  popperStyle?: StyleValue
}

defineOptions({
  name: 'AvAutocomplete',
  inheritAttrs: false
})

const COMPONENT_NAME = 'AvAutocomplete'
const DROPDOWN_GAP = 4
const VIEWPORT_MARGIN = 8

const props = withDefaults(defineProps<AutocompleteProps>(), {
  modelValue: '',
  fetchSuggestions: () => [],
  valueKey: 'value',
  debounce: 300,
  placement: 'bottom-start',
  triggerOnFocus: true,
  selectWhenUnmatched: false,
  hideLoading: false,
  highlightFirstItem: false,
  submitOnEnter: false,
  fitInputWidth: false,
  loopNavigation: true,
  clearable: false,
  disabled: false,
  readonly: false,
  teleported: true,
  appendTo: 'body',
  popperClass: '',
  popperStyle: undefined
})

const emit = defineEmits<{
  'update:modelValue': [value: AutocompleteValue]
  input: [value: AutocompleteValue]
  change: [value: AutocompleteValue]
  select: [item: AutocompleteItem]
  clear: []
  focus: [event: FocusEvent]
  blur: [event: FocusEvent]
  'visible-change': [visible: boolean]
}>()

const attrs = useAttrs()
const slots = useSlots()

const rootRef = ref<HTMLDivElement>()
const inputRef = ref<any>()
const dropdownRef = ref<HTMLDivElement>()
const optionRefs = ref<(HTMLLIElement | null)[]>([])
const listboxId = `av-autocomplete-${useId()}`

const activated = ref(false)
const loading = ref(false)
const suggestions = ref<AutocompleteData>([])
const highlightedIndex = ref(-1)
const isComposing = ref(false)
const positionReady = ref(false)
const dropdownPosition = ref({ left: 0, top: 0, width: 0 })

let requestId = 0
let debounceTimer: ReturnType<typeof setTimeout> | undefined

const displayValue = computed(() =>
  props.modelValue === null || props.modelValue === undefined ? '' : String(props.modelValue)
)

const showClear = computed(
  () => props.clearable && !props.disabled && !props.readonly && displayValue.value !== ''
)

const showLoading = computed(() => loading.value && !props.hideLoading)

const isOpen = computed(
  () => activated.value && (showLoading.value || suggestions.value.length > 0)
)

const activeDescendant = computed(() =>
  isOpen.value && highlightedIndex.value >= 0
    ? `${listboxId}-option-${highlightedIndex.value}`
    : undefined
)

const dropdownStyle = computed<StyleValue>(() => {
  if (!props.teleported) {
    const style: CSSProperties = {
      position: 'absolute',
      minWidth: '100%'
    }

    if (props.fitInputWidth) style.width = '100%'
    if (props.placement.startsWith('top')) {
      style.bottom = `calc(100% + ${DROPDOWN_GAP}px)`
    } else {
      style.top = `calc(100% + ${DROPDOWN_GAP}px)`
    }

    if (props.placement.endsWith('end')) {
      style.right = '0'
    } else if (props.placement.endsWith('start')) {
      style.left = '0'
    } else {
      style.left = '50%'
      style.transform = 'translateX(-50%)'
    }

    return [style, props.popperStyle]
  }

  const style: CSSProperties = {
    position: 'fixed',
    left: `${dropdownPosition.value.left}px`,
    top: `${dropdownPosition.value.top}px`,
    minWidth: `${dropdownPosition.value.width}px`,
    visibility: positionReady.value ? undefined : 'hidden'
  }

  if (props.fitInputWidth) style.width = `${dropdownPosition.value.width}px`

  return [style, props.popperStyle]
})

const inputAttrs = computed(() => {
  const result: Record<string, any> = { ...attrs }
  // class/style 落在组件根节点上，其余属性交给 UInput 的 input
  delete result.class
  delete result.style

  return {
    ...result,
    role: 'combobox',
    'aria-haspopup': 'listbox',
    'aria-expanded': String(isOpen.value),
    'aria-controls': listboxId,
    'aria-autocomplete': 'list',
    'aria-activedescendant': activeDescendant.value,
    'aria-busy': loading.value ? 'true' : undefined
  }
})

// 只把 UInput 支持的 leading/trailing 转发下去；没有对应插槽时不创建空 slot，
// 否则 UInput 会误判为存在前后缀，进而吃掉 icon/trailing-icon 的默认渲染。
const inputSlotNames = computed(() => {
  const names: string[] = []
  if (slots.leading) names.push('leading')
  if (slots.trailing || showClear.value) names.push('trailing')
  return names
})

function warn(message: string) {
  if (import.meta.dev) console.warn(`[${COMPONENT_NAME}] ${message}`)
}

function cancelDebounce() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = undefined
  }
}

function applySuggestions(data: AutocompleteData, request: number) {
  if (request !== requestId) return

  loading.value = false
  if (!Array.isArray(data)) {
    warn('fetchSuggestions 必须给出数组')
    suggestions.value = []
    highlightedIndex.value = -1
    return
  }

  suggestions.value = data
  optionRefs.value = []
  highlightedIndex.value = data.length > 0 && props.highlightFirstItem ? 0 : -1
  nextTick(updatePosition)
}

async function fetchData(query: string) {
  const source = props.fetchSuggestions

  if (Array.isArray(source)) {
    applySuggestions(source, ++requestId)
    return
  }

  const request = ++requestId
  loading.value = true
  let settled = false

  // 后发请求会覆盖先发请求；先发请求的 callback 即使更晚回来也不能再写 suggestions
  const settle = (data: AutocompleteData) => {
    if (settled || request !== requestId) return
    settled = true
    applySuggestions(data, request)
  }

  try {
    const result = await source(query, settle)

    if (Array.isArray(result)) {
      settle(result)
    } else if (result !== undefined && !settled) {
      loading.value = false
      warn('fetchSuggestions 应返回数组，或通过 callback 回传数组')
    }
  } catch (error) {
    if (settled || request !== requestId) return
    loading.value = false
    suggestions.value = []
    highlightedIndex.value = -1
    warn(`fetchSuggestions 执行失败：${String(error)}`)
  }
}

function scheduleFetch(query: string) {
  // 先让旧请求失效，避免输入期间旧结果闪回
  requestId++
  loading.value = false
  cancelDebounce()

  if (Array.isArray(props.fetchSuggestions)) {
    fetchData(query)
    return
  }

  debounceTimer = setTimeout(
    () => {
      debounceTimer = undefined
      fetchData(query)
    },
    Math.max(0, props.debounce)
  )
}

function close() {
  activated.value = false
  loading.value = false
  suggestions.value = []
  highlightedIndex.value = -1
  positionReady.value = false
  requestId++
  cancelDebounce()
}

function updatePosition() {
  if (!props.teleported || !isOpen.value) return

  const anchor = rootRef.value
  const dropdown = dropdownRef.value
  if (!anchor || !dropdown) return

  const rect = anchor.getBoundingClientRect()
  const width = props.fitInputWidth ? rect.width : Math.max(rect.width, dropdown.offsetWidth)
  const height = dropdown.offsetHeight
  const spaceBelow = window.innerHeight - rect.bottom - DROPDOWN_GAP - VIEWPORT_MARGIN
  const spaceAbove = rect.top - DROPDOWN_GAP - VIEWPORT_MARGIN
  let useTop = props.placement.startsWith('top')

  // placement 是偏好，空间不够时在上下之间翻转
  if (!useTop && height > spaceBelow && spaceAbove > spaceBelow) useTop = true
  else if (useTop && height > spaceAbove && spaceBelow > spaceAbove) useTop = false

  let top = useTop ? rect.top - height - DROPDOWN_GAP : rect.bottom + DROPDOWN_GAP
  top = Math.max(VIEWPORT_MARGIN, Math.min(top, window.innerHeight - height - VIEWPORT_MARGIN))

  let left = rect.left
  if (props.placement.endsWith('end')) left = rect.right - width
  else if (!props.placement.endsWith('start')) left = rect.left + (rect.width - width) / 2
  left = Math.max(VIEWPORT_MARGIN, Math.min(left, window.innerWidth - width - VIEWPORT_MARGIN))

  dropdownPosition.value = { left, top, width }
  positionReady.value = true
}

function focus() {
  rootRef.value?.querySelector<HTMLInputElement>('input')?.focus()
}

function blur() {
  rootRef.value?.querySelector<HTMLInputElement>('input')?.blur()
}

function handleInput(value: string) {
  emit('input', value)
  emit('update:modelValue', value)

  if (!props.triggerOnFocus && !value) {
    close()
    return
  }

  activated.value = true
  scheduleFetch(value)
}

function handleInputMouseDown() {
  if (props.disabled || props.readonly || !props.triggerOnFocus) return
  if (isOpen.value) return

  // 输入框已聚焦时再次点击不会再触发 focus，这里手动补一次候选
  activated.value = true
  scheduleFetch(displayValue.value)
}

function handleFocus(event: FocusEvent) {
  if (props.disabled) return

  emit('focus', event)
  activated.value = true

  if (!props.triggerOnFocus || props.readonly) return

  suggestions.value = []
  highlightedIndex.value = -1
  scheduleFetch(displayValue.value)
}

function handleBlur(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (
    next instanceof Node &&
    (rootRef.value?.contains(next) || dropdownRef.value?.contains(next))
  ) {
    return
  }

  emit('blur', event)
  close()
}

function handleChange(event: Event) {
  const target = event.target as HTMLInputElement | null
  emit('change', target?.value ?? displayValue.value)
}

function handleClear() {
  if (props.disabled || props.readonly || !showClear.value) return

  emit('update:modelValue', '')
  emit('clear')
  close()
}

function handleSelect(item: AutocompleteItem) {
  const value = item[props.valueKey]
  const next = value === undefined || value === null ? '' : value

  emit('input', next)
  emit('update:modelValue', next)
  emit('select', item)
  close()
}

function handleKeyEnter() {
  if (isComposing.value) return

  if (
    isOpen.value &&
    highlightedIndex.value >= 0 &&
    highlightedIndex.value < suggestions.value.length
  ) {
    const item = suggestions.value[highlightedIndex.value]
    if (item) handleSelect(item)
    return
  }

  if (props.selectWhenUnmatched) {
    emit('select', { [props.valueKey]: displayValue.value })
    suggestions.value = []
    highlightedIndex.value = -1
    activated.value = true
    scheduleFetch(displayValue.value)
    return
  }

  activated.value = true
  scheduleFetch(displayValue.value)
}

function highlight(index: number) {
  if (!isOpen.value || loading.value || !suggestions.value.length) return

  let next = index
  if (next < 0) next = props.loopNavigation ? suggestions.value.length - 1 : -1
  if (next >= suggestions.value.length) {
    next = props.loopNavigation ? 0 : suggestions.value.length - 1
  }
  if (next < 0) {
    highlightedIndex.value = -1
    return
  }

  highlightedIndex.value = next
  nextTick(() => {
    optionRefs.value[next]?.scrollIntoView({ block: 'nearest' })
  })
}

function handleKeydown(event: KeyboardEvent) {
  if (isComposing.value || event.isComposing) return

  switch (event.key) {
    case 'ArrowDown':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(highlightedIndex.value + 1)
      break
    case 'ArrowUp':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(highlightedIndex.value - 1)
      break
    case 'Home':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(0)
      break
    case 'End':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(suggestions.value.length - 1)
      break
    case 'PageUp':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(Math.max(0, highlightedIndex.value - 10))
      break
    case 'PageDown':
      if (!isOpen.value) return
      event.preventDefault()
      highlight(Math.min(suggestions.value.length - 1, highlightedIndex.value + 10))
      break
    case 'Enter':
      // 登录等表单里，没有高亮项时回车应继续提交表单，而不是只重新拉一次候选
      if (
        props.submitOnEnter &&
        (!isOpen.value || highlightedIndex.value < 0) &&
        !props.selectWhenUnmatched
      ) {
        return
      }
      event.preventDefault()
      handleKeyEnter()
      break
    case 'Tab':
      close()
      break
    case 'Escape':
      if (isOpen.value) {
        event.preventDefault()
        event.stopPropagation()
        close()
      }
      break
  }
}

function optionRef(index: number) {
  return (element: any) => {
    optionRefs.value[index] = element as HTMLLIElement | null
  }
}

watch(isOpen, (open) => {
  emit('visible-change', open)

  if (!open) {
    positionReady.value = false
    return
  }

  if (!props.teleported) {
    positionReady.value = true
    return
  }

  positionReady.value = false
  nextTick(updatePosition)
})

watch(
  [() => props.placement, () => props.fitInputWidth, () => props.teleported, () => props.appendTo],
  () => {
    if (!isOpen.value) return
    if (!props.teleported) {
      positionReady.value = true
      return
    }
    positionReady.value = false
    nextTick(updatePosition)
  }
)

useResizeObserver(dropdownRef, updatePosition)
useResizeObserver(rootRef, updatePosition)

if (import.meta.client) {
  useEventListener(window, 'resize', updatePosition)
  useEventListener(document, 'scroll', updatePosition, { capture: true, passive: true })
  useEventListener(
    document,
    'pointerdown',
    (event) => {
      const target = event.target as Node | null
      if (!target || !isOpen.value) return
      if (rootRef.value?.contains(target) || dropdownRef.value?.contains(target)) return
      close()
    },
    { capture: true }
  )
}

onBeforeUnmount(cancelDebounce)

defineExpose({
  /** UInput 组件实例 */
  inputRef,
  /** 当前候选 */
  suggestions,
  /** 是否正在取数 */
  loading,
  /** 是否处于激活态 */
  activated,
  /** 当前高亮项下标 */
  highlightedIndex,
  /** 聚焦输入框 */
  focus,
  /** 让输入框失焦 */
  blur,
  /** 关闭候选弹层 */
  close,
  /** 手动拉取一次候选 */
  getData: fetchData,
  /** 选中某个候选项 */
  handleSelect,
  /** 高亮指定项 */
  highlight
})
</script>

<template>
  <div ref="rootRef" class="av-autocomplete" :class="attrs.class" :style="attrs.style">
    <UInput
      ref="inputRef"
      v-bind="inputAttrs"
      class="w-full"
      :model-value="displayValue"
      :disabled="disabled"
      :readonly="readonly"
      @update:model-value="handleInput"
      @change="handleChange"
      @focus="handleFocus"
      @blur="handleBlur"
      @keydown="handleKeydown"
      @mousedown="handleInputMouseDown"
      @compositionstart="isComposing = true"
      @compositionend="isComposing = false"
    >
      <template v-for="name in inputSlotNames" :key="name" #[name]="slotProps">
        <slot :name="name" v-bind="slotProps" />

        <button
          v-if="name === 'trailing' && showClear"
          type="button"
          tabindex="-1"
          class="av-autocomplete__clear"
          aria-label="清空"
          @mousedown.prevent
          @click="handleClear"
        >
          <NuxtIcon name="solar:close-circle-line-duotone" :size="16" />
        </button>
      </template>
    </UInput>

    <Teleport :to="appendTo" :disabled="!teleported">
      <Transition name="av-autocomplete-fade">
        <div
          v-if="isOpen"
          ref="dropdownRef"
          class="av-autocomplete__dropdown"
          :class="popperClass"
          :style="dropdownStyle"
        >
          <div v-if="$slots.header" class="av-autocomplete__header" @mousedown.prevent>
            <slot name="header" />
          </div>

          <AvScrollbar class="av-autocomplete__scroll" :tabindex="-1">
            <ul :id="listboxId" class="av-autocomplete__list" role="listbox">
              <li v-if="showLoading" class="av-autocomplete__loading" role="presentation">
                <slot name="loading">
                  <span class="av-autocomplete__spinner" aria-hidden="true"></span>
                  <span>加载中</span>
                </slot>
              </li>

              <template v-else>
                <li
                  v-for="(item, index) in suggestions"
                  :id="`${listboxId}-option-${index}`"
                  :key="index"
                  :ref="optionRef(index)"
                  class="av-autocomplete__option"
                  :class="{ 'is-highlighted': highlightedIndex === index }"
                  role="option"
                  :aria-selected="highlightedIndex === index"
                  @mousedown.prevent
                  @click="handleSelect(item)"
                >
                  <slot :item="item" :index="index">
                    <span class="av-autocomplete__option-label">{{ item[valueKey] }}</span>
                  </slot>
                </li>
              </template>
            </ul>
          </AvScrollbar>

          <div v-if="$slots.footer" class="av-autocomplete__footer" @mousedown.prevent>
            <slot name="footer" />
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<style lang="scss" scoped>
.av-autocomplete {
  position: relative;
  width: 100%;
}

.av-autocomplete__clear {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 18px;
  height: 18px;
  margin-inline-start: 2px;
  border-radius: 4px;
  color: var(--ui-text-dimmed);
  cursor: pointer;
  transition:
    color 120ms ease,
    background-color 120ms ease;

  &:hover {
    color: var(--ui-text-highlighted);
    background: var(--ui-bg-accented);
  }

  &:focus-visible {
    outline: 2px solid var(--ui-primary);
    outline-offset: 1px;
  }
}

.av-autocomplete__dropdown {
  z-index: 1000;
  max-width: calc(100vw - 16px);
  padding: 4px;
  overflow: hidden;
  color: var(--ui-text);
  background: var(--ui-bg-elevated);
  border: 1px solid var(--ui-border);
  border-radius: 10px;
  box-shadow:
    0 12px 32px rgba(15, 23, 42, 0.12),
    0 2px 8px rgba(15, 23, 42, 0.06);
}

.av-autocomplete__scroll {
  // AvScrollbar 的高度依赖父级高度；弹层高度是 auto，必须把 max-height 放在
  // 真正 overflow:auto 的 wrap 上，否则 wrap 会按内容撑开、看起来被裁掉却滚不动。
  :deep(.av-scrollbar__wrap) {
    max-height: 240px;
  }
}

.av-autocomplete__list {
  padding: 0;
  margin: 0;
  list-style: none;
}

.av-autocomplete__option {
  display: flex;
  align-items: center;
  min-height: 32px;
  padding: 6px 9px;
  border-radius: 6px;
  color: var(--ui-text-toned);
  font-size: 13px;
  line-height: 1.4;
  cursor: pointer;
  transition:
    color 100ms ease,
    background-color 100ms ease;

  &:hover,
  &.is-highlighted {
    color: var(--ui-text-highlighted);
    background: color-mix(in srgb, var(--ui-primary) 12%, transparent);
  }
}

.av-autocomplete__option-label {
  display: block;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.av-autocomplete__loading {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 10px;
  color: var(--ui-text-muted);
  font-size: 12px;
}

.av-autocomplete__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--ui-border);
  border-top-color: var(--ui-primary);
  border-radius: 50%;
  animation: av-autocomplete-spin 0.7s linear infinite;
}

.av-autocomplete__header {
  padding: 4px 4px 8px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--ui-border);
}

.av-autocomplete__footer {
  padding: 8px 4px 4px;
  margin-top: 4px;
  border-top: 1px solid var(--ui-border);
}

.av-autocomplete-fade-enter-active,
.av-autocomplete-fade-leave-active {
  transition:
    opacity 120ms ease,
    transform 120ms ease;
}

.av-autocomplete-fade-enter-from,
.av-autocomplete-fade-leave-to {
  opacity: 0;
  transform: translateY(-2px) scale(0.99);
}

@keyframes av-autocomplete-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .av-autocomplete__clear,
  .av-autocomplete__option,
  .av-autocomplete-fade-enter-active,
  .av-autocomplete-fade-leave-active {
    transition: none;
  }

  .av-autocomplete__spinner {
    animation: none;
  }
}
</style>
