import globals from 'globals';
import fs from 'node:fs';
import tseslint from 'typescript-eslint';
import { defineConfig, type ConfigObject } from 'eslint/config';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

import withNuxt from './apps/renderer/.nuxt/eslint.config.mjs';

type EslintFiles = NonNullable<ConfigObject['files']>;
type EslintPlugins = NonNullable<ConfigObject['plugins']>;

// 下面那个 IIFE 会立即执行，所以这些常量必须声明在它之前（否则触发 TDZ）
const RENDERER_ROOT = 'apps/renderer';
const RENDERER_SOURCE_FILES = `${RENDERER_ROOT}/src/**/*.{ts,tsx,vue}`;
const RENDERER_TS_FILES = `${RENDERER_ROOT}/{src,server}/**/*.{ts,tsx}`;

export default (async function () {
  const rendererEslintConfig = await makeRendererEslintConfig();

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
      files: [
        'eslint.config.ts',
        'apps/main/**/*.ts',
        'apps/shared/**/*.ts',
        'apps/shared-types/**/*.ts',
      ],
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
      files: ['apps/main/**/*.ts'],
      languageOptions: { globals: loadMainProcessAutoImportKey().globals },
    },

    ...rendererEslintConfig,

    // 必须放在 rendererEslintConfig 之后：Nuxt 生成的配置里带 files 的块会被加上
    // `apps/renderer/` 前缀（如 `**/*.ts` → 覆盖 src/ 之外的 shared、server 与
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

    {
      files: [RENDERER_TS_FILES],
      languageOptions: { parser: tseslint.parser },
    },

    // .vue 由 vue-eslint-parser 解析，<script lang="ts"> 里的 TS 要再指定内层 parser
    {
      files: [`${RENDERER_ROOT}/src/**/*.vue`],
      languageOptions: { parserOptions: { parser: tseslint.parser } },
    },

    // 基础版 no-unused-vars 读不懂 TS 类型位置：`(file: string) => void` 里的参数名、
    // 泛型参数等都会被当成"未使用变量"误报（Nuxt 的 js 配置会把该规则加回来）。
    // 统一交给 @typescript-eslint 版本接管；项目脚手架阶段两条都关（同上第 4 块）。
    {
      files: [RENDERER_SOURCE_FILES],
      plugins: { '@typescript-eslint': tseslint.plugin },
      // public/script/jsencrypt.min.js 是 <script> 注入的 UMD 包，类型声明是脚本式 d.ts
      // （shared/jsencrypt.d.ts）。ESLint 不读 .d.ts，no-undef 会对
      // `pages/login/index.vue` 里的 `new JSEncrypt()` 报 'JSEncrypt' is not defined，
      // 这里补上全局名。
      languageOptions: { globals: { JSEncrypt: 'readonly' } },
      rules: {
        'no-unused-vars': 'off',
        '@typescript-eslint/no-unused-vars': 'off',
      },
    },

    eslintConfigPrettier,
  ]);
})();

function loadMainProcessAutoImportKey() {
  return JSON.parse(
    fs.readFileSync(new URL('./apps/main/.eslintrc-auto-import.json', import.meta.url), {
      encoding: 'utf-8',
    }),
  );
}

function prefixRendererPaths(files: EslintFiles): EslintFiles {
  return files.map((pattern) =>
    typeof pattern === 'string'
      ? `${RENDERER_ROOT}/${pattern}`
      : pattern.map((andPattern) => `${RENDERER_ROOT}/${andPattern}`),
  );
}

// 只包含 ignores（和 name）的配置是全局忽略配置，加上 files 后会退化成按文件生效的局部忽略
function isIgnoreOnlyConfig(config: ConfigObject): boolean {
  return (
    config.files === undefined &&
    config.ignores !== undefined &&
    Object.keys(config).every((key) => key === 'name' || key === 'ignores')
  );
}

async function makeRendererEslintConfig(): Promise<ConfigObject[]> {
  const nuxtConfig = await withNuxt({
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      'vue/multi-word-component-names': 'off',
      'no-undef': 'off',
    },
  });

  // 显式指定累加器类型，否则会被推断成整个 ConfigObject
  const allNuxtPlugins = nuxtConfig.reduce<EslintPlugins>(
    (acc, config) => Object.assign(acc, config.plugins),
    {},
  );

  return nuxtConfig.map((config) => {
    if (isIgnoreOnlyConfig(config)) {
      return config;
    }

    return {
      ...config,
      files: config.files ? prefixRendererPaths(config.files) : [RENDERER_SOURCE_FILES],
      plugins: {
        ...allNuxtPlugins,
        ...config.plugins,
      },
    };
  });
}
