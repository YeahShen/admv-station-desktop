# AvAutocomplete 自动完成

基于 Nuxt UI `UInput` 的自动完成输入框，交互参考 Element Plus `Autocomplete`：聚焦/输入后拉取候选，支持键盘选择、清空、异步 loading、Teleport 弹层和自定义选项内容。

文件位置：`components/av/Autocomplete.vue`，Nuxt 自动注册为 `<AvAutocomplete>`。

## 特性

- 静态数组、callback、Promise 三种候选来源。
- 输入防抖，后发请求会丢弃先发请求的迟到结果。
- 键盘：`↑` `↓` `Home` `End` `PageUp` `PageDown` `Enter` `Tab` `Esc`，支持首尾循环。
- 组合输入（中文输入法）期间回车不会误选。
- 默认 `Teleport` 到 `body`，使用 `position: fixed` 跟随输入框；空间不足时自动上下翻转，滚动/缩放时同步位置。
- 支持 `clearable`、`disabled`、`readonly`、自定义前后缀、`header`/`footer`/`loading`/选项插槽。
- 输入框使用 `role="combobox"`，候选列表使用 `role="listbox"`，高亮项通过 `aria-activedescendant` 关联。

## 基础用法

```vue
<script setup lang="ts">
const keyword = ref('')

const creators = [
  { value: '林晚', name: '林晚' },
  { value: '陈默', name: '陈默' },
  { value: '苏禾', name: '苏禾' }
]
</script>

<template>
  <AvAutocomplete
    v-model="keyword"
    :fetch-suggestions="creators"
    placeholder="搜索创作者"
    clearable
  />
</template>
```

静态数组会**原样展示**，不会按输入内容做本地过滤。需要过滤时使用函数式取数。

## 异步取数

### callback

```vue
<script setup lang="ts">
type Creator = { value: string; name: string }

async function searchCreators(query: string, callback: (data: Creator[]) => void) {
  const data = await $request<Creator[]>('/creators/search', {
    query: { keyword: query }
  })
  callback(data)
}
</script>

<template>
  <AvAutocomplete v-model="keyword" :fetch-suggestions="searchCreators" />
</template>
```

### Promise

```ts
async function searchCreators(query: string) {
  return await $request<Creator[]>('/creators/search', {
    query: { keyword: query }
  })
}
```

函数可以只使用 callback，也可以只返回 Promise；两者同时使用时会以先到的一次结果为准。

## 自定义选项

```vue
<AvAutocomplete
  v-model="keyword"
  :fetch-suggestions="creators"
  value-key="name"
  placeholder="搜索创作者"
>
  <template #default="{ item, index }">
    <div class="flex w-full items-center justify-between gap-3">
      <span>{{ item.name }}</span>
      <span class="text-dimmed text-xs">#{{ index + 1 }}</span>
    </div>
  </template>
</AvAutocomplete>
```

默认插槽参数：

```ts
{
  item: Record<string, any>
  index: number
}
```

## 清空、禁用、尺寸

`AvAutocomplete` 会把除 `class` / `style` 外的属性透传给 `UInput`，所以 `placeholder`、`icon`、`size`、`ui`、`name`、`id` 等可以直接使用。

```vue
<AvAutocomplete
  v-model="keyword"
  :fetch-suggestions="creators"
  icon="solar:user-rounded-outline"
  size="sm"
  clearable
  placeholder="筛选创作者"
/>
```

`class` 和 `style` 作用在组件根节点（外层定位容器）上。

## header / footer / loading

```vue
<AvAutocomplete v-model="keyword" :fetch-suggestions="searchCreators">
  <template #header>
    <div class="px-1 text-xs text-dimmed">最近搜索</div>
  </template>

  <template #footer>
    <div class="px-1 text-xs text-dimmed">按 Enter 选择第一项</div>
  </template>

  <template #loading>
    <span>正在搜索…</span>
  </template>
</AvAutocomplete>
```

没有候选且不在 loading 状态时，弹层不会出现（Element Plus 也没有空状态弹层）。`header` / `footer` 只会在弹层出现时一起显示。

`header` / `footer` 默认会阻止 `mousedown` 抢走输入框焦点，请放普通展示内容；需要交互控件时建议放在弹层外。

## 受控方法

```vue
<script setup lang="ts">
const acRef = useTemplateRef('acRef')
</script>

<template>
  <AvAutocomplete ref="acRef" v-model="keyword" :fetch-suggestions="creators" />
  <UButton label="聚焦" @click="acRef?.focus()" />
  <UButton label="关闭候选" @click="acRef?.close()" />
</template>
```

## Props

| 属性                  | 类型                                                                              | 默认值           | 说明                                                                            |
| --------------------- | --------------------------------------------------------------------------------- | ---------------- | ------------------------------------------------------------------------------- |
| `modelValue`          | `string \| number`                                                                | `''`             | 绑定值；输入过程中回传字符串                                                    |
| `fetchSuggestions`    | `AutocompleteData \| Function`                                                    | `() => []`       | 静态数组，或 `(query, callback) => unknown`（返回数组/Promise 或调用 callback） |
| `valueKey`            | `string`                                                                          | `'value'`        | 候选项中作为值/文本的字段                                                       |
| `debounce`            | `number`                                                                          | `300`            | 函数式取数的防抖时间（ms）                                                      |
| `placement`           | `'top' \| 'top-start' \| 'top-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end'` | `'bottom-start'` | 弹层方向；空间不足时 Teleport 模式会自动翻转                                    |
| `triggerOnFocus`      | `boolean`                                                                         | `true`           | 聚焦时是否拉取候选                                                              |
| `selectWhenUnmatched` | `boolean`                                                                         | `false`          | 回车没有高亮项时是否仍触发 `select`                                             |
| `hideLoading`         | `boolean`                                                                         | `false`          | 是否隐藏弹层里的 loading 行                                                     |
| `highlightFirstItem`  | `boolean`                                                                         | `false`          | 拿到候选后是否默认高亮第一项                                                    |
| `submitOnEnter`       | `boolean`                                                                         | `false`          | 没有高亮候选项时，回车交给外层表单提交（登录场景常用）                          |
| `fitInputWidth`       | `boolean`                                                                         | `false`          | 弹层宽度是否强制等于输入框宽度                                                  |
| `loopNavigation`      | `boolean`                                                                         | `true`           | 上下键是否首尾循环                                                              |
| `clearable`           | `boolean`                                                                         | `false`          | 显示清空按钮                                                                    |
| `disabled`            | `boolean`                                                                         | `false`          | 禁用输入框                                                                      |
| `readonly`            | `boolean`                                                                         | `false`          | 只读；不会因为聚焦拉取候选                                                      |
| `teleported`          | `boolean`                                                                         | `true`           | 是否 Teleport 弹层                                                              |
| `appendTo`            | `string \| HTMLElement`                                                           | `'body'`         | Teleport 目标                                                                   |
| `popperClass`         | `any`                                                                             | `''`             | 弹层额外 class                                                                  |
| `popperStyle`         | `StyleValue`                                                                      | `undefined`      | 弹层额外 style                                                                  |

`fetchSuggestions` 的完整签名：

```ts
type AutocompleteData = Record<string, any>[]

type FetchSuggestions =
  AutocompleteData | ((query: string, callback: (data: AutocompleteData) => void) => unknown)
```

函数可以只调用 `callback`（返回 `void`），也可以直接返回数组或 `Promise<AutocompleteData>`；返回值按 `unknown` 处理，组件内部会做数组判断。

## Events

| 事件                | 参数               | 说明                                                              |
| ------------------- | ------------------ | ----------------------------------------------------------------- |
| `update:modelValue` | `string \| number` | 输入或选中时更新绑定值                                            |
| `input`             | `string \| number` | 输入或选中时触发                                                  |
| `change`            | `string \| number` | 输入框原生 change（通常失焦时）                                   |
| `select`            | `item`             | 选中候选项；`selectWhenUnmatched` 时为 `{ [valueKey]: 当前输入 }` |
| `clear`             | —                  | 点击清空按钮                                                      |
| `focus`             | `FocusEvent`       | 输入框聚焦                                                        |
| `blur`              | `FocusEvent`       | 输入框失焦（焦点移入弹层时不触发）                                |
| `visible-change`    | `boolean`          | 弹层出现/消失；这是本组件额外提供的事件                           |

## Slots

| 插槽       | 参数              | 说明                                                     |
| ---------- | ----------------- | -------------------------------------------------------- |
| `default`  | `{ item, index }` | 自定义候选项内容                                         |
| `loading`  | —                 | 自定义 loading 内容                                      |
| `header`   | —                 | 弹层顶部                                                 |
| `footer`   | —                 | 弹层底部                                                 |
| `leading`  | —                 | 透传给 `UInput` 的 leading 插槽（会覆盖 `icon`）         |
| `trailing` | —                 | 透传给 `UInput` 的 trailing 插槽；清空按钮会追加在它后面 |

Element Plus 的 `prefix` / `suffix` 请分别用 `leading` / `trailing` 代替；`prepend` / `append` 不提供。

## Exposes

| 方法/属性            | 说明              |
| -------------------- | ----------------- |
| `inputRef`           | `UInput` 组件实例 |
| `suggestions`        | 当前候选数组      |
| `loading`            | 是否正在取数      |
| `activated`          | 是否处于激活态    |
| `highlightedIndex`   | 当前高亮项下标    |
| `focus()`            | 聚焦输入框        |
| `blur()`             | 让输入框失焦      |
| `close()`            | 关闭候选弹层      |
| `getData(query)`     | 手动拉取一次候选  |
| `handleSelect(item)` | 选中指定候选项    |
| `highlight(index)`   | 高亮指定下标      |

## 键盘行为

| 按键                  | 行为                                                                                    |
| --------------------- | --------------------------------------------------------------------------------------- |
| `↓` / `↑`             | 在候选中移动；首尾是否循环由 `loopNavigation` 控制                                      |
| `Home` / `End`        | 跳到第一项 / 最后一项                                                                   |
| `PageUp` / `PageDown` | 一次移动 10 项                                                                          |
| `Enter`               | 有高亮项时选中；否则按 `selectWhenUnmatched` / `submitOnEnter` 决定未匹配选择或表单提交 |
| `Tab`                 | 关闭候选，焦点继续按浏览器顺序移动                                                      |
| `Esc`                 | 关闭候选并阻止事件继续冒泡                                                              |

`Enter` 默认会阻止表单默认提交；设置 `submitOnEnter` 后，在没有高亮候选时会交给外层表单提交。中文输入法组合期间不会触发选择。

## 注意事项

- **静态数组不本地过滤**：它和 Element Plus 一样是“固定候选”，需要按输入过滤时请使用函数。
- 函数式取数必须**返回数组**或**调用 callback**；两者都没有时 loading 会保持，直到组件关闭或下一次请求。
- 后发请求会覆盖先发请求；被覆盖的回调不会写入候选。
- 默认 `teleported: true`，弹层挂在 `body` 上，避免被 `overflow: hidden` 的弹窗/卡片裁切；需要跟着局部容器滚动时可以设 `:teleported="false"`，但要自行保证容器不裁切弹层。
- 弹层最小宽度等于输入框宽度（`fitInputWidth` 为 `true` 时强制相等），最宽不超过视口；候选区最大高度 `240px`。
- 清空只触发 `update:modelValue` 和 `clear`，不会额外触发 `input` / `change`。
- `icon` 与自定义 `leading` 同时使用时，以 `leading` 为准；`trailing-icon` 与清空按钮同时使用时，清空按钮使用 trailing 插槽，`trailing-icon` 不再单独渲染。
- 未实现 Element Plus 的 `showArrow`、`popperOptions`、`prefix`/`suffix`/`prepend`/`append`。
- 下拉候选没有内置空状态；没有候选时直接收起。
