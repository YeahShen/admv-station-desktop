import path from 'node:path';
import { Worker } from 'node:worker_threads';
import type * as Koffi from 'koffi';

export async function fullScreen() {
  const { filePath } = await loadFunction<typeof Koffi>('koffi/index.cjs');

  return new Promise<Worker>((resolve, reject) => {
    const worker = new Worker(path.resolve(getScriptDirPath(), 'full-screen.win32.js'), {
      workerData: { koffiPath: filePath },
    });

    worker.on('error', () => {}); // 捕获 Worker 抛出的错误
    worker.on('exit', (code) => {
      // 监听 Worker 退出事件
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });

    resolve(worker);
  });
}
