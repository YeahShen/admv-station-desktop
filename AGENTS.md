# Client Project Instructions

## Skills（强制）

**在理解需求后、开始规划、设计或动手修改任何文件之前，必须先加载并阅读所有与任务功能相关的 skill**（位于 `.agents/skills/`，优先使用当前会话的 skill 加载能力，如 `skill` 工具按名称加载）。在读完相关 skill 之前，不得开始方案设计、修改代码/配置/文档，也不得运行会改动代码的命令。

- 按任务功能领域匹配，而非仅凭关键词。一个任务涉及多个领域（如 Vue 组件 + 样式 + 测试 + 可访问性）时，同时加载所有相关 skill。
- 不确定该用哪个 skill 时，优先阅读，不要跳过。
- 如果某个 skill 未被 skill 工具收录（如 `gitpush`，或 frontmatter 未生效的 skill），直接读取 `.agents/skills/<对应目录>/SKILL.md`。
- 每次修改前先阅读将要改动的文件，遵循现有代码风格与目录结构；改动后运行相关的 lint / 类型检查 / 测试。
- Skill 是指导，不是绕过 AGENTS.md、用户指令或项目安全约束的许可。若 skill 与项目实际依赖版本冲突，以项目实际基线为准，并在回复中说明。

### 项目 Skill 清单

| Skill | 作用 | 何时使用 |
|---|---|---|
| `core-typescript` | TypeScript 语言级规范：strict、无 `any`、类型收窄、异步与错误处理 | 任何新增或修改 TypeScript/JavaScript 代码时 |
| `architecture-and-design` | 前端架构原则：分层边界、状态与数据、模式、安全、测试策略 | 新增/调整模块、重构、架构决策、代码评审时 |
| `vue` | Vue 3 规范：`<script setup>`、Composition API、composables、Pinia、模板 | 编写、修改、重构 Vue 组件或 composable 时 |
| `vue-component-modularity` | 组件与模块边界：避免超大组件、拆分职责、feature 目录结构 | 新建或修改页面、业务组件时 |
| `nuxt-ui` | `@nuxt/ui` v4 组件体系：语义色、组件选择、主题覆盖、表单与布局 | 使用 Nuxt UI 组件、定制主题、构建页面时 |
| `tailwind-4-docs` | Tailwind CSS v4 官方文档快照与迁移/配置要点 | 涉及 Tailwind v4 工具类、变体、配置、升级时 |
| `tailwind-design-system` | Tailwind v4 设计系统：CSS-first 配置、设计 token、主题与暗色模式 | 搭建设计 token、组件库、统一 UI 规范时 |
| `frontend-design` | 界面视觉方向：配色、字体、布局与克制原则 | 新建或重塑界面视觉风格时 |
| `ui-copywriting-minimalism` | UI 文案精简：避免无意义的副标题、说明与帮助文本 | 编写任何面向用户的界面文案时 |
| `accessibility` | 可访问性（WCAG 2.2 AA）：语义 HTML、键盘焦点、表单、ARIA、读屏 | 新增或修改交互、表单、弹窗、导航等 UI 时 |
| `web-performance` | Web 性能：LCP/INP/CLS、JS 体积、资源加载与拆分 | 涉及加载性能、渲染开销、打包体积优化或评审时 |
| `test-quality` | 单个测试的质量标准：行为断言、确定性、测试替身、数据构造 | 编写、修改或评审测试时 |
| `frontend-code-review` | 多技能审查编排：路由、去重、按文件合并审查结论 | 完整代码审查、PR/diff 评审时 |
| `karpathy-guidelines` | 编码行为准则：先思考、保持简单、只做必要改动、可验证目标 | 所有写代码/重构任务的默认参考 |
| `gitpush` | `/gitpush` 命令：暂存、生成提交信息、提交并推送 | 仅当用户输入 `/gitpush` 时，禁止自动触发 |

## Technology baseline

- pnpm monorepo，包位于 `apps/*`，Node >= 20。
- `apps/main`：Electron 主进程（Electron 45 + electron-vite 6 + Koa + TypeScript，包名 `@admv-station/main`），负责窗口/托盘/自动更新、本地 HTTP 服务、IPC 处理和大文件上传任务（`src/service/upload`）；preload 以 CJS 输出，只向渲染进程暴露 `window.electronAPI`。
- `apps/renderer`：渲染进程（Nuxt 4 + Vue 3 + `@nuxt/ui` 4 + Tailwind CSS v4 + Pinia，包名 `@admv-station/renderer`），`nuxt generate` 产出静态资源；管理端列表使用 AG Grid 36（`ag-grid-community` + `ag-grid-vue3`），视频标签使用 Video.js 自定义元素。
- `apps/shared`：运行时无关的主/渲染共用工具（`loadEnv`、任务调度、`track-promise` 等），直接导出 `src/index.ts`。
- `apps/shared-types`：主进程 / preload / 渲染进程共享的纯 TypeScript 契约（IPC 通道枚举、实体、上传、用户、配置与更新类型），不依赖 Electron/Vue 运行时。
- 使用 pnpm 工作区命令；应用内改动优先运行对应包的脚本。
- `.docs/design.md`：已验证的界面设计语言（色彩 token、字号阶梯、组件规范、暗色模式），新增或修改任何界面前先读（文内旧目录名 `apps/renderer-process` 即现在的 `apps/renderer`）；`.docs/ui-llms-full.txt` 是 Nuxt UI 文档快照。
- 渲染进程组件在 `src/components/` 下按目录自动注册（如 `components/manager/Menu.vue` → `<ManagerMenu>`），`ref`/`computed`/`useRoute` 等由 Nuxt 自动导入；主进程通过 `electron.vite.config.ts` 的 `unplugin-auto-import` 递归自动导入 `src/utils`、`src/window`、`src/service` 下的导出以及 Electron API、`ON_EVENT`/`HANDLE_EVENT`/`SEND_EVENT`（生成文件 `apps/main/types/auto-imports.d.ts`、`.eslintrc-auto-import.json` 不要手改）。

## 代码约定

- 渲染进程按功能分层：接口 DTO、请求与响应解析放 `src/api/*.ts`（统一用 `~/composables/useRequest` 的 `$request` / `useRequest`，请求实例在 `src/plugins/request.ts`）；列表/表单/弹窗状态放 `src/composables/use<Feature>*.ts`；业务组件放 `src/components/manager/<feature>/`；页面在 `src/pages`，管理端位于 `src/pages/(manager)/manager/**`。只有跨页面共享状态才放 `src/stores`。
- AG Grid 列表使用 `AgGridVue`，在模块顶层调用 `ModuleRegistry.registerModules([ClientSideRowModelModule])` 注册所需模块（当前列表只需 `ClientSideRowModelModule`）；列定义用 `ColDef<Row>` 并提供 `getRowId`；主题用 `themeQuartz.withParams` 将颜色映射到语义 CSS 变量（部分抽到 `src/utils/*GridTheme.ts`），网格根节点绑定 `data-ag-theme-mode`（来自 `useColorMode().isDark`），不要写死颜色或另建主题；并为 AG Grid 生成的 `role="grid"` 补 `aria-label`。
- 渲染进程不能直接使用 Electron/Node API，只能通过 `window.electronAPI`（`send` / `on` / `invoke` / `getPathForFile`，定义在 `apps/main/src/preload/index.ts`）。IPC 通道与载荷类型统一放 `apps/shared-types/src/ipc-event.ts`：`ON_EVENT` 为渲染→主单向、`HANDLE_EVENT` 为 `invoke` 请求/响应、`SEND_EVENT` 为主→渲染；新增通道先改 shared-types，再同步 preload 与 `apps/main/src/service/ipc-handler/*`（在 `main.ts` 注册），新增代码不要硬编码通道字符串。
- 主进程本地持久化用 Node 内置 `node:sqlite`（`src/utils/sqliteDb.ts`，数据库为 userData 目录下的 `data.db`，与 setting/auth 同目录）；没有 ORM / 迁移库，新增列需在 `initDB` 中通过 `ensureColumn` 手动补齐。
- 大文件上传由主进程执行分片、重试与任务持久化（`apps/main/src/service/upload`），分片大小见 `apps/main/src/utils/constants.ts` 的 `UPLOAD_CHUNK_SIZE`；渲染进程不要自行切片上传。

## Common commands

- `pnpm install` — 安装工作区依赖
- `pnpm dev` — 并行启动主进程与渲染进程（渲染服务已在运行时改用下一条）
- `pnpm build` — 构建渲染进程与主进程
- `pnpm build:unpack` / `pnpm build:win` / `pnpm build:linux` — 构建渲染进程并用 electron-builder 打包主进程
- `pnpm lint` / `pnpm lint:fix` — ESLint 检查 / 自动修复
- `pnpm format` / `pnpm format:check` — Prettier 格式化 / 检查
- `pnpm --filter @admv-station/renderer dev` — 启动渲染进程开发服务
- `pnpm --filter @admv-station/renderer build` — 构建渲染进程
- `pnpm --filter @admv-station/main dev` — 启动 Electron 主进程开发
- `pnpm --filter @admv-station/main build` — 构建主进程
- `pnpm --filter @admv-station/shared test` — 运行 shared 测试

## 环境与启动注意

- 根目录 `.env` / `.env.<NODE_ENV>`（以及 `.env.local`）由渲染进程 `nuxt.config.ts` 的 `loadEnv()` 与主进程 `electron-vite` 配置注入；开发环境渲染端口为 `5562`（`ADMV_PORT`）。`ADMV_*` 在主进程构建时注入为去掉前缀的编译期常量（声明见 `apps/main/types/define.d.ts`），渲染进程通过 `runtimeConfig.public` 读取，新增变量需两端同步。
- Nuxt 同一目录只允许一个 dev server：端口已占用时会报 `Another Nuxt dev server is already running`。渲染进程已启动时只单独启动主进程，不要重复执行 `pnpm dev`。
- 启动 Electron 主进程前确保环境中没有 `ELECTRON_RUN_AS_NODE=1`（DSH/工具宿主可能带入）；否则 Electron 会以普通 Node 模式运行并在 `electron.app.getPath` 处崩溃。PowerShell 下先执行 `Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue`。
- 根目录 `pnpm typecheck` 依赖 `vue-tsc`，当前 `apps/renderer` 未安装该命令，直接运行会报 `Command "vue-tsc" not found`；依赖补齐前以 ESLint、构建和实际页面验证为准。

## Constraints

- 遵循现有目录结构与代码风格，不做与当前需求无关的重构或格式化。
- 未经说明不新增依赖、不修改构建配置或公共契约。
- 不声称测试或检查通过，除非确实运行过。
