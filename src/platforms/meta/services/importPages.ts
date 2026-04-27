import type { AppConfig } from '../../../core/config';
import { ValidationError } from '../../../core/errors';
import type { Repositories } from '../../../db/repositories';
import type { PageRecord, PlatformKey, TokenRecord } from '../../../db/types';
import { getJson } from '../../shared/http';
import { fallbackTokenName } from './tokenIdentity';
import { collectMetaTokenStatus } from './tokenStatus';

type ImportPagesInput = {
  platform: PlatformKey;
  userTokenId?: number;
  tokenValue?: string;
};

export type ImportedPagesResult = {
  pages: PageRecord[];
  tokenCount: number;
  userToken: TokenRecord;
  savedUserToken: boolean;
};

type FacebookAccountsResponse = {
  data: FacebookAccount[];
};

type FacebookAccount = {
  id: string;
  name: string;
  access_token?: string;
  category?: string;
  instagram_business_account?: {
    id?: string;
    username?: string;
    name?: string;
  };
};

export async function importMetaPages(repos: Repositories, config: AppConfig, input: ImportPagesInput): Promise<ImportedPagesResult> {
  if (input.platform !== 'facebook') {
    throw new ValidationError('Page import currently supports Facebook only. Add Instagram accounts manually or through imported Facebook page metadata.');
  }

  const platform = repos.platforms.requireByKey(input.platform);
  const resolvedToken = await resolveUserToken(repos, config, platform.id, input);
  const response = await getJson<FacebookAccountsResponse>(config.facebookGraphApiBaseUrl, 'me/accounts', {
    token: resolvedToken.token.token_value,
    query: { fields: 'id,name,access_token,category,instagram_business_account{id,username,name}', limit: 100 },
  });

  if (!Array.isArray(response.data)) {
    throw new ValidationError('Invalid Facebook pages response: expected data array.');
  }

  const pages: PageRecord[] = [];
  let tokenCount = 0;
  for (const account of response.data) {
    if (!account.id || !account.name) continue;
    const page = repos.pages.add({
      platformId: platform.id,
      externalId: account.id,
      name: account.name,
      metadata: {
        category: account.category,
        instagramBusinessAccount: account.instagram_business_account,
      },
    });
    pages.push(page);

    if (account.access_token) {
      const fallbackName = `${account.name} Page Token`;
      const tokenStatus = await collectMetaTokenStatus({
        platform: input.platform,
        tokenType: 'page',
        tokenValue: account.access_token,
        config,
        fallbackName,
      }).catch(() => undefined);
      repos.tokens.add({
        platformId: platform.id,
        pageId: page.id,
        tokenType: 'page',
        name: tokenStatus?.displayName ?? fallbackName,
        tokenValue: account.access_token,
        expiresAt: tokenStatus?.expiresAt,
        status: tokenStatus?.status,
        subjectExternalId: tokenStatus?.subjectExternalId ?? account.id,
        scopes: tokenStatus?.scopes,
        lastCheckedAt: tokenStatus?.checkedAt,
        metadata: { source: 'facebook_me_accounts_import', ...(tokenStatus?.metadata ?? {}) },
      });
      tokenCount += 1;
    }
  }

  return { pages, tokenCount, userToken: resolvedToken.token, savedUserToken: resolvedToken.saved };
}

async function resolveUserToken(
  repos: Repositories,
  config: AppConfig,
  platformId: number,
  input: ImportPagesInput,
): Promise<{ token: TokenRecord; saved: boolean }> {
  if (input.tokenValue) {
    const fallbackName = fallbackTokenName(input.platform, 'user');
    const tokenStatus = await collectMetaTokenStatus({
      platform: input.platform,
      tokenValue: input.tokenValue,
      tokenType: 'user',
      config,
      fallbackName,
    }).catch(() => undefined);
    const token = repos.tokens.add({
      platformId,
      tokenType: 'user',
      name: tokenStatus?.displayName ?? fallbackName,
      tokenValue: input.tokenValue,
      expiresAt: tokenStatus?.expiresAt,
      status: tokenStatus?.status,
      subjectExternalId: tokenStatus?.subjectExternalId,
      scopes: tokenStatus?.scopes,
      lastCheckedAt: tokenStatus?.checkedAt,
      metadata: {
        source: 'page_import_raw_user_token',
        ...(tokenStatus?.metadata ?? {}),
      },
    });
    return { token, saved: true };
  }

  const token = input.userTokenId ? repos.tokens.requireById(input.userTokenId) : repos.tokens.findLatestUserToken(platformId);
  if (!token) throw new ValidationError('A saved Facebook user token is required. Run token add first, then run page import.');
  ensureUserToken(token, platformId);
  return { token, saved: false };
}

function ensureUserToken(token: TokenRecord, platformId: number): void {
  if (token.platform_id !== platformId || token.token_type !== 'user' || token.page_id !== null) {
    throw new ValidationError('Page import requires a platform-level user token, not a page token.');
  }
}
