import fs from 'node:fs';
import Router from '@koa/router';
import Koa from 'koa';
import Koa2Connect from 'koa2-connect';
import { serve } from './send/serve';
import { createProxyMiddleware } from 'http-proxy-middleware';

import log from 'electron-log';

import { router as receiveRouter } from './receive';

import bodyParser from 'koa-bodyparser';

export function initAppServer() {
  const server = new Koa();

  const url = getRuntimeConfig('baseUrl.enableUrl');

  server.use(
    Koa2Connect(
      createProxyMiddleware({
        pathFilter: '/resource/**/*',
        changeOrigin: true,
        secure: false,
        router: () => {
          return BASE_URL;
        },
        on: {
          proxyReq: (proxyReq, req) => {
            const url = req.url;
            proxyReq.setHeader('X_PLATFORM', 'client');

            const clientId = getClientId();
            if (clientId) {
              proxyReq.setHeader('X_CLIENT_UID', clientId);
            }

            const resourceID = url?.substring(url.lastIndexOf('/') + 1, url.lastIndexOf('.')) || '';

            const token = configureAuth().getToken();
            if (token) {
              proxyReq.setHeader('Authorization', `Bearer ${token}`);
              proxyReq.setHeader('Resource-id', resourceID);
            }
          },
        },
      }),
    ),
  );

  server.use(
    Koa2Connect(
      createProxyMiddleware({
        pathFilter: '/api/**/*',
        changeOrigin: true,
        secure: false,
        router: () => {
          return BASE_URL;
        },
        on: {
          proxyReq(proxyReq) {
            proxyReq.setHeader('X_PLATFORM', 'client');
            const token = configureAuth().getToken();

            if (token) {
              proxyReq.setHeader('Authorization', `Bearer ${token}`);
            }
          },
        },
      }),
    ),
  );

  const router = new Router();

  // POST 请求体解析（JSON / form / text）
  server.use(
    bodyParser({
      enableTypes: ['json', 'form', 'text'],
      jsonLimit: '10mb',
      formLimit: '10mb',
    }),
  );

  server.use(router.routes()).use(router.allowedMethods());

  server.use(
    serve(getRendererDirPath(), {
      brotli: true,
    }),
  );

  router.get('/local', (ctx) => {
    const { path } = ctx.query;
    ctx.set('Content-Type', 'image/png');
    ctx.body = fs.createReadStream(path as string);
  });

  server.use(receiveRouter.routes()).use(receiveRouter.allowedMethods());

  server.listen(Number(PORT), () => {
    log.info('server start，', PORT);
  });
}
