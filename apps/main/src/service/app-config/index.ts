import type { AppConfig, AppConfigFlatten, AppConfigKeys } from '@admv-station/shared-types';
import Store from 'electron-store';
import { getDefaultConfig } from './detault';

let store: Store<AppConfig> | undefined;

export function initAppConfig() {
  const schema = getDefaultConfig();

  store = new Store<AppConfig>({ name: 'amy-setting', schema });
}

export function getRuntimeConfig<T extends AppConfigKeys>(key: T) {
  return store!.get(key as any) as AppConfigFlatten[T];
}

export function setRuntimeConfig<T extends AppConfigKeys>(key: T, value: AppConfigFlatten[T]) {
  store!.set(key as any, value as any);
}
