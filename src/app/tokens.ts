import { ValidationError } from '../core/errors';
import type { Repositories } from '../db/repositories';
import type { PlatformKey, TokenRecord, TokenType } from '../db/types';
import type { AppConfig } from '../core/config';
import { exchangeMetaTokenIfPossible } from '../platforms/meta/services/tokenExchange';
import { fallbackTokenName } from '../platforms/meta/services/tokenIdentity';
import { collectMetaTokenStatus } from '../platforms/meta/services/tokenStatus';

export type AddTokenInput = {
  platform: PlatformKey;
  tokenType: TokenType;
  tokenValue: string;
  pageId?: number;
  name?: string;
  apiBaseUrl?: string;
  expiresAt?: string;
  exchangeLongLived?: boolean;
  metaAppId?: string;
  metaAppSecret?: string;
};

export type AddTokenResult = {
  token: TokenRecord;
  message: string;
};

export async function addToken(repos: Repositories, config: AppConfig, input: AddTokenInput): Promise<AddTokenResult> {
  if (!['page', 'user'].includes(input.tokenType)) throw new ValidationError('Token type must be either page or user.');
  const platform = repos.platforms.requireByKey(input.platform);
  if (input.pageId) repos.pages.requireById(input.pageId);

  const exchanged = await exchangeMetaTokenIfPossible({
    platform: input.platform,
    tokenValue: input.tokenValue,
    config,
    appId: input.metaAppId,
    appSecret: input.metaAppSecret,
    enabled: input.exchangeLongLived,
  });

  const fallbackName = fallbackTokenName(input.platform, input.tokenType);
  const status = await collectMetaTokenStatus({
    platform: input.platform,
    tokenValue: exchanged.tokenValue,
    tokenType: input.tokenType,
    config,
    fallbackName,
  }).catch(() => undefined);

  const token = repos.tokens.add({
    platformId: platform.id,
    pageId: input.pageId,
    tokenType: input.tokenType,
    name: input.name ?? status?.displayName ?? fallbackName,
    tokenValue: exchanged.tokenValue,
    apiBaseUrl: input.apiBaseUrl,
    expiresAt: status?.expiresAt ?? exchanged.expiresAt ?? input.expiresAt,
    status: status?.status,
    subjectExternalId: status?.subjectExternalId,
    scopes: status?.scopes,
    lastCheckedAt: status?.checkedAt,
    metadata: status?.metadata,
  });

  return { token, message: exchanged.message };
}

export function listTokens(repos: Repositories, platform?: PlatformKey): TokenRecord[] {
  const platformId = platform ? repos.platforms.requireByKey(platform).id : undefined;
  return repos.tokens.list(platformId);
}
