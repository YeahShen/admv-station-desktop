import { Client, type IFrame, type IMessage } from '@stomp/stompjs';
import log from 'electron-log';
import { UploadManager } from './upload/manager';

/**
 * STOMP 长连接。契约见 server/docs/websocket-integration.md。
 *
 * 几个必须遵守的点：
 * - token 放在 CONNECT 帧的原生头 `Authorization: Bearer <token>` 里，HTTP 握手头无效；
 * - 心跳 10s / 10s，连续两个周期收不到数据即判定断线；
 * - 先 SUBSCRIBE 再 SEND：`/app/ping` 的应答只投给已订阅 `/user/queue/pong` 的会话；
 * - `/user/topic/notifications` 的合并 / 转码进度不补发，连上就要订阅并常驻；
 *   断线期间错过的 finish / error 只能靠每次 CONNECTED 后的 check-status 校正补回来；
 * - 纯 WS 不续期 Redis 在线会话，必须周期 HTTP 保活，否则约 2 小时后被 1008 关闭；
 * - 1008 / ERROR 401 表示登录态失效，拿同一个 token 重连只会继续 401，必须先重新登录。
 *
 * 日志统一走 electron-log（默认落 app.getPath('logs')/main.log），前缀 `[stomp]` 便于过滤；
 * 生命周期用 info / warn / error，心跳应答与逐条推送用 debug，排障时按级别收窄即可。
 */

/** `/app/ping` 连通性自检间隔 */
const PING_INTERVAL = 30 * 1000;

/** HTTP 保活间隔：服务端 jwt.detect 为 30 分钟，15 分钟一次足够触发续期 */
const KEEP_ALIVE_INTERVAL = 15 * 60 * 1000;

/** 退避重连间隔：1s、2s、4s、8s、16s（上限 30s） */
const RECONNECT_BASE_DELAY = 1000;
const RECONNECT_MAX_DELAY = 30 * 1000;

/** 连续失败达到该次数后停止自动重连，改为提示用户手动处理 */
const RECONNECT_MAX_ATTEMPTS = 5;

/** 目的地大小写敏感，集中在这里避免各处手写拼错 */
const DESTINATION = {
  pong: '/user/queue/pong',
  notice: '/user/queue/notice',
  broadcastNotice: '/topic/notice',
  uploadNotifications: '/user/topic/notifications',
  videoConversion: '/user/topic/notify-conversion-status',
  ping: '/app/ping',
} as const;

interface PongPayload {
  type?: string;
  sessionId?: string;
  username?: string;
  onlineUsers?: number;
  serverTime?: number;
}

interface NoticePayload {
  id?: string;
  type?: string;
  title?: string;
  content?: string;
  timestamp?: number;
}

interface UploadStatusPayload {
  /** 兼容带包裹层的 uploadStatus({ type, data }) 消息。 */
  type?: string;
  data?: {
    id?: unknown;
    status?: unknown;
    rate?: unknown;
  };
  /** 服务端当前发送的 MergeProgressDto：taskId / status / progress(0~100 字符串)。 */
  taskId?: unknown;
  status?: unknown;
  progress?: unknown;
}

export interface UploadStatusUpdate {
  id: string;
  status: unknown;
  rate: number | undefined;
}

let client: Client | null = null;
let pingTimer: ReturnType<typeof setInterval> | null = null;
let keepAliveTimer: ReturnType<typeof setInterval> | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectAttempt = 0;

/** 主动断开后置为 true，避免 onWebSocketClose 又把连接拉起来 */
let manualStop = false;

/** 本次 connect() 的发起时间：用来区分「握手阶段就被拒」和「连上之后掉线」 */
let connectStartedAt = 0;

/** 是否已经收到 CONNECTED 帧；1006 时它是判断失败发生在握手前的唯一依据 */
let handshakeDone = false;

function parseJson<T>(body: string): T | null {
  try {
    return JSON.parse(body) as T;
  } catch {
    return null;
  }
}

/** 运行时配置里的后端地址，保证以 `/` 结尾，便于用 URL 拼接 */
function resolveBaseUrl() {
  // const base = getAppConfig('baseUrl.enableUrl')
  const base = BASE_URL;

  return base.endsWith('/') ? base : `${base}/`;
}

/** `http(s)://host:port/` → `ws(s)://host:port/ws`，端点固定为 /ws 且不支持 SockJS */
function resolveBrokerURL() {
  const url = new URL('ws', resolveBaseUrl());

  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

  return url.toString();
}

function authHeaders(): Record<string, string> {
  const token = configureAuth().getToken();

  return token ? { [AUTH_HEADER]: `${TOKEN_START_WITH} ${token}` } : {};
}

function onPong(message: IMessage) {
  const payload = parseJson<PongPayload>(message.body);

  if (payload?.type !== 'pong') return;

  // 30s 一次的心跳应答，只用来确认链路和在线人数，落到 debug 级别避免刷屏
  log.debug(
    `[stomp] pong，在线用户 ${payload.onlineUsers ?? '?'}，服务端时间 ${payload.serverTime ?? '?'}`,
  );
}

function onNotice(message: IMessage) {
  const payload = parseJson<NoticePayload>(message.body);

  if (!payload) {
    log.warn('[stomp] notice 帧不是合法 JSON，已忽略：', message.body);
    return;
  }

  // 契约已定但服务端暂无业务触发点，先只记日志，不往通知窗口转发（避免把服务端文本当 HTML 渲染）
  log.info(`[stomp] notice ${payload.id ?? ''} ${payload.type ?? ''} ${payload.title ?? ''}`);
}

function parseProgressNumber(value: unknown): number | undefined {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim()
        ? Number(value)
        : Number.NaN;

  return Number.isFinite(numeric) ? numeric : undefined;
}

/** 解析服务端上传状态推送；同时兼容 MergeProgressDto 与旧 uploadStatus 包裹格式。 */
export function parseUploadStatusPush(body: string): UploadStatusUpdate | null {
  const payload = parseJson<UploadStatusPayload>(body);
  if (!payload || typeof payload !== 'object') return null;

  const wrapped = payload.type === 'uploadStatus';
  const id = wrapped ? payload.data?.id : payload.taskId;
  const normalizedId = typeof id === 'string' ? id.trim() : '';
  if (!normalizedId) return null;

  const status = wrapped ? payload.data?.status : payload.status;
  const rawRate = wrapped ? payload.data?.rate : payload.progress;

  return { id: normalizedId, status, rate: parseProgressNumber(rawRate) };
}

/** STOMP 上传状态帧入口：解析后交给 UploadManager 做状态白名单校验与任务同步。 */
export function handleUploadStatusMessage(body: string): void {
  const update = parseUploadStatusPush(body);
  if (!update) {
    log.warn('[stomp] 上传状态帧格式无效，已忽略');
    return;
  }

  log.debug(
    `[stomp] 收到上传状态推送：id=${update.id} status=${String(update.status)} rate=${String(update.rate)}`,
  );

  // 推送内容不可信，状态白名单与 rate 合法性由 UploadManager.syncTask 统一校验
  UploadManager.syncTask(update.id, update.status, update.rate);
}

function onUploadStatus(message: IMessage) {
  handleUploadStatusMessage(message.body);
}

function onVideoConversionStatus(message: IMessage) {
  const statusMsg = JSON.stringify(message.body);
  getMainWindow()?.webContents.send(SEND_EVENT.VIDEO_CONVERSION_STATION, statusMsg);
}

function sendPing(instance: Client) {
  if (!instance.connected) return;

  try {
    instance.publish({
      destination: DESTINATION.ping,
      headers: { 'content-type': 'application/json' },
      body: '{}',
    });
  } catch (e) {
    log.warn('[stomp] ping 发送失败：', e);
  }
}

/**
 * HTTP 保活：GET /api/auth/info 会触发在线会话续期。
 * 只挂 WS 的话 Redis 会话到期后连接会被服务端以 1008 关闭。
 */
async function keepOnline() {
  const token = configureAuth().getToken();

  if (!token) return;

  try {
    const response = await fetch(new URL('api/auth/info', resolveBaseUrl()), {
      headers: authHeaders(),
    });

    if (response.status === 401) {
      handleAuthInvalid('保活请求返回 401');
      return;
    }

    // 非 401 的失败多半是网关 / 后端重启，下个周期会再试；不是中断链路的理由
    if (!response.ok) {
      log.warn(`[stomp] 保活请求返回 ${response.status}，在线会话可能未续期`);
      return;
    }

    log.debug('[stomp] 保活成功，在线会话已续期');
  } catch (e) {
    // 单次保活失败不影响长连接本身，下个周期会再试
    log.warn('[stomp] 保活请求失败：', e);
  }
}

function stopTimers() {
  if (pingTimer) {
    clearInterval(pingTimer);
    pingTimer = null;
  }

  if (keepAliveTimer) {
    clearInterval(keepAliveTimer);
    keepAliveTimer = null;
  }
}

function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function startTimers(instance: Client) {
  stopTimers();

  pingTimer = setInterval(() => sendPing(instance), PING_INTERVAL);
  keepAliveTimer = setInterval(() => void keepOnline(), KEEP_ALIVE_INTERVAL);
}

async function deactivate(instance: Client | null) {
  if (!instance?.active) return;

  try {
    await instance.deactivate();
  } catch (e) {
    log.warn('[stomp] 断开连接失败：', e);
  }
}

/** 登录态失效：清理本地 token 并停止重连，等用户重新登录 */
function handleAuthInvalid(reason: string) {
  log.warn(`[stomp] 登录态已失效（${reason}），清理登录态并停止重连`);

  manualStop = true;
  reconnectAttempt = 0;
  stopTimers();
  clearReconnectTimer();

  const instance = client;

  client = null;
  void deactivate(instance);

  // 服务端已经判定该 token 失效，继续带着它请求只会一直 401
  configureAuth().clear();

  // commRelay.sendMessage('notification', SEND_EVENT.NOTIFY_MESSAGE, {
  //   type: 'error',
  //   message: '登录状态已失效，请重新登录'
  // })
}

function scheduleReconnect(reason: string) {
  if (manualStop || reconnectTimer) {
    log.debug(
      `[stomp] 忽略重连请求（${reason}）：${manualStop ? '已主动断开' : '已有待执行的重连'}`,
    );
    return;
  }

  if (reconnectAttempt >= RECONNECT_MAX_ATTEMPTS) {
    log.warn(
      `[stomp] 连续 ${RECONNECT_MAX_ATTEMPTS} 次重连失败，停止自动重连（最后原因：${reason}）`,
    );
    return;
  }

  const delay = Math.min(RECONNECT_MAX_DELAY, RECONNECT_BASE_DELAY * 2 ** reconnectAttempt);

  reconnectAttempt += 1;

  log.info(`[stomp] ${delay}ms 后进行第 ${reconnectAttempt} 次重连（原因：${reason}）`);

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delay);
}

function handleConnect(instance: Client, frame: IFrame) {
  reconnectAttempt = 0;
  handshakeDone = true;

  const userName = frame.headers['user-name'];
  const loginName = configureAuth().getInfo()?.username;

  log.info(`[stomp] 已连接，身份：${userName ?? '(未声明)'}`);

  if (userName && loginName && userName !== loginName) {
    log.warn(`[stomp] CONNECTED 的 user-name（${userName}）与本地登录用户（${loginName}）不一致`);
  }

  // 必须先订阅再发送：应答只投递给已订阅的会话
  instance.subscribe(DESTINATION.pong, onPong);
  instance.subscribe(DESTINATION.notice, onNotice);
  instance.subscribe(DESTINATION.broadcastNotice, onNotice);

  // 上传进度是服务端主动推送且不补发，连上就订阅并常驻
  instance.subscribe(DESTINATION.uploadNotifications, onUploadStatus);
  instance.subscribe(DESTINATION.videoConversion, onVideoConversionStatus);

  log.info('[stomp] 已订阅 pong / notice / broadcast / 上传状态推送');

  // 订阅之后再校正：断线 / 重启期间错过的 finish 或 error 只能靠 check-status 补回来。
  // 必须排在订阅后面，否则校正期间新推过来的状态会因为没有订阅而丢掉
  void UploadManager.refreshServerSideTasks().catch((e) =>
    log.error('[stomp] 重连后校正服务端上传任务失败：', e),
  );

  sendPing(instance);
  startTimers(instance);
}

function handleStompError(instance: Client, frame: IFrame) {
  // 已被新连接取代 / 已主动断开时不再处理
  if (client !== instance) {
    log.debug('[stomp] 忽略旧连接的 ERROR 帧');
    return;
  }

  const body = parseJson<{ code?: number }>(frame.body);
  const code = body?.code;

  log.warn(
    `[stomp] 收到 ERROR 帧，code=${code ?? '未知'}，原因：${frame.headers.message ?? '(未提供)'}`,
  );

  // ERROR 帧的正文里常带服务端异常栈，排障时很有用，但不该混进 warn 一行里
  if (frame.body) log.debug('[stomp] ERROR 帧正文：', frame.body);

  stopTimers();
  void deactivate(instance);

  if (code === 401) {
    handleAuthInvalid('ERROR 帧 401');
    return;
  }

  // 500 等可恢复错误按退避重连处理
  scheduleReconnect(`ERROR 帧 code=${code ?? '未知'}`);
}

function handleClose(instance: Client, event: { code?: number; reason?: string }) {
  // 旧连接（重新登录 / 重复 init）的关闭事件不该影响当前连接
  if (client !== instance) {
    log.debug(`[stomp] 忽略旧连接的关闭事件 code=${event.code ?? '未知'}`);
    return;
  }

  client = null;
  stopTimers();

  // 主动断开（退出登录 / 关闭窗口）是正常路径，不该在日志里算异常
  if (manualStop || event.code === 1000) {
    log.info(`[stomp] 长连接已主动关闭（code=${event.code ?? '未知'}），不再重连`);
    return;
  }

  log.warn(
    `[stomp] 连接关闭 code=${event.code ?? '未知'}${event.reason ? `，原因：${event.reason}` : ''}`,
  );

  // 1006 在握手阶段就失败时，Node 的 WebSocket 只给一个空 message 的 error 事件，
  // 真正的 HTTP 状态码（400 / 403）拿不到。把「没等到 CONNECTED」这件事单独点出来，
  // 否则日志只能看出「连不上」，看不出是反代没转发 Upgrade、Origin 被拒还是 TLS 失败。
  if (event.code === 1006 && !handshakeDone) {
    log.warn(
      `[stomp] 握手在 ${Date.now() - connectStartedAt}ms 内就失败了：先确认反向代理转发了` +
        ' Upgrade/Connection 头（否则服务端会当成普通 HTTP 请求回 400），再看 Origin 白名单与 TLS 证书',
    );
  }

  // 1008：登录态失效（登出 / 被踢 / 在线会话过期），必须先重新登录
  if (event.code === 1008) {
    handleAuthInvalid('关闭码 1008');
    return;
  }

  // 1001 / 1006 / 1011 / 网络异常：退避重连
  scheduleReconnect(`关闭码 ${event.code ?? '未知'}`);
}

function connect() {
  if (!configureAuth().getToken()) {
    log.warn('[stomp] 未登录，跳过长连接');
    return;
  }

  stopTimers();
  clearReconnectTimer();

  manualStop = false;
  connectStartedAt = Date.now();
  handshakeDone = false;

  try {
    const brokerURL = resolveBrokerURL();

    log.info(`[stomp] 发起连接：${brokerURL}`);

    const instance = new Client({
      brokerURL,
      // 关掉库内置重连：关闭码要分别处理成「退避重连」和「重新登录」
      reconnectDelay: 0,
      heartbeatIncoming: 10 * 1000,
      heartbeatOutgoing: 10 * 1000,

      connectHeaders: authHeaders(),

      onConnect: (frame) => handleConnect(instance, frame),
      onStompError: (frame) => handleStompError(instance, frame),
      onWebSocketClose: (event) => handleClose(instance, event),
    });

    client = instance;
    instance.activate();
  } catch (e) {
    // 后端地址配错时 new URL / Client 会直接抛，别把启动流程带崩
    client = null;
    log.error('[stomp] 建立长连接失败：', e);
    scheduleReconnect('建立长连接失败');
  }
}

/**
 * 建立长连接。主窗口创建后调用（此时 token 已由登录流程写入 auth store）。
 * 重复调用会先断掉上一条连接，避免重新登录后叠加多个客户端。
 */
export async function initLongConnector() {
  log.info('[stomp] 初始化长连接');
  await disconnectLongConnector();
  connect();
}

/** 退出登录 / 关闭主窗口时调用：先停重连，再发 DISCONNECT，避免被 onWebSocketClose 拉起 */
export async function disconnectLongConnector() {
  if (client) log.info('[stomp] 主动断开长连接（退出登录 / 关闭窗口）');

  manualStop = true;
  reconnectAttempt = 0;
  stopTimers();
  clearReconnectTimer();

  const instance = client;

  client = null;

  await deactivate(instance);
}
