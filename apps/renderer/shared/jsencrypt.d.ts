// public/script/jsencrypt.min.js 是第三方 UMD 包，由 pages/login.vue 用 useHead 以 <script> 注入，
// 非 npm 依赖所以拿不到随包类型，这里补全局声明。
//
// 方法名逐个对着该 bundle 的 prototype 核对过（setKey / setPrivateKey / setPublicKey / getKey /
// getPrivateKey / getPrivateKeyB64 / getPublicKey / getPublicKeyB64 / encrypt / decrypt / sign / verify），
// 未在 bundle 中出现的 API 一律不写，避免声明出实际不存在的方法。
//
// 写成脚本式 d.ts（无 import/export）而非 declare global：这里的类本来就要占用全局名，
// 内联参数类型可以避免再造 JSEncryptOptions 之类的全局类型名。

declare class JSEncrypt {
  constructor(options?: {
    /** 生成密钥对时的默认位数 */
    default_key_size?: string
    /** 默认公钥指数 */
    default_public_exponent?: string
    /** 是否输出内部日志 */
    log?: boolean
  })

  setKey(key: string): void
  setPrivateKey(privkey: string): void
  setPublicKey(pubkey: string): void

  /** 未设置任何密钥时返回 undefined；内部 RSAKey 类型未对外暴露，故为 unknown */
  getKey(): unknown
  getPrivateKey(): string | null
  getPrivateKeyB64(): string | null
  getPublicKey(): string | null
  getPublicKeyB64(): string | null

  /** 加密/解密失败时该库返回 false，而不是抛错 */
  encrypt(str: string): string | false
  decrypt(str: string): string | false
  sign(str: string, digestMethod: (str: string) => string, digestName: string): string | false
  verify(
    str: string,
    signature: string,
    digestMethod: (str: string) => string,
    digestName: string
  ): boolean
}
