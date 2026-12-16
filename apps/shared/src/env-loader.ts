import dotenv from 'dotenv';
import path from 'node:path';

export function loadEnv() {
  dotenv.config({
    path: ['.env.local', '.env', `.env.${process.env['NODE_ENV']}`].map((item) =>
      path.resolve(process.cwd(), '..', '..', item),
    ),
  });
}
