# 大文件上传后端模块对接指南

> 面向后端开发。本文档描述客户端 `apps/main/src/service/upload/` 当前**实际依赖**的
> HTTP / STOMP 契约、状态机语义、重试与并发行为，以及后端实现时需要补齐的缺口。
>
> 客户端实现位置：
> - 接口适配层：`apps/main/src/service/upload/api.ts`
> - 单任务状态机与分片调度：`apps/main/src/service/upload/task.ts`
> - 任务管理与全局并发：`apps/main/src/service/upload/manager.ts`
> - 本地任务持久化：`apps/main/src/service/upload/record.ts`
> - 共享类型与状态白名单：`apps/shared-types/src/upload.ts`
> - STOMP 长连接：`apps/main/src/service/long-connector.ts`
> - 本地 Koa 代理：`apps/main/src/service/server/index.ts`
> - 自动化测试：`apps/main/__test__/upload-task.test.ts`、`apps/main/__test__/upload-manager.test.ts`

---

## 1. 总体架构与调用链

```text
渲染进程 / 界面
      │  本地任务数据、操作指令（当前尚未接 IPC）
      ▼
UploadManager（全局并发队列、任务生命周期、落库、事件广播）
      │
      ▼
Task（单任务状态机：分片上传、重试、暂停/中止、校验、发起合并）
      │
      ▼
UploadApi（axios，baseURL = http://localhost:${PORT}/）
      │
      ▼
本地 Koa 代理  ── /api/** 反向代理、注入鉴权头 ──▶  后端服务
      ▲
      └── STOMP 长连接：/user/topic/notifications 推送 uploadStatus
```

关键事实：

1. 客户端所有上传 HTTP 请求都发往**本地 Koa**（`BASE_URL_PATH`），由代理转发到
   `BASE_URL`；代理路径为 `/api/**/*` 且**没有 pathRewrite**，所以后端必须暴露
   `/api/huge-upload/...` 路径。
2. 代理会为每个 `/api/**` 请求注入：
   - `X_PLATFORM: client`
   - `Authorization: Bearer <token>`（存在登录 token 时）

   后端不能依赖客户端直连后端时自行携带的头，也不要信任客户端自报的用户身份。
3. 上传状态推送走 STOMP，而不是 HTTP 轮询。客户端连接后先 `SUBSCRIBE
   /user/topic/notifications`，再调用 `check-status` 校正，避免漏掉校正期间的新推送。
4. 客户端不再有 `conversion`（转码）状态：**`merge` 结束即上传完成**，服务端推送
   `finish` / `check-status` 返回 `finish` 表示任务终态。服务端不得再下发 `conversion`。

---

## 2. 状态机

### 2.1 状态枚举

`UploadStatus` 白名单（前后端都必须遵守）：

```ts
type UploadStatus =
  | 'pause'      // 用户暂停（本地）
  | 'uploading'  // 分片上传中；服务端也用它表示“合并前/合并失败回滚后、分片阶段”
  | 'wait'       // 本地并发队列等待（仅本地）
  | 'finish'     // 上传完成（终态）
  | 'error'      // 失败
  | 'checkChunk' // 本地正在 check-chunk / next-step 的中间态（仅本地）
  | 'merge';     // 服务端合并中（异步合并阶段）
```

后端注意：

- 任何接口或 STOMP 推送返回不在上述集合中的字符串，客户端都会判定为非法并忽略 /
  抛错（例如 `"conversion"` 已失效）。
- `wait`、`pause`、`checkChunk` 是客户端本地调度状态，后端**不应**通过
  `check-status` 返回或通过 STOMP 推送，除非未来双方明确扩展协议。
- `finish` 是终态：客户端收到后不会再被任何后续状态覆盖，并会中断所有在途请求。

### 2.2 状态流转

```text
（新建/暂停/失败重试）
        │ 用户开始 / 队列调度
        ▼
      wait ──并发名额可用──▶ uploading
                                │ 所有本地分片成功
                                ▼
                            checkChunk ──check-chunk 无缺片──▶ 调用 next-step
                                │                                   │
                                │ loseChunk 非空 / 请求失败          ▼
                                └──────────────▶ error          merge
                                                                    │ 服务端合并结束
                                                                    ▼
                                                                 finish（终态）
```

- `uploading`：客户端实际只在本地上传分片时使用；服务端 `check-status` 返回
  `uploading` 表示分片仍在接收 / 合并尚未成功，或合并失败后已回滚到分片阶段。
- `merge`：`next-step` 被服务端受理（客户端期望 202 或 2xx）后本地立即进入
  `merge`，之后状态由 STOMP 推送或重连后的 `check-status` 驱动。
- `finish`：只有服务端确认合并完成才能作为终态。客户端本地不会仅凭分片传完就把
  任务置为 `finish`，必须收到推送 `finish` 或 `check-status` 返回 `finish`。
- `error`：
  - 客户端分片重试耗尽 → 本地置 `error`，原因 `分片上传失败，请检查网络后重试`；
  - `check-chunk` 返回缺片 → 本地置 `error`，原因 `上传失败！`；
  - `next-step` / `check-chunk` 请求失败 → 本地置 `error`，使用请求错误消息；
  - STOMP 推送 `status: "error"` → 本地置 `error`；
  - 本地处于 `merge`，重连后 `check-status` 返回 `uploading` → 视为服务端回滚 /
    合并失败，本地置 `error`（`服务端合并/转码失败，可以重试`）。

### 2.3 客户端对推送 / 校正的响应

| 服务端状态 | STOMP 推送 `uploadStatus` 时 | 重连后 `check-status` 时 |
|---|---|---|
| `finish` | 任务置 `finish`：写 `finishTime`、进度 1、中断在途请求、清空已上传分片记录 | 同上；之后忽略一切迟到推送 |
| `merge` | 任务置 `merge` | 任务置 `merge`（本地 `conversion` 已不存在，不再有回退保护分支） |
| `error` | 本地置 `error`（使用已有失败原因或默认“服务端合并/转码失败，可以重试”） | **客户端当前不处理**，见 §8 缺口 |
| `uploading` | 仅当本地调度器正在执行时才接受；否则忽略，避免占住并发名额 | 仅当本地处于 `merge` 时视为合并失败回滚 → `error`；其他本地状态不改动 |
| `wait` / `pause` / `checkChunk` | 不建议推送 | 不建议返回；返回后也不会触发对应本地逻辑 |

`rate` 字段（可选，仅推送时有意义）：

- 推荐传 **0~1 的进度小数**（`rate * fileSize = 已上传字节数`）。
- 客户端兼容兜底：`rate > 1` 会按百分比除以 100，然后统一 clamp 到 `[0, 1]`；
  非有限数值 / 非 number 会被忽略（保持当前进度）。
- 例如：`0.5`、`50` 都表示 50%；`150` 会被钳制为 1；负数会被钳制为 0。
- 本地阶段进度由客户端按“已成功分片数 / 总分片数”计算，服务端推送的 `rate`
  会覆盖本地进度值。

---

## 3. HTTP 接口契约

通用约定：

- 所有接口路径以 `/api/huge-upload/` 开头；请求经本地代理转发，鉴权信息由代理注入。
- `id` 为任务唯一标识（字符串），客户端本地生成 / 持久化，后端按 `id` 归属到当前用户，
  必须校验归属，不能仅凭 `id` 读取或写入其他用户的任务。
- 除分片上传外，`id` 通过 query 参数传递：`?id=...`。
- 请求超时时间均以客户端 axios 配置 **60 秒**为上限（`tasks` 内所有请求复用同一
  axios 实例）。
- 非 2xx 响应会被 axios 拒绝；客户端会将 `Error.message`（通常是
  `Request failed with status code 500` 之类）作为失败原因展示 / 落日志，目前**不会**
  解析后端自定义 JSON 错误体。后端如需可读错误信息，应尽量返回语义正确的状态码，
  后续可由客户端适配层统一解包错误体。
- 请求可能被客户端主动 abort（暂停 / 失败 / 销毁 / 完成），属于正常取消，不应把任务
  标记为永久失败。

### 3.1 上传分片

```http
POST /api/huge-upload/chunk
Content-Type: multipart/form-data; boundary=...

part 1: name="chunk"  （二进制文件流，无实际文件名语义）
part 2: name="index"  （文本，分片序号，从 1 开始）
part 3: name="id"     （文本，任务 id）
```

客户端实现：

- `form.append('chunk', stream)`、`form.append('index', i)`、`form.append('id', id)`，
  字段顺序为 `chunk` → `index` → `id`。后端解析 multipart 时不要假设文本字段先到；
  应支持流式处理文件部分。
- `index` 从 **1** 到 `totalChunk`，`totalChunk = ceil(fileSize / UPLOAD_CHUNK_SIZE)`。
- 当前 `UPLOAD_CHUNK_SIZE = 1024` 字节（`apps/main/src/utils/constants.ts`），最后一片
  可能小于该值。
- 客户端读取分片的字节范围（0-based，`end` 包含）：

  ```text
  start = (index - 1) * chunkSize
  end   = index === totalChunk ? fileSize - 1 : start + chunkSize - 1
  ```

- 分片按升序提交，但在单任务 `SAME_TIME_CHUNK = 10` 并发下**到达顺序不保证**；同一
  分片还可能因重试被重复提交，因此后端必须按 `(id, index)` **幂等写入**，重复上传同一
  分片的结果必须一致。
- 响应：任意 2xx 即可（2xx 以外的业务 JSON 响应体客户端会忽略；返回 `200` 或 `204`
  均可）。建议失败时：
  - 请求参数非法 / 分片越界：4xx；
  - 临时存储 / 系统错误：5xx 或 429（客户端会重试，见 §6）。

### 3.2 校验分片

```http
GET /api/huge-upload/check-chunk?id=<taskId>
```

响应必须是 JSON 对象，且 `loseChunk` 为**整数数组**：

```json
{ "loseChunk": [] }
```

- 空数组表示服务端已收到全部分片且可合并。
- 非空数组返回缺失的分片序号（1-based），例如：

```json
{ "loseChunk": [2, 5] }
```

- 客户端会严格校验 `loseChunk` 存在、是数组、每个元素都是整数；格式不符会抛出
  `校验分片失败：服务端返回格式异常` 并使任务置 `error`。
- 客户端仅在本地所有分片成功后调用本接口；`loseChunk` 非空时任务置 `error`
  （原因 `上传失败！`），**不会自动重新上传缺失分片**（见 §8）。

### 3.3 发起合并（next-step）

```http
POST /api/huge-upload/next-step?id=<taskId>
```

- 请求体为空（`null`），没有额外 JSON 参数。
- 客户端期望 `202 Accepted`（或任意 2xx）：202 仅表示服务端**已受理合并任务**，不代表
  合并完成。响应体客户端忽略。
- 服务端必须异步执行合并，合并进度 / 结果通过 STOMP 推送；`next-step` 返回后客户端
  立即将本地状态置为 `merge`。
- **幂等要求**：重复调用 `next-step` 必须安全。已处于合并中或已完成的任务应直接返回
  成功 / 当前状态（客户端会用重试重新触发合并）。
- 如果分片不完整，建议返回 409 / 4xx（客户端置 `error`）。合并失败后的预期处理见 §5。

### 3.4 查询服务端状态

```http
GET /api/huge-upload/check-status?id=<taskId>
```

响应体是**裸 JSON 字符串**，值为 `UploadStatus` 白名单之一（不是对象）：

```http
HTTP/1.1 200 OK
Content-Type: application/json

"merge"
```

其他示例：`"uploading"`、`"finish"`。

客户端会做：

1. 解析响应体为 `unknown`，用 `isUploadStatus` 白名单校验；非法值（包括已移除的
   `"conversion"`）会抛出 `未知的上传状态：...`。
2. 只有 `"finish"`、`"merge"`、以及本地处于 `merge` 时的 `"uploading"` 会触发布局
   校正（详见 §2.3）；其他状态目前不会改变本地任务。

后端建议：

- 服务端阶段的任务，`check-status` 只返回 `uploading`、`merge`、`finish`；
- 合并失败时把状态 **回滚为 `uploading` 且保留分片**（不要删除分片），这样重连校正
  能识别失败，用户重试可以重新 `check-chunk` + `next-step`；
- `finish` 必须在合并文件持久化完成后才写入并对外可见；之后 `check-status` 永远返回
  `finish`。

**重要**：`check-status` 的返回值必须与 STOMP 推送的状态保持一致；建议先提交数据库
状态再发送 STOMP 推送，避免“查询返回旧状态、推送已是新状态”的竞态。

### 3.5 任务登记（当前缺失，后端需要设计并前后端一起接入）

客户端目前**没有**向后端登记任务的请求，所有 HTTP 接口都只带 `id` / `index` /
分片内容。但后端要完成重组至少需要知道：

- 任务 id、文件大小 `size`、分片大小 `chunkSize` / 总片数；
- 文件类型 `fileType`、标题 `title`、上传者 `creator` 等元数据（用于落库与权限）。

因此后端模块需要补充一个“任务注册 / 创建”接口，并推动客户端在首次开始上传前调用。
建议契约（**尚未被当前客户端调用，仅为后端设计建议**）：

```http
POST /api/huge-upload/task
Content-Type: application/json
Authorization: Bearer <token>   // 由本地 Koa 代理注入

{
  "id": "客户端生成的任务 id",
  "title": "文件名/标题",
  "size": 123456789,
  "chunkSize": 1024,
  "fileType": "mp4",
  "creator": "当前用户标识",
  "createdTime": 1700000000000
}
```

响应建议 `200/201`，返回服务端任务记录；相同 `id` 重复登记应幂等。后端必须以
登录 token 解析出的用户为准校验 / 覆盖 `creator` 与归属。

在注册接口未落地前，后端只能依赖“首次收到分片时 `id` 对应的外部元数据”或要求客户端
在分片请求中额外带 `size/chunkSize/totalChunk`；这需要同步修改客户端 `UploadApi`。

---

## 4. STOMP 状态推送契约

连接与订阅（由客户端 `long-connector.ts` 实现）：

- STOMP 端点：`<BASE_URL>` 派生 `ws(s)://host:port/ws`；
- CONNECT 原生头携带 `Authorization: Bearer <token>`；
- 心跳 10s / 10s；断线按 1/2/4/8/16s 退避重连，达到 5 次后停止自动重连；
- 连接成功后订阅：
  - `/user/topic/notifications`（上传状态推送）
  - `/user/queue/pong`、`/user/queue/notice`、`/topic/notice`（其他业务）
- 推送**不补发**，断线期间错过的状态只能靠 `check-status` 补回。

上传状态消息体 JSON：

```json
{
  "type": "uploadStatus",
  "data": {
    "id": "task-123",
    "status": "merge",
    "rate": 0.42
  }
}
```

客户端校验与处理：

- `type` 不是 `"uploadStatus"` 的消息直接忽略；
- `data.id` 必须是字符串；
- `data.status` 必须是 §2.1 的合法状态；非法值忽略；
- `data.rate` 必须是有限 number，否则忽略 rate（状态仍生效）；归一化规则见 §2.3；
- 收到不存在的 `id` 时忽略。

后端推送建议：

- 合并中持续推送 `{"type":"uploadStatus","data":{"id":"...","status":"merge","rate":0.4}}`；
- 合并结束、数据落库完成后推送 `status: "finish"`（`rate` 通常为 `1`）；
- 失败时可推送 `status: "error"`；若希望客户端可重试，失败后把服务端状态回滚为
  `uploading` 并保留分片，同时在重连时让 `check-status` 返回 `uploading`；
- 推送必须带正确的用户目标 `/user/topic/notifications`（如 Spring STOMP 中对应
  `convertAndSendToUser(user, "/topic/notifications", payload)`），确保只发给任务所属用户；
- 不能把客户端本地状态（`wait`、`pause`、`checkChunk`）作为推送状态依赖。

---

## 5. 合并流程与失败回滚

推荐后端状态机：

```text
（任务登记）
   │
   ▼
uploading（接收分片 / 允许重复 POST chunk）
   │ 所有分片齐备（check-chunk 返回 []）
   │ 客户端调用 next-step
   ▼
merge（异步合并，checksum/大小校验，进度推送）
   ├── 成功：持久化合并结果 → status = finish → 推送 finish
   └── 失败：保留分片，status 回滚为 uploading
```

失败回滚的关键要求：

1. `next-step` 的失败不应删除已上传分片；客户端可能直接用 `startTask` 重试。
2. 重试时客户端本地 `uploadedChunk` 可能仍记录全部分片已传，因此不会再发 `POST
   chunk`，而是重新 `check-chunk` → `next-step`。后端必须能对同一任务重复执行合并
   （幂等 / 可恢复），且 `check-chunk` 继续返回 `[]`。
3. 合并失败后若 STOMP 未推送（或断线），重连时客户端 `reconcileStatus` 仅当本地在
   `merge` 且 `check-status` 返回 `uploading` 时判失败；因此**不要在 `check-status`
   中返回 `error`**（客户端当前不处理），应返回 `uploading`。
4. 合并完成后才允许 `finish`；`finish` 是终态，不能再被任何后续 `next-step` / 上传
   请求改变。

---

## 6. 客户端重试、超时、并发与中止

### 6.1 并发

- 单任务内同时上传分片数：`SAME_TIME_CHUNK = 10`。
- 全局同时上传的任务数：读取应用配置 `uploadHugeFile.sameTimeUploadCount`，范围
  `1..10`，默认 `3`。
- 因此单个客户端峰值并发分片请求数上限为 `10 × N`（默认 30，最大 100）。后端需要
  按任务 / 用户做好并发写同一任务的互斥（建议临时文件 + 原子重命名）与限流。
- 任务超过全局并发时在本地排队（状态 `wait`），不会发请求；有任务离开 `uploading`
  （暂停 / 失败 / 完成 / 进入校验合并阶段）后自动拉起下一个等待任务。

### 6.2 重试与超时

- 每个分片首次请求 + 最多 **10 次重试**（`CHUNK_MAX_RETRIES = 10`，总计最多 11 次）；
  重试由本地调度器驱动，轮询间隔 100ms，**没有指数退避**，后端会看到短时间内的重复
  请求。
- 单次 HTTP 请求超时：**60 秒**。
- 任意一次分片请求最终失败（重试耗尽）→ 任务 `error`，并中止在途分片请求。
- 控制请求（`check-chunk` / `next-step` / `check-status`）**不重试**，失败直接置错或
  在重连校正时记录日志。
- 客户端会通过 `AbortController` abort 在途请求：
  - 用户暂停（`pause`）；
  - 错误（`error`）；
  - 销毁任务（`destroy`）；
  - 服务端提前推送 `finish`（完成时中止剩余分片）；
  - 重连校正 / 状态查询被新生命周期覆盖时也会 abort。

后端应注意：客户端关闭连接 / 中止上传是正常现象；分片写入应使用临时文件并在完整接收
后再原子落盘，避免半截分片被当成有效分片；不要把客户端断连直接判为任务永久失败。

### 6.3 本地持久化与恢复

客户端本地 SQLite 保存任务（`upload_task` 表）：

- `id`、`title`、`filePath`、`size`、`createdTime`、`finishTime`、`status`、
  `author`（即 `creator`）、`uploadedChunk`、`fileType`、`deleted` 等；
- `uploadedChunk` 为逗号分隔的已成功分片序号字符串；
- 每个分片成功后立即落库；状态变化经 100ms 防抖落库；完成后写入 `finish` 并清空
  `uploadedChunk`。

应用重启（`UploadManager.init`）时：

- 从本地库读取未删除任务；
- `finish` 保持完成态，**不再校验源文件是否存在**（源文件可能已被删除）；
- 上次处于 `uploading` / `wait` 的任务会重置为 `wait` 并重新进入本地并发队列；
- `checkChunk` / `merge` 等中间态不自动重排，交给 STOMP 重连后的
  `refreshServerSideTasks()` → `check-status` 校正；
- 本地 `uploadedChunk` 中已记录的分片恢复后会被跳过，不会重新上传。

因此后端必须：

- 持久保存已成功接收的分片，不能只存在内存 / 单机本地磁盘且重启丢失（否则客户端
  跳过重传但 `check-chunk` 报缺片，任务会卡在错误）；
- 同一任务重复 `next-step` 必须幂等；
- 对已完成任务保留 `/api/huge-upload/check-status` 的 `finish` 结果，支持重连校正。

---

## 7. 后端实现建议（最小可用实现清单）

1. **鉴权与归属**：从请求头 `Authorization` 解析登录用户；`X_PLATFORM: client` 可做
   客户端来源校验；任务按用户隔离；拒绝跨用户访问 `id`。
2. **任务存储**：任务表至少包含 `id`、`user_id`、`title`、`size`、`chunkSize`、
   `totalChunk`、`fileType`、`status`、`createdTime`、`finishTime`、失败信息、合并结果
   路径等；`id` 唯一。
3. **分片存储**：建议 `<uploadTmpDir>/<userId>/<taskId>/<index>.part`；先写 `.part`
   再原子重命名；同一 `(taskId, index)` 重复上传覆盖为最新完整内容即可（客户端数据一致）。
4. **分片校验**：校验 multipart 中的 `id`、`index` 为正整数、`index` 不超过
   `totalChunk`；校验分片实际字节数（非末片应等于 `chunkSize`，末片应等于剩余大小）；
   如任务未登记，需要先补齐 §3.5 的元数据来源。
5. **check-chunk**：扫描该任务 1..totalChunk 的已落盘分片，返回缺失序号数组；不要返回
   字符串序号；不要包含已删除分片。
6. **next-step**：校验分片齐全后，将 `status` 置为 `merge` 并提交异步合并任务（消息
   队列 / 线程池）；立即返回 202；重复调用时如果已是 `merge` 或 `finish` 直接返回成功 /
   当前状态，不重复创建合并任务。合并成功后持久化结果、置 `finish`、通过 STOMP 推送
   `finish`；合并失败时保留分片、状态回滚 `uploading`，并可按约定推送 `error` /
   `uploading`。建议使用任务级锁防止同一任务并发合并。
7. **check-status**：返回当前持久化状态，推荐仅返回 `uploading` / `merge` / `finish`；
   响应体为 JSON 字符串（`"merge"`），不是对象；未知任务返回 404 或 400（客户端
   axios 会置错 / 校正日志）。
8. **STOMP 推送**：合并进度 / 完成 / 失败时向任务所属用户的
   `/user/topic/notifications` 推 `uploadStatus`；推送应尽量在状态持久化之后发送，
   保证 `check-status` 与推送一致。
9. **清理策略**：客户端暂停 / 删除任务目前只操作本地（不通知后端）；后端需要为长期
   未完成任务 / 临时分片提供 TTL 清理（如定时任务），并避免误删仍在合并或可重试恢复
   的任务；如需服务端感知删除 / 暂停，后续可新增接口并由客户端调用。

### 7.1 建议的 HTTP 状态码

| 场景 | 建议状态码 |
|---|---|
| 分片上传成功 | `200` / `204`（响应体忽略） |
| `check-chunk` / `check-status` 成功 | `200`（严格按上述响应体格式） |
| `next-step` 受理 | `202` |
| 参数缺失 / 非法、分片 index 越界 | `400` |
| 未登录 / token 无效 | `401` |
| 任务不属于当前用户 | `403` / `404` |
| 任务不存在 | `404` |
| 分片不齐就调用 `next-step` | `409` |
| 限流 / 临时不可用 | `429` / `503`（配合客户端分片重试） |
| 服务端内部错误 | `500` |

---

## 8. 已知协议缺口与待确认事项（需前后端一起决定）

以下不是让后端“绕过”的问题，而是当前客户端代码的真实限制，后端设计时应提前对齐：

1. **缺少任务注册接口**：当前客户端直接以本地 `id` 调 `chunk` / `check-chunk` /
   `next-step` / `check-status`，不发送 `size`、`chunkSize`、`totalChunk` 等元数据。
   后端无法可靠还原文件大小和分片偏移，需要按 §3.5 增补注册接口并接入客户端；或者
   扩展分片 / 校验请求字段携带这些元数据。
2. **分片大小当前为 1024 字节**：`UPLOAD_CHUNK_SIZE = 1024` 是硬编码常量，大文件会
   产生海量请求。若后续调整该常量，必须前后端同步（建议由注册 / 服务端配置统一
   `chunkSize`，避免双方各自硬编码）。分片偏移公式见 §3.1。
3. **缺片无法自动修复**：`check-chunk` 返回非空 `loseChunk` 时客户端只置 `error`，
   且本地 `uploadedChunk` 仍保留全部分片记录；用户再次点开始不会重传这些分片，只会
   再次 `check-chunk`。后端必须保证已成功接收的分片不丢失；若要支持修复，需要客户端
   把缺片从本地已上传集合中移除后重新上传（客户端待改进）。
4. **`check-status` 返回 `error` 不会被重连校正逻辑处理**：`reconcileStatus` 只处理
   `finish`、`merge`，以及本地 `merge` 时服务端的 `uploading` 回滚。任务在服务端
   永久失败但本地不是 `merge` 时，靠 `check-status` 返回 `error` 无法让客户端置错；
   需要通过 STOMP 推送 `error`，或后续增强客户端校正逻辑。
5. **暂停 / 删除只在本地**：`pauseTask` / `deleteTask` 不会发 HTTP 请求给后端；
   服务端任务和临时分片可能残留。后端需要 TTL 清理；若需要服务端联动，需新增接口。
6. **无文件校验和字段**：当前上传协议没有 hash / checksum。后端至少应校验分片数量、
   每片大小与合并后总大小；如需内容校验，需要新增协议字段（如整文件摘要或分片摘要）。
7. **错误响应体未解包**：客户端目前只展示 axios 的状态码错误文案；若产品需要后端
   返回具体错误信息，需要客户端适配层解包后端错误 JSON。
8. **`conversion` 已移除**：后端不得再返回 / 推送 `conversion`；转码若存在，应包含在
   `merge` 阶段内部完成，最终仍以 `finish` 表示合并结束、上传完成。

---

## 9. 联调检查清单

- [ ] 后端路径为 `/api/huge-upload/chunk`、`/api/huge-upload/check-chunk`、
      `/api/huge-upload/next-step`、`/api/huge-upload/check-status`
- [ ] `chunk` multipart 字段名为 `chunk`，同时接收文本字段 `index`、`id`；支持乱序、
      并发、重复分片幂等写入
- [ ] `check-chunk` 返回 `{ "loseChunk": number[] }`，元素均为整数
- [ ] `next-step` 查询参数 `id`、无请求体、返回 2xx（建议 202）、幂等且异步合并不阻塞
- [ ] `check-status` 返回 JSON 字符串白名单状态（推荐 `"uploading"` / `"merge"` /
      `"finish"`），不是对象、不返回 `"conversion"`
- [ ] STOMP `/user/topic/notifications` 推送 `{ "type":"uploadStatus", "data":{ "id","status","rate" } }`；
      推送与 `check-status` 状态一致
- [ ] 合并成功后置 `finish` 并推送；合并失败保留分片、状态回滚 `uploading`，重试
      `next-step` 可恢复
- [ ] 任务按登录用户隔离；客户端断连 / abort 不导致分片损坏或任务误判永久失败
- [ ] 与服务端 `websocket-integration.md`（若存在）及客户端 `apps/main/src/service/upload/`
      代码保持一致；变更契约时同步更新本文件与客户端测试
