import path from 'node:path';

export function loadFunction<T>(functionPackagePath: string) {
  return new Promise<{ fn: T; filePath: string }>((resolve) => {
    const filePath: string = path.resolve(getScriptDirPath(), functionPackagePath);

    resolve({
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      fn: require(filePath),
      filePath: filePath,
    });
  });
}
