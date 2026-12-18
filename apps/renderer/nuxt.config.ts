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
  modules: ['@nuxt/eslint', '@pinia/nuxt', '@nuxt/icon', '@nuxt/ui'],
});
