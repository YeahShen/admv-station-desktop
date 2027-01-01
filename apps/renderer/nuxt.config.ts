import { loadEnv } from '@admv-station/shared';

loadEnv();

const videoJsElements = new Set([
  'video-player',
  'video-skin',
  'mux-video',
  'hls-video',
  'hlsjs-video',
]);

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',

  modules: ['@nuxt/eslint', '@pinia/nuxt', '@nuxt/icon', '@nuxt/ui'],

  devServer: {
    port: Number(process.env.ADMV_PORT),
  },

  srcDir: 'src',

  app: {
    head: {
      htmlAttrs: {
        lang: 'zh-CN',
      },
      bodyAttrs: {
        // 带空格的字体名要加引号；PingFangSC 在 Windows 上装不到，必须补 CJK 回退字体
        style:
          "font-family: 'PingFang SC', 'HarmonyOS Sans SC', 'Microsoft YaHei', 'Noto Sans CJK SC', system-ui, sans-serif;",
      },
      script: [{ src: '/script/felectron.js', type: 'text/javascript' }],
    },
    pageTransition: { name: 'page', mode: 'out-in' },
  },

  imports: {
    dirs: ['apis', 'types'],
  },

  runtimeConfig: {
    baseURL: process.env.ADMV_BASE_URL,
    public: {
      tokenStartWith: process.env.ADMV_TOKEN_START_WITH,
      authHeader: process.env.ADMV_AUTH_HEADER,
      colorModelKey: process.env.ADMV_COLOR_MODEL_KEY,
      rsaKey: process.env.ADMV_RSA_KEY,
      // 建大文件上传任务时必须声明分片大小，而真正切片的是主进程（ipc-event/upload.ts 会用它覆盖
      // 渲染层传的值）。两边必须是同一个数字，否则服务端按声明的大小校验每一片会直接 400
      uploadChunkSize: Number(process.env.ADMV_FILE_UPLOAD_CHUNK_SIZE),
      // AG Grid Enterprise 的许可证必须由浏览器端校验，因此只能通过 public 配置下发；
      // 该值本就会出现在前端产物中，不是服务端密钥。未配置时不调用 setLicenseKey，保留官方试用水印。
      agGridLicenseKey: process.env.ADMV_AG_GRID_LICENSE_KEY ?? '',
    },
  },

  nitro: {
    compressPublicAssets: {
      gzip: false,
      brotli: true,
    },
  },

  css: ['~/assets/css/main.css'],

  vue: {
    compilerOptions: {
      isCustomElement: (tag) => videoJsElements.has(tag),
    },
  },

  icon: {
    componentName: 'NuxtIcon',
    customCollections: [
      {
        prefix: 'amy',
        dir: 'src/assets/icons',
      },
    ],
  },

  ui: {
    colorMode: false,
    fonts: false,
  },
});
