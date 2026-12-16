import type { AppConfig } from '@admv-station/shared-types';
import Store from 'electron-store';
import { type Schema } from 'electron-store';
import { getDefaultConfig } from './detault';

let store: Store<AppConfig> | undefined;

export function initAppConfig() {
  const schema = getDefaultConfig();

  store = new Store<AppConfig>({ name: 'amy-setting', schema });
}
