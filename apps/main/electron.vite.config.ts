import { defineConfig } from 'electron-vite';
import { resolve } from 'node:path';
import { loadEnv, type ConfigEnv, type PluginOption } from 'vite';
import autoImport from 'unplugin-auto-import/vite';
import fs from 'node:fs';

// Electron 可执行文件若仍带 Low 完整性标签（DSH 沙箱遗留），
// fix-low-integrity.mjs 会在工作区根目录生成 Medium 副本 `.electron-dist`，
// 这里在校验版本一致后让 electron-vite 使用该副本启动。
const electronPkg = JSON.parse(
  fs.readFileSync(resolve('node_modules/electron/package.json'), 'utf8'),
);
const fallbackElectronDist = resolve(process.cwd(), '..', '..', '.electron-dist');
const fallbackElectronExe = resolve(fallbackElectronDist, 'electron.exe');
const fallbackVersionFile = resolve(fallbackElectronDist, 'version');
if (
  !process.env.ELECTRON_EXEC_PATH &&
  fs.existsSync(fallbackElectronExe) &&
  fs.existsSync(fallbackVersionFile) &&
  fs.readFileSync(fallbackVersionFile, 'utf8').trim() === electronPkg.version
) {
  process.env.ELECTRON_EXEC_PATH = fallbackElectronExe;
}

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
          dirs: [
            './src/utils',
            './src/windows',
            './src/service',
            './src/ipc-event',
            './src/updater',
            './src/app',
            './src/windows',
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
