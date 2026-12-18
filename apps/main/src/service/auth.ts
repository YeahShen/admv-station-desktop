import Store from 'electron-store';
import { type User } from '@admv-station/shared-types';

export type Auth = {
  token?: string;
  info?: User;
  isRestart?: boolean;
};

const store = new Store<Auth>({
  name: 'auth.bin',
  // 必须显式传：模块加载时就 new 了，此时 main.ts 里的 app.setPath 还没执行
  cwd: getUserDataDir(),
  schema: {
    token: { type: 'string' },
    info: { type: 'object' },
    isRestart: { type: 'boolean' },
  },
});

function getToken() {
  return store.get('token');
}

function setToken(token: string) {
  store.set('token', token);
}

function getInfo() {
  return store.get('info');
}

function setInfo(info: User) {
  store.set('info', info);
}

async function fetchInfo() {}

function setRestart(status: boolean) {
  store.set('isRestart', status);
}

function getRestartStatus() {
  return store.get('isRestart');
}

function clear() {
  store.delete('info');
  store.delete('token');
}

setRestart(false);

export function configureAuth() {
  return {
    getToken,
    setToken,
    getInfo,
    setInfo,
    fetchInfo,
    clear,
    setRestart,
    getRestartStatus,
  };
}
