import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { once } from 'node:events'
import { fileURLToPath, pathToFileURL } from 'node:url'
import dotenv from 'dotenv'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDir, '..', '..', '..')
const defaultDistPath = path.resolve(scriptDir, '..', 'dist')
const packageFile = path.resolve(scriptDir, '..', 'package.json')

dotenv.config({
  path: ['.env.local', '.env', `.env.${process.env['NODE_ENV']}`].map((item) =>
    path.resolve(repoRoot, item)
  ),
  // 构建脚本只需要变量本身，不需要 dotenv 的提示信息
  quiet: true
})

/** 发布服务单块上限（publish-server 的 max-file-size: 50MB） */
const MAX_CHUNK_SIZE = 50 * 1024 * 1024
const DEFAULT_CHUNK_SIZE = 10 * 1024 * 1024
/** 非 ZIP64 归档能表达的偏移 / 大小上限 */
const MAX_ZIP_SIZE = 0xffffffff

const PLATFORMS = new Set(['win32', 'linux', 'mac'])

/** electron-builder 的发布产物：安装包、差分包、增量更新清单 */
const RELEASE_EXTENSIONS = new Set([
  '.7z',
  '.appimage',
  '.blockmap',
  '.deb',
  '.dmg',
  '.exe',
  '.pkg',
  '.rpm',
  '.snap',
  '.zip'
])

const PLATFORM_EXTENSIONS = new Map([
  ['win32', new Set(['.exe'])],
  ['linux', new Set(['.appimage', '.deb', '.rpm', '.snap'])],
  ['mac', new Set(['.dmg', '.pkg'])]
])

/** electron-builder 给各平台生成单独的更新清单，避免把另一平台的 yml 打进归档 */
const PLATFORM_METADATA = new Map([
  ['latest.yml', 'win32'],
  ['latest.yaml', 'win32'],
  ['latest-linux.yml', 'linux'],
  ['latest-linux.yaml', 'linux'],
  ['latest-mac.yml', 'mac'],
  ['latest-mac.yaml', 'mac']
])

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256)

  for (let index = 0; index < 256; index += 1) {
    let value = index
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1
    }
    table[index] = value >>> 0
  }

  return table
})()

function printHelp() {
  console.log(`用法：node apps/main-process/build/release.js [选项]

把 apps/main-process/dist 里 electron-builder 的产物打成 zip，
通过发布服务的 /api/archive 接口分块上传并登记版本。

选项：
  --dir <path>         产物目录（默认 apps/main-process/dist）
  --platform <name>    目标平台 win32 / linux / mac（默认按产物推断）
  --arch <name>        目标架构（默认 ${process.arch}）
  --version <version>  发布版本（默认读取 latest*.yml，其次 package.json）
  --base-url <url>     发布服务地址（默认读取 RELEASE_BASE_URL）
  --chunk-size <MiB>   分块大小（默认 10，服务端单块上限 50MB）
  --dry-run            只打印将要发布的内容，不上传
  -h, --help           显示帮助

环境变量（仓库根目录 .env / .env.local）：
  ADMV_APP_NAME         应用名，归档会发布到 {应用名}/{平台}/{架构}/{版本}
  RELEASE_BASE_URL     发布服务地址，如 https://release.ashen-station.top/
  RELEASE_USERNAME     发布服务用户名
  RELEASE_PASSWORD     发布服务密码
`)
}

function parseArgs(argv) {
  const options = {
    distPath: defaultDistPath,
    platform: undefined,
    arch: process.arch,
    version: undefined,
    baseUrl: process.env['RELEASE_BASE_URL'] ?? '',
    chunkSize: DEFAULT_CHUNK_SIZE,
    dryRun: false,
    help: false
  }

  let index = 0

  function nextValue(flag) {
    index += 1
    const value = argv[index]

    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${flag} 需要一个值`)
    }

    return value
  }

  for (; index < argv.length; index += 1) {
    const argument = argv[index]

    if (argument === '-h' || argument === '--help') {
      options.help = true
      return options
    }

    if (argument === '--dry-run') {
      options.dryRun = true
      continue
    }

    if (argument === '--dir') {
      options.distPath = path.resolve(process.cwd(), nextValue(argument))
      continue
    }

    if (argument === '--platform') {
      options.platform = nextValue(argument).trim().toLowerCase()
      continue
    }

    if (argument === '--arch') {
      options.arch = nextValue(argument).trim()
      continue
    }

    if (argument === '--version') {
      options.version = nextValue(argument).trim()
      continue
    }

    if (argument === '--base-url') {
      options.baseUrl = nextValue(argument).trim()
      continue
    }

    if (argument === '--chunk-size') {
      const megabytes = Number(nextValue(argument))

      if (
        !Number.isFinite(megabytes) ||
        megabytes <= 0 ||
        megabytes * 1024 * 1024 > MAX_CHUNK_SIZE
      ) {
        throw new Error('--chunk-size 需要大于 0 且不超过 50 的 MiB 数值（服务端单块上限 50MB）')
      }

      options.chunkSize = Math.floor(megabytes * 1024 * 1024)
      continue
    }

    throw new Error(`未知参数：${argument}，使用 --help 查看用法`)
  }

  return options
}

function isReleaseArtifact(fileName) {
  const lowerName = fileName.toLowerCase()

  // builder-debug.yml / builder-effective-config.yaml 是打包调试信息，不参与发布
  if (lowerName.startsWith('builder-')) return false
  if (lowerName.endsWith('.yml') || lowerName.endsWith('.yaml')) return true
  if (lowerName.endsWith('.tar.gz') || lowerName.endsWith('.tar.xz')) return true

  return RELEASE_EXTENSIONS.has(path.extname(lowerName))
}

/** 产物归属的平台；blockmap、zip 这类无法判断的返回 undefined */
function getArtifactPlatform(fileName) {
  const lowerName = fileName.toLowerCase()

  if (lowerName.endsWith('.yml') || lowerName.endsWith('.yaml')) {
    return PLATFORM_METADATA.get(lowerName)
  }

  for (const [name, extensions] of PLATFORM_EXTENSIONS) {
    if (extensions.has(path.extname(lowerName))) return name
  }

  return undefined
}

function listArtifacts(directory) {
  if (!fs.existsSync(directory)) {
    throw new Error(`产物目录不存在：${directory}，请先执行打包`)
  }

  const artifacts = fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && isReleaseArtifact(entry.name))
    .map((entry) => path.join(directory, entry.name))
    .sort((left, right) => path.basename(left).localeCompare(path.basename(right)))

  if (artifacts.length === 0) {
    throw new Error(`产物目录里没有可发布的文件：${directory}`)
  }

  return artifacts
}

/** 同一目录可能同时留着多个平台的产物，只取目标平台的文件 */
function selectArtifacts(artifacts, platform) {
  const selected = artifacts.filter((file) => {
    const artifactPlatform = getArtifactPlatform(path.basename(file))
    return artifactPlatform === undefined || artifactPlatform === platform
  })

  // blockmap 之类的文件判断不出平台，至少要有一个安装包或更新清单落在目标平台上
  if (!selected.some((file) => getArtifactPlatform(path.basename(file)) === platform)) {
    throw new Error(`产物目录里没有 ${platform} 平台的发布产物，请换用 --platform 或重新打包`)
  }

  return selected
}

function inferPlatform(artifacts) {
  const platforms = new Set()

  for (const file of artifacts) {
    for (const [platform, extensions] of PLATFORM_EXTENSIONS) {
      if (extensions.has(path.extname(file).toLowerCase())) platforms.add(platform)
    }
  }

  if (platforms.size > 1) {
    throw new Error(
      `产物同时包含多个平台（${[...platforms].join('、')}），请使用 --platform 指定要发布的目标`
    )
  }

  if (platforms.size === 1) return [...platforms][0]

  if (process.platform === 'win32') return 'win32'
  if (process.platform === 'darwin') return 'mac'
  return 'linux'
}

function readPackageVersion() {
  if (!fs.existsSync(packageFile)) return undefined

  try {
    const { version } = JSON.parse(fs.readFileSync(packageFile, 'utf8'))
    return typeof version === 'string' && version.trim() ? version.trim() : undefined
  } catch {
    return undefined
  }
}

function readVersion(artifacts) {
  for (const file of artifacts) {
    if (!/\.ya?ml$/i.test(file)) continue

    const matched = /^version:\s*['"]?([^'"\r\n]+?)['"]?\s*$/m.exec(fs.readFileSync(file, 'utf8'))

    if (matched?.[1]) return matched[1].trim()
  }

  return readPackageVersion()
}

function resolveMetadata(artifacts, options) {
  const appName = (process.env['ADMV_APP_NAME'] ?? '').trim()

  if (!appName) {
    throw new Error('缺少 ADMV_APP_NAME，请检查仓库根目录的 .env')
  }

  const platform = options.platform ?? inferPlatform(artifacts)

  if (!PLATFORMS.has(platform)) {
    throw new Error(`不支持的平台：${platform}（可选 win32 / linux / mac）`)
  }

  if (!options.arch) {
    throw new Error('应用架构不能为空，使用 --arch 指定（如 x64 / arm64）')
  }

  const version = options.version ?? readVersion(artifacts)

  if (!version) {
    throw new Error('无法确定发布版本，请使用 --version 指定')
  }

  return { appName, platform, arch: options.arch, version }
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KiB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MiB`

  return `${(bytes / 1024 ** 3).toFixed(2)} GiB`
}

function toDosDateTime(value) {
  const date = value instanceof Date ? value : new Date(value)
  const year = Math.min(Math.max(date.getFullYear(), 1980), 2107)

  return {
    dosTime: (date.getHours() << 11) | (date.getMinutes() << 5) | (date.getSeconds() >> 1),
    dosDate: ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate()
  }
}

function crc32(buffer, previous = 0) {
  let crc = ~previous >>> 0

  for (const byte of buffer) {
    crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ byte) & 0xff]
  }

  return ~crc >>> 0
}

async function computeCrc32(filePath) {
  let crc = 0

  for await (const buffer of fs.createReadStream(filePath)) {
    crc = crc32(buffer, crc)
  }

  return crc
}

async function writeChunk(stream, buffer) {
  if (!stream.write(buffer)) {
    await once(stream, 'drain')
  }
}

/**
 * 生成只存储不压缩的 ZIP（产物本身已压缩）。publish-server 收到归档后整体解压，
 * 文件名必须落在压缩包根目录，才能被放到 {应用名}/{平台}/{架构}/{版本} 下。
 */
async function createArchive(artifacts, archivePath) {
  const stream = fs.createWriteStream(archivePath)
  const entries = []
  let offset = 0

  try {
    for (const file of artifacts) {
      const nameBuffer = Buffer.from(path.basename(file), 'utf8')
      const stats = await fs.promises.stat(file)

      if (stats.size > MAX_ZIP_SIZE) {
        throw new Error(`单个文件超过 4GiB，暂不支持：${file}`)
      }

      const crc = await computeCrc32(file)
      const { dosTime, dosDate } = toDosDateTime(stats.mtime)

      const header = Buffer.alloc(30)
      header.writeUInt32LE(0x04034b50, 0) // 本地文件头签名
      header.writeUInt16LE(20, 4) // 解压所需版本
      header.writeUInt16LE(0x0800, 6) // 文件名使用 UTF-8
      header.writeUInt16LE(0, 8) // 存储（不压缩）
      header.writeUInt16LE(dosTime, 10)
      header.writeUInt16LE(dosDate, 12)
      header.writeUInt32LE(crc, 14)
      header.writeUInt32LE(stats.size, 18) // 压缩后大小
      header.writeUInt32LE(stats.size, 22) // 原始大小
      header.writeUInt16LE(nameBuffer.length, 26)
      header.writeUInt16LE(0, 28) // 扩展字段长度

      entries.push({ nameBuffer, crc, size: stats.size, dosTime, dosDate, offset })

      await writeChunk(stream, header)
      await writeChunk(stream, nameBuffer)
      offset += 30 + nameBuffer.length

      for await (const buffer of fs.createReadStream(file)) {
        await writeChunk(stream, buffer)
        offset += buffer.length
      }

      if (offset > MAX_ZIP_SIZE) {
        throw new Error('归档超过 4GiB，暂不支持（需要 ZIP64）')
      }

      console.log(`  + ${path.basename(file)}（${formatBytes(stats.size)}）`)
    }

    const centralOffset = offset

    for (const entry of entries) {
      const header = Buffer.alloc(46)
      header.writeUInt32LE(0x02014b50, 0) // 中央目录头签名
      header.writeUInt16LE(20, 4) // 创建版本
      header.writeUInt16LE(20, 6) // 解压所需版本
      header.writeUInt16LE(0x0800, 8)
      header.writeUInt16LE(0, 10)
      header.writeUInt16LE(entry.dosTime, 12)
      header.writeUInt16LE(entry.dosDate, 14)
      header.writeUInt32LE(entry.crc, 16)
      header.writeUInt32LE(entry.size, 20)
      header.writeUInt32LE(entry.size, 24)
      header.writeUInt16LE(entry.nameBuffer.length, 28)
      header.writeUInt16LE(0, 30) // 扩展字段长度
      header.writeUInt16LE(0, 32) // 注释长度
      header.writeUInt16LE(0, 34) // 起始磁盘号
      header.writeUInt16LE(0, 36) // 内部属性
      header.writeUInt32LE(0, 38) // 外部属性
      header.writeUInt32LE(entry.offset, 42) // 本地文件头偏移

      await writeChunk(stream, header)
      await writeChunk(stream, entry.nameBuffer)
      offset += 46 + entry.nameBuffer.length
    }

    const end = Buffer.alloc(22)
    end.writeUInt32LE(0x06054b50, 0) // 中央目录结束记录签名
    end.writeUInt16LE(0, 4) // 当前磁盘号
    end.writeUInt16LE(0, 6) // 中央目录起始磁盘号
    end.writeUInt16LE(entries.length, 8) // 当前磁盘条目数
    end.writeUInt16LE(entries.length, 10) // 条目总数
    end.writeUInt32LE(offset - centralOffset, 12) // 中央目录大小
    end.writeUInt32LE(centralOffset, 16) // 中央目录偏移
    end.writeUInt16LE(0, 20) // 注释长度

    await writeChunk(stream, end)
    stream.end()
    await once(stream, 'close')
  } catch (error) {
    stream.destroy()
    throw error
  }

  const { size } = await fs.promises.stat(archivePath)
  return size
}

function resolveBaseUrl(value) {
  const trimmed = (value ?? '').trim()

  if (!trimmed) {
    throw new Error('缺少发布服务地址：请在 .env 配置 RELEASE_BASE_URL，或使用 --base-url 指定')
  }

  let url

  try {
    url = new URL(trimmed)
  } catch {
    throw new Error(`发布服务地址不合法：${trimmed}`)
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`发布服务地址必须是 http(s)：${trimmed}`)
  }

  return url
}

/** 保留 base 的路径前缀（发布服务可能挂在子路径下），再拼上接口路径 */
function apiUrl(base, relativePath, searchParams) {
  const target = new URL(base.href)
  target.pathname = `${target.pathname.replace(/\/+$/, '')}/${relativePath.replace(/^\/+/, '')}`
  target.search = searchParams ? new URLSearchParams(searchParams).toString() : ''
  target.hash = ''
  return target
}

function withTrailingSlash(base) {
  return apiUrl(base, '')
}

function getAuthorization() {
  const username = (process.env['RELEASE_USERNAME'] ?? '').trim()
  const password = process.env['RELEASE_PASSWORD'] ?? ''

  if (!username || !password) {
    throw new Error('缺少 RELEASE_USERNAME 或 RELEASE_PASSWORD，请把发布服务账号写进 .env.local')
  }

  // publish-server 的 AuthFilter 约定：Authorization: Bearer base64url(username:password)
  return `Bearer ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64url')}`
}

async function request(url, init, action) {
  let response

  try {
    response = await fetch(url, init)
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error)
    throw new Error(`${action}失败：无法访问 ${url.href}（${reason}）`)
  }

  if (!response.ok) {
    const detail = (await response.text()).trim().slice(0, 300)
    const hint =
      response.status === 401 || response.status === 403
        ? '，请检查 RELEASE_USERNAME / RELEASE_PASSWORD'
        : ''
    throw new Error(`${action}失败：HTTP ${response.status}${detail ? ` ${detail}` : ''}${hint}`)
  }

  return response
}

async function prePublish(base, meta, authorization) {
  const response = await request(
    apiUrl(base, 'api/archive/pre-publish'),
    {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization },
      body: JSON.stringify({
        appName: meta.appName,
        version: meta.version,
        platform: meta.platform,
        arch: meta.arch
      })
    },
    '预发布'
  )

  const sessionId = (await response.text()).trim().replace(/^"(.*)"$/, '$1')

  if (!sessionId) {
    throw new Error('预发布失败：发布服务没有返回发布会话 id')
  }

  return sessionId
}

async function finishPublish(base, sessionId, authorization) {
  const response = await request(
    apiUrl(base, 'api/archive/finish', { id: sessionId }),
    { method: 'GET', headers: { authorization } },
    '完成发布'
  )

  const content = (await response.text()).trim()

  try {
    return JSON.parse(content)
  } catch {
    throw new Error(`完成发布失败：发布服务返回了无法解析的内容（${content.slice(0, 200)}）`)
  }
}

async function uploadChunks(base, sessionId, archivePath, options, authorization) {
  const totalSize = (await fs.promises.stat(archivePath)).size
  const handle = await fs.promises.open(archivePath, 'r')

  try {
    let uploaded = 0
    let index = 0

    while (uploaded < totalSize) {
      index += 1

      const length = Math.min(options.chunkSize, totalSize - uploaded)
      const buffer = Buffer.allocUnsafe(length)
      const { bytesRead } = await handle.read(buffer, 0, length, uploaded)

      if (bytesRead !== length) {
        throw new Error(`读取归档失败：期望 ${length} 字节，实际 ${bytesRead} 字节`)
      }

      const form = new FormData()
      form.append('id', sessionId)
      form.append('index', String(index))
      form.append('chunk', new Blob([buffer]), `chunk_${index}`)

      const response = await request(
        apiUrl(base, 'api/archive/upload-chunk'),
        { method: 'POST', headers: { authorization }, body: form },
        `上传第 ${index} 个分块`
      )

      const received = (await response.text()).trim()

      if (received !== String(index)) {
        throw new Error(`上传第 ${index} 个分块失败：服务端返回 ${received || '(空)'}`)
      }

      uploaded += length
      console.log(`  分块 ${index} 完成（${formatBytes(uploaded)}/${formatBytes(totalSize)}）`)
    }

    return index
  } finally {
    await handle.close()
  }
}

function printResult(archive, meta, base) {
  const downloadBase = new URL(
    `app/${encodeURIComponent(meta.appName)}/${meta.platform}/${meta.arch}/`,
    withTrailingSlash(base)
  )

  console.log('')
  console.log(`发布完成：${meta.appName} ${meta.version}（${meta.platform}/${meta.arch}）`)

  if (archive && typeof archive.storeLocation === 'string') {
    console.log(`存储位置：${archive.storeLocation}`)
  }

  console.log(`更新地址：${downloadBase.href}`)
  console.log(`更新清单：${new URL('latest.yml', downloadBase).href}`)
}

export async function main() {
  const options = parseArgs(process.argv.slice(2))

  if (options.help) {
    printHelp()
    return
  }

  const artifactFiles = listArtifacts(options.distPath)
  const platform = options.platform ?? inferPlatform(artifactFiles)
  const artifacts = selectArtifacts(artifactFiles, platform)
  const meta = resolveMetadata(artifacts, { ...options, platform })

  console.log(`应用：${meta.appName}`)
  console.log(`版本：${meta.version}`)
  console.log(`平台：${meta.platform}/${meta.arch}`)
  console.log(`产物目录：${options.distPath}`)
  console.log(`发布服务：${options.baseUrl.trim() || '(未配置 RELEASE_BASE_URL)'}`)
  console.log(`发布产物：${artifacts.length} 个`)

  for (const artifact of artifacts) {
    console.log(`  - ${path.basename(artifact)}（${formatBytes(fs.statSync(artifact).size)}）`)
  }

  if (options.dryRun) {
    console.log('--dry-run：仅列出发布内容，未上传')
    return
  }

  const base = resolveBaseUrl(options.baseUrl)
  const authorization = getAuthorization()
  const tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'ADMV-release-'))

  try {
    const archivePath = path.join(
      tempDir,
      `${meta.appName}-${meta.version}-${meta.platform}-${meta.arch}.zip`
    )

    // 先建会话：鉴权失败、版本已发布都能在打包前暴露，避免白打一个几百 MB 的归档
    const sessionId = await prePublish(base, meta, authorization)
    console.log(`发布会话：${sessionId}`)

    console.log(`打包归档（${artifacts.length} 个文件）...`)
    const archiveSize = await createArchive(artifacts, archivePath)
    console.log(`归档完成：${formatBytes(archiveSize)}`)

    const chunkCount = Math.max(1, Math.ceil(archiveSize / options.chunkSize))
    console.log(`开始上传 ${chunkCount} 个分块（单块 ${formatBytes(options.chunkSize)}）`)
    await uploadChunks(base, sessionId, archivePath, options, authorization)

    const archive = await finishPublish(base, sessionId, authorization)
    printResult(archive, meta, base)
  } finally {
    await fs.promises.rm(tempDir, { recursive: true, force: true }).catch(() => {})
  }
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url

if (invokedDirectly) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
