import { ValidationError } from '../core/errors';
import type { PlatformKey } from '../db/types';
import { facebookAdapter } from './meta/facebook';
import { instagramAdapter } from './meta/instagram';
import type { PlatformAdapter } from './shared/types';

const adapters: Record<PlatformKey, PlatformAdapter> = {
  facebook: facebookAdapter,
  instagram: instagramAdapter,
};

export function getPlatformAdapter(key: PlatformKey): PlatformAdapter {
  const adapter = adapters[key];
  if (!adapter) throw new ValidationError(`Unsupported platform "${key}".`);
  return adapter;
}

export function listPlatformAdapters(): PlatformAdapter[] {
  return Object.values(adapters);
}
