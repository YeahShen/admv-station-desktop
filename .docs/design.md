# ADMV STATIONS 设计语言

> 适用范围：`apps/renderer-process`（Nuxt 4 + Nuxt UI 4 + Tailwind 4）。
> **动任何界面前先读这份**；新增页面、组件、状态样式都以本文为准。
>
> 事实来源（改这里之前先确认那几份文件）：`nuxt.config.ts`、`src/assets/css/*`、
> `src/pages/**`、`src/components/av/**`。本文只描述**已验证的现状**，不是理想稿。

---

## 0. 一句话

暖黄主色的**桌面工作站**：中性灰底上浮白色卡片，琥珀色只用来指路，信息密度偏高，
圆角克制，动效短促，所有滚动条都是自绘的。

---

## 1. 五条原则

1. **底是灰、内容是卡** —— 页面不是一张大纸，而是一块块浮起来的卡（`#f6f7fb` → `#fff`）。
2. **主色只用来指路** —— 黄只出现在主操作、选中态、焦点环、统计数字、状态开关上。
   整块黄底色是错的，黄色是强调不是填充。
3. **密度优先** —— 13px 正文、32px 控件、46px 表格行；11/12px 只给元信息。
4. **动效短、方向明确** —— 120–200ms，只动颜色和位移；主题切换是唯一允许「表演」的地方。
5. **暗色是同一套 token 的映射** —— 不写第二套样式表，只补 `.dark` 下的少数硬编码值。

---

## 2. 色彩

### 2.1 品牌色阶（`assets/css/themes.css` 的 `@theme static`）

| 色阶 | 值        | 说明                          |
| ---- | --------- | ----------------------------- |
| 50   | `#fdfce9` | 极浅底（选中行、标签底色）    |
| 100  | `#fbf7c6` |                               |
| 200  | `#f8ed90` |                               |
| 300  | `#f5e169` | 暗色下高对比文字              |
| 400  | `#eec821` | **暗色模式的 `--ui-primary`** |
| 500  | `#deb014` | **亮色模式的 `--ui-primary`** |
| 600  | `#c0890e` | hover 压暗的参考值            |
| 700  | `#99630f` |                               |
| 800  | `#7f4e14` |                               |
| 900  | `#6c4117` |                               |
| 950  | `#3f2109` | **黄底上的墨色文字**          |

`@theme static` 不能去掉：这批变量是给 `var()` 引用的，没有工具类引用时会被裁掉。

### 2.2 语义 token（统一走 `var(--ui-*)`，不要写裸调色板）

| Token                  | 亮色                    | 暗色                    | 用途                  |
| ---------------------- | ----------------------- | ----------------------- | --------------------- |
| `--ui-primary`         | `primary-500` `#deb014` | `primary-400` `#eec821` | 主操作、选中、焦点    |
| `--ui-bg`              | `#fff`                  | `#0e0e11`               | 最底层/浮层底色       |
| `--ui-scrollbar-muted` | `rgba(100,100,100,.1)`  | `rgba(255,255,255,.1)`  | 滚动条 thumb          |
| `--ui-scrollbar-toned` | `rgba(0,0,0,.45)`       | `rgba(255,255,255,.45)` | thumb hover/drag      |
| `--ui-scrim`           | `#211a13` 42%           | `#332c25` 45%           | UModal / UDrawer 遮罩 |

文字与描边另有一组语义 token，取值由 Nuxt UI 主题给出，**不要在页面里重定义**。
按强弱顺序用：`--ui-text-highlighted`（标题、统计数字）> `--ui-text`（正文）>
`--ui-text-toned`（表格正文）> `--ui-text-muted`（时间、排序、说明）>
`--ui-text-dimmed`（元信息、占位，**不要当选正文**）。
描边/分隔线统一 `--ui-border`；错误统一 `--ui-error`；悬浮面 `--ui-bg-elevated`、次级面
`--ui-bg-muted`。

> Nuxt UI 的 `neutral` 是 **slate**（带蓝调），所以暗色下 `--ui-bg-elevated` 偏蓝。
> 应用外壳（容器/卡片）是**中性灰**，因此这些面必须硬编码并用 `.dark &` 补暗色值，
> 不能指望 token 对齐。

### 2.3 应用外壳与卡片（token 覆盖不到的硬编码面）

| 面              | 亮色      | 暗色          | 出处                        |
| --------------- | --------- | ------------- | --------------------------- |
| 主内容容器/侧栏 | `#f6f7fb` | `#18181b`     | `MainContainer*`、`manager` |
| 卡片 / 数据面板 | `#fff`    | `#1e1e21`     | 列表页、表格卡              |
| 登录窗奶油底    | `#fdfbf0` | —（锁定亮色） | `pages/login/index.vue`     |

登录窗有一套独立的奶油色系（`--login-cream #fdfbf0`、`--login-ink #33241d`、
`--login-muted #7c6a58`、`--login-line #9a8873`、`--login-accent #deb014`、
`--login-focus #8f5f00`、`--login-danger #b42318`）。
**它只属于登录/设置窗**（`layouts/login.vue` + `colorMode: 'light'`），不要带到主界面。

### 2.4 三条硬规矩

1. **黄底必须配深墨字** `#3f2109`（primary-950）。Nuxt UI 的 solid 主按钮默认
   `text-inverted`（白字），配黄底对比度不足，**一律覆盖**：

   ```scss
   .category-primary-btn {
     background-color: var(--ui-primary);
     color: #3f2109;
     box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ui-primary) 55%, #000);

     &:hover {
       background-color: color-mix(in srgb, var(--ui-primary) 88%, #000);
     }
   }
   ```

2. **半透明色阶一律 `color-mix`**，不要手写 `rgba(222,176,20,.16)`：

   ```scss
   background: color-mix(in srgb, var(--ui-primary) 14%, transparent);
   color: color-mix(in srgb, var(--ui-primary) 70%, var(--ui-text-highlighted));
   ```

3. **禁止裸调色板**：不写 `text-gray-500` / `bg-blue-700` / `text-zinc-400`，
   一律用语义工具类（`text-muted`、`bg-elevated`、`ring-default`）或 `var(--ui-*)`。

---

## 3. 字体与排版

### 3.1 字体栈

- **正文/UI**：`'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans CJK SC', system-ui, sans-serif`
  —— 写在 `nuxt.config.ts` 的 `app.head.bodyAttrs.style`，**不要在别处再声明一次**。
- **品牌字**：`Orbitron`（`assets/fonts/Orbitron.woff2`，`main.css` 里 `@font-face`）。
  只用于 `ADMV STATION` 字标和登录页品牌标；13px / `letter-spacing: 0.18em` / 400。

### 3.2 字号阶梯（实际在用的值，不要在中间插新档位）

| 字号 | 行高    | 用途                                                   |
| ---- | ------- | ------------------------------------------------------ |
| 11   | 1.4–1.5 | 表头、分组小标题、统计标签、字段提示                   |
| 12   | 1.4–1.6 | 页头副标题、表格时间列、页脚统计、弹窗说明、字段 label |
| 13   | 1.4–1.5 | 正文、表格内容、侧栏链接、工具栏控件、输入框           |
| 14   | 1.5     | 表单 label（`AvForm` 默认）、按钮 md                   |
| 15   | 1.25    | 侧栏面板标题                                           |
| 17   | 1.3     | 页面标题（`h1`）                                       |
| 22   | 1       | 统计数字（页头右上）                                   |
| 26   | 36px    | 登录页大标题（唯一一处）                               |
| 36   | 1.15    | 管理总览「馆藏索引」的影像名称与数量（唯一一处）       |

- 字重：正文 `400`；表格名次/标题 `500`；页面标题、统计数字 `600`。
- 36 只属于 `/manager` 总览的「馆藏索引」影像栏：它是陈列面，不是列表页，不要在别处复用。
- 数字：统计、时间、排序、分页全部加 `font-variant-numeric: tabular-nums`，
  避免刷新时数字跳动。
- 表头：`11px / 500 / letter-spacing: 0.04em / text-dimmed / 左对齐 / nowrap`。
- 节标题（侧栏分组）：`11px / 500 / text-muted`，右侧接 1px 分隔线 + 计数。
- 页面页头**只占一行**：3×16 的 primary 色块（左沿与工具栏、卡片同一条线），
  后面接 `h1 17px` 标题；只有需要点明当前对象（如写真集图片页的写真集标题）时
  才接 `12px / text-dimmed` 的行内副标题（窄窗口省略号），不要写「维护演员分类」
  这类复述页面用途的副标题。不要另起一行写副标题，也不要在右上角放 `22px` 总数
  —— 列表页的计数已经在卡片页脚，「本页 N 条 / 共 N 条」。

### 3.3 文本选择的例外

`reset.css` 全局 `user-select: none`（Electron 防误拖拽）。
需要可复制的文本（错误详情、日志、脚本内容）必须在该元素上显式放开
`user-select: text`。

---

## 4. 尺寸与间距

### 4.1 外壳

| 量             | 值                   | 变量/出处                     |
| -------------- | -------------------- | ----------------------------- |
| 顶栏高度       | 50px                 | `--navbar-height`             |
| 左侧栏宽度     | 60px                 | `--sidebar-width`             |
| 内容区内缩     | `py-2 pr-2` = 8px    | `layouts/default.vue`         |
| 面板圆角       | 12px（`rounded-xl`） | 各 Container                  |
| manager 侧栏宽 | 220px（`w-55`）      | `pages/(manager)/manager.vue` |
| 页面内边距     | 24px                 | `.manager-content`            |

### 4.2 控件与行

| 元素             | 高度  | 圆角 | 备注                              |
| ---------------- | ----- | ---- | --------------------------------- |
| 按钮 / 输入 `md` | 32px  | 6–10 | 默认尺寸，工具栏、表单主控件      |
| 按钮 / 输入 `sm` | 28px  | 6    | 稠密区（页脚每页条数）            |
| 按钮 `xs`        | 24px  | 6–8  | 搜索框清空按钮（24×24 自定义）    |
| 表格行内图标按钮 | 28×28 | 8    | 编辑 / 删除 / 查看分集            |
| 表格表头         | 36px  | —    | sticky 时必须不透明               |
| 表格数据行       | 46px  | —    | `vertical-align: middle`          |
| 卡片页脚         | 48px  | —    | 统计 + 分页                       |
| 分页页码 chip    | 28px  | 8    | 激活态：primary 18% 底 + 深色文字 |
| 名称首字母徽标   | 26px  | 8    | primary 14% 底 + 1px 内描边       |

### 4.3 间距

- 间距用 2 的倍数，常用 `4 / 6 / 8 / 12 / 16 / 24`；不要出现 5、7、13 这类值。
- 组件内 gap 常用 6–8；区块之间 12–16；页面顶部到第一个区块 16。
- 卡片与上方工具栏之间 12。

---

## 5. 层次、描边与阴影

- 卡片：`1px solid var(--ui-border)` + 双层阴影

  ```scss
  box-shadow:
    0 1px 2px rgba(24, 24, 27, 0.04),
    0 18px 40px -32px rgba(24, 24, 27, 0.35);

  .dark & {
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.45),
      0 18px 40px -32px rgba(0, 0, 0, 0.85);
  }
  ```

- 分隔线一律 1px `var(--ui-border)`；表格行用 `border-top`，不要给每个格子画框。
- **不用**大面积模糊、发光、渐变背景。唯一例外是悬浮窗的玻璃拟态
  （`backdrop-filter: blur(12px)` + 半透明白），见 `pages/float/index.vue`。
- 层次靠「底色深浅 + 1px 描边」，不靠重阴影。

---

## 6. 布局骨架

```
┌──────────────────────────────────────────────────────────┐
│ Navbar 50px（-webkit-app-region: drag；右侧窗口控件 no-drag）│
├────┬─────────────────────────────────────────────────────┤
│ S  │  8px 内缩                                             │
│ i  │  ┌───────────────┐ ┌───────────────────────────────┐ │
│ d  │  │ 管理侧栏 220  │ │ 内容卡 #f6f7fb / #18181b      │ │
│ e  │  │ #f6f7fb       │ │  AvScrollbar 承载滚动         │ │
│ 60 │  └───────────────┘ └───────────────────────────────┘ │
└────┴─────────────────────────────────────────────────────┘
```

- `html / body / #__nuxt` 全部 `overflow: hidden`（`reset.css`），
  **窗口本身不滚**；滚动只发生在 `AvScrollbar` 里。
- 页面自己不要再造主滚动容器。数据区内部需要独立滚动时（例如表格撑满卡片），
  必须自绘滚动条样式对齐 `AvScrollbar`（见 §7.8）。
- 页面内部纵向布局用 flex：`页面 = flex column`，中间那块 `flex: 1; min-height: 0`。
  需要「数据少也要占满」时，页面对高度要有确定值（`height: calc(100vh - …)`），
  因为 `AvScrollbar` 的内容层是 auto 高度，`height: 100%` 解析不出来。
- 拖拽区：顶栏整条可拖，交互元素加 `no-drag` 工具类。

---

## 7. 组件规范

### 7.1 按钮

- 首选 `<UButton>`。三个层级：**主操作**（primary 实心，黄底墨字）→ **次操作**
  （`variant="outline"` / `soft`，中性色）→ **低频/危险**（`ghost` + `color="neutral"`，
  hover 才出底；行内删除图标用 `color="neutral"` + 自定义 hover 变红，见 §7.3 操作列）。
- 工具栏：主操作放最右，筛选/查询在左，两者之间用 `flex: 1` 的空白分隔。
- 一行多按钮时只用一种尺寸（通常 `size="md"`），不要大小混排。
- 图标按钮必须同时给 `icon` + `aria-label`，并用 `UTooltip` 补文字。
- **不可逆操作的确认按钮**才用 `color="error"`（红底白字）；不要自己调红色，
  也不要把整个按钮组染红。

### 7.2 输入 / 选择

- `size="md"` + `:ui="{ base: 'text-[13px] rounded-lg' }"`：32px 高、13px 字，
  与 `UButton size="md"` 对齐。
- 搜索框给 `icon="solar:magnifier-outline"`，有内容时在 `#trailing` 放清空按钮
  （`size="xs"` ghost，24×24），清除后立即重查。
- 筛选下拉用 `USelect` + `:items`，宽度 100–140px，别用原生 `<select>`。
- 布尔开关用 `USwitch`：表格里 `size="xs"` + 右侧 12px 文案（启用/停用），
  请求中 `:disabled`，成功后以服务端回写为准。

### 7.3 表格

结构固定为「卡片 > 滚动区 > table + 状态层 > 页脚」：

| 部位     | 规范                                                                         |
| -------- | ---------------------------------------------------------------------------- |
| 卡片     | 圆角 14、`1px var(--ui-border)`、卡片底色（§2.3）、`overflow: hidden`        |
| 滚动区   | `flex: 1; min-height: 0; overflow: auto`，自绘滚动条                         |
| 表头     | 36px、11px、`--ui-text-dimmed`、`position: sticky; top: 0`、背景不透明       |
| 行       | 46px、13px、`--ui-text-toned`、`border-top: 1px var(--ui-border)`            |
| 行 hover | `rgba(24,24,27,.035)` / 暗色 `rgba(255,255,255,.055)`                        |
| 首列     | 26px 首字母徽标 + 13px/500 名称，`text-overflow: ellipsis`                   |
| 列宽     | 百分比（名称 34%、排序 8%、状态 13%、时间各 16%、操作 13%）                  |
| 操作列   | 右对齐，28×28 ghost 图标按钮；双操作列 96px，三操作列 128px；删除 hover 变红 |
| 页脚     | 48px、`flex: none`、`border-top`、浅底：共 N 条 + 每页条数 + 分页            |

- `table-layout: fixed`（否则省略号不生效），`min-width: 760px` 兜窄窗。
- AG Grid 以 1380×858 窗口为基准：首列 `flex: 1`，其余列固定宽，保证默认窗口下没有横向滚动。
- 媒体表格封面统一为 1.77 宽高比缩略图（64px 宽、圆角 8、`object-fit: cover`），媒体列表行高与骨架行同步为 66px。
- 状态分层渲染，**互斥**：骨架（6 行）→ 数据行 → 空态/错误态。
- 空态 / 错误态不要塞进 `<tbody>`（会把行高撑变形，且表格的 `height: 100%` 在
  flex 派生的滚动容器里不生效）。用**绝对定位覆盖层**：从表头下沿铺到卡片底部、
  垂直居中，`role="status"`（错误用 `role="alert"`），带一个明确的操作按钮。
- 有数据进行后台刷新时不要清空表格：保留旧数据 + 半透明 veil + 20px spinner。

### 7.4 分页

- 页码 chip 28×28、圆角 8、12px tabular-nums；激活态 primary 18% 底 + 深色字重 500。
- 前后翻页用 `solar:alt-arrow-left-outline` / `-right-outline`，14px。
- 页码超过 7 页时折叠成 `1 … 当前±1 … 末页`。
- 必须带 `nav[aria-label="分页"]` 与 `aria-current="page"`。

### 7.5 弹窗与抽屉

| 场景                   | 组件      | 尺寸 / 形态                      |
| ---------------------- | --------- | -------------------------------- |
| 新建/编辑表单          | `UDrawer` | `direction="right"`，440px，满高 |
| 删除确认、不可逆的追问 | `UModal`  | 460px，`rounded-2xl`             |

- 抽屉默认的拖拽把手（`handle`）在桌面端用不上，`:handle="false"`；**同时要给
  `:handle-only="true"`** —— vaul 默认连面板本身都能拖，在表单里框选文字就会把抽屉甩出去。
  主题把内边距/滚动堆在 `container` 上，要拆开：头尾固定、只有 body 滚。
- 表单的提交按钮若放在 `#footer`（布局更稳），必须用
  `<UButton type="submit" form="<表单 id>">` 关联回 `AvForm`，这样回车仍然有效。
- 提交中要 `:dismissible="!submitting"` + `:close="!submitting"`，防止把请求关掉。
- 服务端返回的业务错误（400/409）**留在弹窗内就地展示**，不要把用户赶出去重填。
- 遮罩统一走 `--ui-scrim`（`main.css` 定义，`[data-slot='overlay']` 全局生效，
  抽屉和确认弹窗共用）。**不要**给单个抽屉传 `overlay` 类，也**不要**退回主题默认的
  `bg-elevated/75`：`neutral` 是 slate（冷蓝），亮色下那层是 75% 的浅蓝白，打开抽屉
  时整屏被提亮发蓝，白色面板反而和背景糊在一起。

### 7.6 表单

- 仓库自带 `AvForm` / `AvFormItem`（`src/components/av/form/`），校验基于
  async-validator，`rules` 支持 `trigger: 'blur' | 'change'`。
- 表单标签用 `label-position="top"`，label `12–13px / 500 / --ui-text-muted`，
  与控件间距 5–6px。
- `AvFormItem` 的错误提示默认绝对定位，会压住下一个字段 —— 页面里要改成
  流内独占一行：

  ```scss
  :deep(.av-form-item__error) {
    position: relative;
    top: auto;
    left: auto;
    flex-basis: 100%;
  }
  ```

- 字段提示（如「数字越小越靠前」）11px、`--ui-text-dimmed`、`flex-basis: 100%`。
- 必填靠 label 星号（`AvFormItem` 从规则里的 `required` 自动渲染），**不要**在每个可选字段上
  挨个写「选填」。hint 只留用户猜不到的那一句（格式、上限、PUT 的「留空即清空」），
  能用 placeholder 示例表达的就别再加一行说明。
- 新记录给合理默认值（例如排序取当前页最大值 +1），减少必填负担。
- 打开表单时焦点落在第一个输入框（`autofocus`）。

### 7.7 反馈

| 场景                | 用法                                                    |
| ------------------- | ------------------------------------------------------- |
| 成功/失败的轻量结果 | `useToast().add({ title, description, color })`，右下角 |
| 表单里的服务端错误  | 弹窗内红色提示条（`--ui-error` 10% 底 + 图标 + 文案）   |
| 列表后台刷新        | 卡片内 veil（卡片底色 62% + `blur(1px)`）+ 20px spinner |
| 首屏加载            | 骨架行（10px 圆角条，1.6s 呼吸）                        |
| 登录失效            | 文案固定为「登录已失效，请重新登录」                    |

Toast 的 `title` 用动词短语（已创建/已删除/已停用），`description` 放对象名。

### 7.8 滚动条

- 统一用 `<AvScrollbar>`：`height: 100%`、overlay 样式、10px 感应区 + 6px thumb、
  圆角 999、悬停/聚焦才显示（160ms 淡入）。
- 颜色取 `--ui-scrollbar-muted` / `--ui-scrollbar-toned`。
- 内部自建滚动区（如表格）必须补同款样式，否则会冒出系统粗滚动条：

  ```scss
  &::-webkit-scrollbar {
    width: 8px;
    height: 8px;
  }
  &::-webkit-scrollbar-thumb {
    background: var(--ui-scrollbar-muted);
    border-radius: 4px;
  }
  ```

### 7.9 图标

- 集合前缀 `solar:`（`@iconify-json/solar`），风格优先 `-broken` / `-outline`，
  实心只用 `-bold`（窗口控件、危险操作）。
- 自定义集合前缀 `amy:`，目录 `src/assets/icons`，目前有
  `favicon / full-screen / restore / moon / sun`。用 `<NuxtIcon name="amy:xxx" />`。
- 尺寸：表格行内 16、输入框内 16、按钮 md 20、页头状态图标 30。
- 用一个图标表达同一动作时前后一致（搜索永远是 `solar:magnifier-outline`）。

### 7.10 空态与错误态文案

- 标题：短句，说明「没有什么」（`还没有创作者分类` / `没有匹配的分类` / `列表加载失败`）。
- 描述：一句话给出下一步（`先建一个分类，创作者才能按类型归档。`）。
- 动作：**一个**明确按钮（新建 / 清空筛选 / 重试），不要三个。
- 区分「库为空」和「筛选无结果」——两者文案和动作不同。

---

## 8. 动效

| 场景                | 时长      | 方式                                                   |
| ------------------- | --------- | ------------------------------------------------------ |
| hover / 颜色变化    | 120–160ms | `background-color`、`color`                            |
| 进出场（弹层/遮罩） | 140–200ms | `opacity` + `translateY(±4~12px)`                      |
| 页面切换            | 250ms     | 纯 `opacity`（`app.vue` 的 `.page-*`）                 |
| 主题切换            | 600ms     | View Transitions 圆形扩散，`cubic-bezier(.65,0,.35,1)` |
| 骨架呼吸            | 1600ms    | `opacity` 0.5 ↔ 1                                      |

- 缓动：默认 `ease`；登录页用 `cubic-bezier(0.2, 0.8, 0.2, 1)`。
- 只动 `opacity / transform / background-color / color`，不要动宽高和布局属性。
- **每个**过渡都要有 `@media (prefers-reduced-motion: reduce)` 兜底（现有页面都有）。
- 不要给卡片加悬停放大、不要给表格行加位移。

---

## 9. 暗色模式

- 开关在**主进程**：`utils/color-model.ts` + `--amy-color-mode` cookie，
  渲染进程用 `composables/useColorMode.ts` 只做「切 class」：
  `html.classList.toggle('dark'|'light')` + `color-scheme`。
- `nuxt.config.ts` 已关掉 Nuxt UI 的 `ui.colorMode`。**不要**用 Nuxt UI 的
  `useColorMode()`，也不要用 `@nuxtjs/color-mode`。
- 配色切换动画在 `components/av/SwitchColorMode.vue`（View Transitions API，
  不支持时直接切）。动它之前先读那 50 行注释。
- 组件里写暗色：scoped SCSS 用 `.dark &` 嵌套；模板里可用 Tailwind `dark:`
  （Nuxt UI 的 `@custom-variant dark` 认 `.dark`）。
- 新增任何硬编码色值，必须同时给暗色值，并在代码里说明为什么不能用 token。

---

## 10. 代码组织与写法

- **布局用 Tailwind 工具类**（`flex`、`gap-x-2`、`w-55`、`h-(--navbar-height)`、
  `bg-[#f6f7fb] dark:bg-[#18181b]`）；**组件内部与状态用 scoped SCSS + BEM**
  （`.block__element`、`.block--modifier`、`is-*` 状态类）。
- 视觉值优先取 token（`var(--ui-*)`），工具类取语义名（`text-muted`、`ring-default`）。
- 覆盖 Nuxt UI 组件样式时，**优先用无 layer 的 scoped 类选择器**：`main.css` 里
  明确记录过——无 layer 的声明优先级高于 Tailwind 的 `@layer utilities`，
  所以 `.category-primary-btn { background-color: … }` 能直接盖掉 `bg-primary`，
  不需要 `!important`。
- 需要穿透子组件内部时用 `:deep(...)`；被 Teleport 到 body 的内容
  （Modal/Drawer 的 slot 内容仍带本组件 scope id）用普通类，
  **弹层容器本身**用 `:global(.xxx)` 或 `:ui` 传 Tailwind 类。
- 新组件：业务通用件放 `src/components/av/`（`AvForm`、`AvScrollbar`、
  `AvAutocomplete`、`AvSwitchColorMode`），窗口控件放 `src/components/av/window/`，
  布局件放 `src/components/layout/`。
- 组件目录下只放 `.vue`（`nuxt.config.ts` 的 `components` 已限定扩展名，
  同级的 `.ts` 不会被注册成组件）。
- 注释写「为什么」：布局常量的由来、token 覆盖的原因、协议/后端的约束。
- `assets/css/component.css` 里的 `.card` 是早期示例，**不要用**。

---

## 11. 可访问性

- 所有可交互元素要有可见焦点：`outline: 2px solid var(--ui-primary); outline-offset: 1~2px`
  （`:focus-visible`，不要用 `:focus`）。
- 图标按钮必须有 `aria-label`；中文即可（`编辑 45632`、`删除 45632`、`上一页`）。
- 状态变化用 `role="status"` / `aria-live="polite"`；错误用 `role="alert"`。
- 表格：`<th scope="col">`、`<caption>`（视觉隐藏）、`aria-busy`、行内操作带对象名。
- 分页容器 `nav[aria-label="分页"]`，当前页 `aria-current="page"`。
- 正文对比度 ≥ 4.5:1：`--ui-text-dimmed` 只用于元信息，不要当正文色。

---

## 12. 不要做

- ✗ 黄底白字（对比度不足）；彩色渐变、霓虹阴影、玻璃拟态（悬浮窗除外）
- ✗ 卡片套卡片套卡片；一屏超过两层「浮起的卡」
- ✗ `text-gray-* / bg-blue-* / text-zinc-*` 这类裸调色板
- ✗ 用 Nuxt UI 的 `useColorMode`（会跟主进程的 colorMode 打架）
- ✗ 给页面自己加主滚动条（滚动归 `AvScrollbar`）
- ✗ 把 12px 以下的字用作正文；把 `--ui-text-dimmed` 当选正文色
- ✗ 在 `<tbody>` 里放空态/错误态（会把行高撑变形）
- ✗ 用 `!important` 硬怼 Nuxt UI 默认样式（先试无 layer 的类选择器）
- ✗ 用 `bg-elevated/75` 当遮罩（slate 冷调，亮色下会把整屏提亮发蓝，改 `--ui-scrim`）
- ✗ 表格/工具栏用 >16px 的大圆角；按钮大小混排
- ✗ 没有 `prefers-reduced-motion` 兜底的动画

---
