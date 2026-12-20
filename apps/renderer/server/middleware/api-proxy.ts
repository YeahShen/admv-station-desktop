import path from 'node:path';
import fs from 'node:fs';
import { v4 } from 'uuid';

export default defineEventHandler((event) => {
  const clientIdFile = path.join(process.cwd(), '.nuxt', '_client_id');

  let id;

  if (fs.existsSync(clientIdFile)) {
    id = fs.readFileSync(clientIdFile, { encoding: 'utf-8' });
  }

  if (!id) {
    id = v4();
    fs.writeFile(clientIdFile, id, () => {});
  }

  const config = useRuntimeConfig();

  const url = event.node.req.url;

  if (url?.startsWith('/api')) {
    if (url.includes('_nuxt_icon')) return;

    const target = new URL(url, config.baseURL);

    const tokenPath = path.join(process.cwd(), '.nuxt', '_auth_token');

    const headers: Record<string, string> = {};

    if (fs.existsSync(tokenPath)) {
      const token = fs.readFileSync(tokenPath, 'utf8');

      if (token && !url.includes('/api/auth/login-by-username-password')) {
        headers[config.public.authHeader] = `${config.public.tokenStartWith} ${token}`;
      }
    }

    headers['X_PLATFORM'] = 'client';

    console.log('target', target);

    return proxyRequest(event, target.toString(), {
      headers,
    });
  }
});
