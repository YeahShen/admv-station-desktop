import path from 'node:path';
import { app } from 'electron';

export function getScriptDirPath() {
  const appPath = app.getAppPath();

  return app.isPackaged
    ? path.resolve(appPath, 'script')
    : path.resolve(process.cwd(), 'build', 'script');
}

export function getRendererDirPath() {
  const appPath = app.getAppPath();
  return path.resolve(appPath, 'renderer', 'public');
}
