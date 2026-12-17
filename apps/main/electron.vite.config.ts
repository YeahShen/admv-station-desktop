import { defineConfig } from 'electron-vite';
import { resolve } from 'node:path';
import { loadEnv, type ConfigEnv, type PluginOption } from 'vite';
import autoImport from 'unplugin-auto-import/vite';
import fs from 'node:fs';

export default ({ mode }: ConfigEnv) => {
  const props = loadEnv(mode, resolve(process.cwd(), '..', '..'), 'ADMV_');

  const define = Object.fromEntries(
    Object.entries(props).map(([key, value]) => [
      [key.replace('ADMV_', '')],
      JSON.stringify(value),
    ]),
  );

  return defineConfig({
    main: {
      input: resolve('src/main.ts'),
      define,
      plugins: [
        autoImport({
          imports: [
            {
              electron: ['ipcMain', 'BrowserWindow'],
            },
            {
              from: '@admv-station/shared-types',
              imports: ['ON_EVENT', 'HANDLE_EVENT', 'SEND_EVENT'],
            },
          ],
          packagePresets: [],
          // 末尾的 `/**` 让 unplugin-auto-import 递归扫描子目录，
          // 不带 `/**` 时只会扫描该目录下的顶层文件。
          dirs: [
            './src/utils/**',
            './src/window/**',
            './src/service/**',
            './src/ipc-event/**',
            './src/updater/**',
            './src/app/**',
          ],
          dts: 'types/auto-imports.d.ts',
          eslintrc: {
            enabled: true, // Default `false`
            filepath: '.eslintrc-auto-import.json', // Default `./.eslintrc-auto-import.json`
            globalsPropValue: 'readonly',
          },
        }) as PluginOption,
        {
          name: 'setCusDts',
          options() {
            const keys = Object.keys(define);
            const dstr = keys.reduce((pre, cur) => {
              return pre + '  const ' + cur + ': string' + '\n';
            }, '\n');
            const dtsStr = `export {}\ndeclare global {${dstr}}`;
            fs.writeFileSync('./types/define.d.ts', dtsStr);
          },
        },
      ],
    },
    preload: {
      build: {
        rollupOptions: {
          output: {
            // Sandboxed preload scripts must be CommonJS, even though the
            // main process is built as ESM.
            format: 'cjs',
            entryFileNames: '[name].cjs',
          },
        },
      },
    },
  });
};
