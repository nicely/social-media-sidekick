import type { AppConfig } from '../core/config';
import type { Repositories } from '../db/repositories';
import type { PageRecord, PlatformKey } from '../db/types';
import { importMetaPages, type ImportedPagesResult } from '../platforms/meta/services/importPages';

export type { ImportedPagesResult };

export type AddPageInput = {
  platform: PlatformKey;
  externalId: string;
  name: string;
  handle?: string;
  apiBaseUrl?: string;
};

export function addPage(repos: Repositories, input: AddPageInput): PageRecord {
  const platform = repos.platforms.requireByKey(input.platform);
  return repos.pages.add({
    platformId: platform.id,
    externalId: input.externalId,
    name: input.name,
    handle: input.handle,
    apiBaseUrl: input.apiBaseUrl,
  });
}

export function listPages(repos: Repositories, platform?: PlatformKey): PageRecord[] {
  const platformId = platform ? repos.platforms.requireByKey(platform).id : undefined;
  return repos.pages.list(platformId);
}

export function importPages(
  repos: Repositories,
  config: AppConfig,
  input: { platform: PlatformKey; userTokenId?: number; tokenValue?: string },
): Promise<ImportedPagesResult> {
  return importMetaPages(repos, config, input);
}
