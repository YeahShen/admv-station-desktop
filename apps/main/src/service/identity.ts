import Store from 'electron-store';

// cwd 必须显式传：模块加载时就 new 了，此时 main.ts 里的 app.setPath 还没执行
const store = new Store<{ clientId: string }>({ name: 'identity', cwd: getUserDataDir() });

export function getClientId(): string | undefined {
  return store.get('clientId');
}

export function setClientId(clientId: string): void {
  store.set('clientId', clientId);
}
