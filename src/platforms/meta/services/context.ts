import type { AppConfig } from '../../../core/config';
import { NotFoundError, ValidationError } from '../../../core/errors';
import type { Repositories } from '../../../db/repositories';
import type { PageRecord, PlatformKey, PlatformRecord, TokenRecord } from '../../../db/types';

export type MetaPlatformContext = {
  platform: PlatformRecord;
  platformKey: PlatformKey;
  page?: PageRecord;
  token: TokenRecord;
  apiBaseUrl: string;
};

export function resolveMetaPlatformContext(
  repos: Repositories,
  config: AppConfig,
  input: { platformKey: PlatformKey; pageId?: number; pageExternalId?: string; apiBaseUrl?: string },
): MetaPlatformContext {
  const platform = repos.platforms.requireByKey(input.platformKey);
  let page: PageRecord | undefined;
  if (input.pageId) {
    page = repos.pages.requireById(input.pageId);
    if (page.platform_id !== platform.id) throw new ValidationError(`Page ${input.pageId} does not belong to ${input.platformKey}.`);
  } else if (input.pageExternalId) {
    page = repos.pages.requireByExternalId(platform.id, input.pageExternalId);
  }

  const token = repos.tokens.findUsable(platform.id, page?.id);
  if (!token) throw new NotFoundError(`Token for ${input.platformKey}${page ? ` page ${page.external_id}` : ''}`);

  const apiBaseUrl = input.apiBaseUrl ?? token.api_base_url ?? page?.api_base_url ?? config.platformApiBaseUrls[input.platformKey] ?? config.defaultApiBaseUrl;
  if (!apiBaseUrl) throw new ValidationError(`API base URL is required for ${input.platformKey}. Provide --api-base-url, token/page API URL, or env config.`);

  return { platform, platformKey: input.platformKey, page, token, apiBaseUrl };
}
