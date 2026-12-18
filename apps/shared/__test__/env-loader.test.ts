import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import dotenv from 'dotenv';

vi.mock('dotenv', () => ({
  default: {
    config: vi.fn(),
  },
}));

import { loadEnv } from '../src/env-loader';

const configMock = vi.mocked(dotenv.config);

/** 期望的环境文件路径：相对当前工作目录的上两级（工作区/项目根目录） */
function expectedPaths(nodeEnv: string): string[] {
  return ['.env.local', '.env', `.env.${nodeEnv}`].map((file) =>
    path.resolve(process.cwd(), '..', '..', file),
  );
}

describe('loadEnv', () => {
  beforeEach(() => {
    configMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('按 .env.local、.env、.env.<NODE_ENV> 的顺序调用 dotenv.config', () => {
    vi.stubEnv('NODE_ENV', 'development');

    loadEnv();

    expect(configMock).toHaveBeenCalledTimes(1);
    expect(configMock).toHaveBeenLastCalledWith({
      path: expectedPaths('development'),
      quiet: true,
    });
  });

  it('NODE_ENV 为 production 时读取对应的 .env.production', () => {
    vi.stubEnv('NODE_ENV', 'production');

    loadEnv();

    expect(configMock).toHaveBeenLastCalledWith({
      path: expectedPaths('production'),
      quiet: true,
    });
  });

  it('环境文件路径基于当前工作目录向上两级解析', () => {
    vi.stubEnv('NODE_ENV', 'test');

    loadEnv();

    const configArg = configMock.mock.calls[0]?.[0];
    expect(configArg?.path).toHaveLength(3);

    const root = path.resolve(process.cwd(), '..', '..');
    expect(configArg?.path).toEqual([
      path.join(root, '.env.local'),
      path.join(root, '.env'),
      path.join(root, '.env.test'),
    ]);
  });
});
