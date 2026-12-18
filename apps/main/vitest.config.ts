import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 该包运行在 Node 环境（环境变量、路径处理等）
    environment: 'node',
    // 测试文件位置：src 下就近放置，或统一放到 test 目录
    include: [
      'src/**/*.{test,spec}.{ts,tsx}',
      'test/**/*.{test,spec}.{ts,tsx}',
      '__test__/**/*.{test,spec}.{ts,tsx}',
    ],
    exclude: ['node_modules', 'dist'],
    // 显式导入 describe/it/expect，避免污染全局
    globals: false,
    // 每个用例之间清理 mock，保证测试独立
    clearMocks: true,
    restoreMocks: true,
    // 尚未编写测试时不视为失败
    passWithNoTests: true,
  },
});
