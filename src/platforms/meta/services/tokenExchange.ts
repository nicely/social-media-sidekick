import type { AppConfig } from '../../../core/config';
import type { PlatformKey } from '../../../db/types';

type TokenExchangeInput = {
  platform: PlatformKey;
  tokenValue: string;
  config: AppConfig;
  appId?: string;
  appSecret?: string;
  enabled?: boolean;
};

export type TokenExchangeResult = {
  tokenValue: string;
  expiresAt?: string;
  exchanged: boolean;
  message: string;
};

type MetaTokenResponse = {
  access_token?: string;
  expires_in?: number;
};

const LONG_LIVED_SECONDS = 30 * 24 * 60 * 60;

export async function exchangeMetaTokenIfPossible(input: TokenExchangeInput): Promise<TokenExchangeResult> {
  if (input.enabled === false) {
    return { tokenValue: input.tokenValue, exchanged: false, message: 'Long-lived token exchange disabled; saved token as provided.' };
  }

  const appId = input.appId ?? input.config.metaAppId;
  const appSecret = input.appSecret ?? input.config.metaAppSecret;
  if (!appSecret || (input.platform === 'facebook' && !appId)) {
    return {
      tokenValue: input.tokenValue,
      exchanged: false,
      message: requiredCredentialMessage(input.platform),
    };
  }

  try {
    if (input.platform === 'facebook') {
      const inspected = await inspectFacebookToken(input.config.facebookGraphApiBaseUrl, input.tokenValue, appId!, appSecret);
      if (inspected.expiresAt && inspected.expiresInSeconds > LONG_LIVED_SECONDS) {
        return { tokenValue: input.tokenValue, expiresAt: inspected.expiresAt, exchanged: false, message: 'Token already appears long-lived; saved token as provided.' };
      }

      return await exchangeFacebookToken(input.config.facebookGraphApiBaseUrl, input.tokenValue, appId!, appSecret);
    }

    return await exchangeInstagramToken(input.config.instagramGraphApiBaseUrl, input.tokenValue, appSecret);
  } catch (error) {
    return {
      tokenValue: input.tokenValue,
      exchanged: false,
      message: `Could not exchange token for a long-lived token; saved original token. ${error instanceof Error ? error.message : String(error)}`,
    };
  }
}

async function inspectFacebookToken(baseUrl: string, tokenValue: string, appId: string, appSecret: string): Promise<{ expiresAt?: string; expiresInSeconds: number }> {
  const url = new URL('debug_token', ensureTrailingSlash(baseUrl));
  url.searchParams.set('input_token', tokenValue);
  url.searchParams.set('access_token', `${appId}|${appSecret}`);

  const body = await fetchJson<{ data?: { expires_at?: number } }>(url);
  const expiresAtSeconds = body.data?.expires_at;
  if (!expiresAtSeconds) return { expiresInSeconds: Number.POSITIVE_INFINITY };

  const expiresInSeconds = expiresAtSeconds - Math.floor(Date.now() / 1000);
  return { expiresAt: new Date(expiresAtSeconds * 1000).toISOString(), expiresInSeconds };
}

async function exchangeFacebookToken(baseUrl: string, tokenValue: string, appId: string, appSecret: string): Promise<TokenExchangeResult> {
  const url = new URL('oauth/access_token', ensureTrailingSlash(baseUrl));
  url.searchParams.set('grant_type', 'fb_exchange_token');
  url.searchParams.set('client_id', appId);
  url.searchParams.set('client_secret', appSecret);
  url.searchParams.set('fb_exchange_token', tokenValue);

  const body = await fetchJson<MetaTokenResponse>(url);
  return buildExchangeResult(body);
}

async function exchangeInstagramToken(baseUrl: string, tokenValue: string, appSecret: string): Promise<TokenExchangeResult> {
  const url = new URL('access_token', ensureTrailingSlash(baseUrl));
  url.searchParams.set('grant_type', 'ig_exchange_token');
  url.searchParams.set('client_secret', appSecret);
  url.searchParams.set('access_token', tokenValue);

  const body = await fetchJson<MetaTokenResponse>(url);
  return buildExchangeResult(body);
}

function buildExchangeResult(body: MetaTokenResponse): TokenExchangeResult {
  if (!body.access_token) throw new Error('Meta token exchange response did not include access_token.');
  return {
    tokenValue: body.access_token,
    expiresAt: body.expires_in ? new Date(Date.now() + body.expires_in * 1000).toISOString() : undefined,
    exchanged: true,
    message: 'Exchanged short-lived token for a long-lived token.',
  };
}

async function fetchJson<T>(url: URL): Promise<T> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } });
  const text = await response.text();
  const body = text ? (JSON.parse(text) as unknown) : {};
  if (!response.ok) {
    const message = extractMetaErrorMessage(body) ?? `${response.status} ${response.statusText}`;
    throw new Error(message);
  }
  return body as T;
}

function extractMetaErrorMessage(body: unknown): string | undefined {
  if (!body || typeof body !== 'object' || !('error' in body)) return undefined;
  const error = (body as { error?: { message?: unknown } }).error;
  return typeof error?.message === 'string' ? error.message : undefined;
}

function requiredCredentialMessage(platform: PlatformKey): string {
  if (platform === 'facebook') {
    return 'Meta app credentials missing; set SOCIAL_SIDEKICK_META_APP_ID and SOCIAL_SIDEKICK_META_APP_SECRET to exchange short-lived Facebook tokens.';
  }
  return 'Meta app secret missing; set SOCIAL_SIDEKICK_META_APP_SECRET to exchange short-lived Instagram tokens.';
}

function ensureTrailingSlash(value: string): string {
  return value.endsWith('/') ? value : `${value}/`;
}
