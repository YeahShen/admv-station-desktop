import dotenv from 'dotenv';
import path from 'node:path';

export function loadEnv() {
  dotenv.config({
    path: ['.env.local', '.env', `.env.${process.env['NODE_ENV']}`].map((item) =>
      path.resolve(process.cwd(), '..', '..', item),
    ),
    // dotenv v18 通过 console.error 输出注入摘要，会被 Nuxt 包装成醒目的 ERROR 日志，这里静默掉
    quiet: true,
  });
}
