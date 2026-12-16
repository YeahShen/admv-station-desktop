import js from '@eslint/js';
import globals from 'globals';
import fs from 'node:fs';
import tseslint from 'typescript-eslint';
import { defineConfig } from 'eslint/config';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

export default (async function () {
  return defineConfig([
    {
      ignores: [
        '**/dist/**',
        '**/build/**',
        '**/out/**',
        '**/coverage/**',
        '**/.output/**',
        '**/.nuxt/**',
        '**/**/*.d.ts',
        // vendored agent 技能（上游原样收录，含大量 js/mjs 资源，不参与本项目 lint）
        '**/.agents/skills/**',
        '**/.claude/skills/**',
        '**/.codebuddy/**',
        '**/.junie/**',
      ],
    },
    {
      files: ['apps/main/**/*.ts', 'apps/shared/**/*.ts', 'apps/shared-types/**/*.ts'],
      languageOptions: { globals: { ...globals.node } },
      extends: [tseslint.configs.recommended],
      rules: {
        // 仅用于类型的导入必须标记为 type，保存时可自动修复
        '@typescript-eslint/consistent-type-imports': [
          'error',
          {
            prefer: 'type-imports',
            fixStyle: 'inline-type-imports',
            disallowTypeAnnotations: true,
          },
        ],
      },
    },

    {
      files: ['apps/main-process/**/*.ts'],
      languageOptions: { globals: loadMainProcessAutoImportKey().globals },
    },

    // 必须放在 rendererEslintConfig 之后：Nuxt 生成的配置里带 files 的块会被加上
    // `apps/renderer-process/` 前缀（如 `**/*.ts` → 覆盖 src/ 之外的 shared、server 与
    // 根目录 .ts），并重新套一遍 tseslint 推荐规则，把下面这几条又打开。
    // 按 §5 约定这几条全关，未使用变量交给 tsc 拦。
    {
      files: ['**/*.ts'],
      rules: {
        '@typescript-eslint/ban-ts-comment': 'off',
        '@typescript-eslint/no-explicit-any': 'off',
        '@typescript-eslint/no-this-alias': 'off',
        '@typescript-eslint/no-unused-vars': 'off',
        'vue/multi-word-component-names': 'off',
      },
    },

    eslintConfigPrettier,
  ]);
})();

function loadMainProcessAutoImportKey() {
  return JSON.parse(
    fs.readFileSync('./apps/main/.eslintrc-auto-import.json', {
      encoding: 'utf-8',
    }),
  );
}
