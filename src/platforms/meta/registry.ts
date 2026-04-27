import { ValidationError } from '../../core/errors';
import type { PlatformKey } from '../../db/types';
import type { PlatformAdapter } from '../shared/types';
import { facebookAdapter } from './facebook';
import { instagramAdapter } from './instagram';

const metaAdapters: Record<PlatformKey, PlatformAdapter> = {
  facebook: facebookAdapter,
  instagram: instagramAdapter,
};

export function getMetaAdapter(key: PlatformKey): PlatformAdapter {
  const adapter = metaAdapters[key];
  if (!adapter) throw new ValidationError(`Unsupported Meta platform "${key}".`);
  return adapter;
}

export function listMetaAdapters(): PlatformAdapter[] {
  return Object.values(metaAdapters);
}
