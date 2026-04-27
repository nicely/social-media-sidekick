import type { AppConfig } from '../../../core/config';
import type { PlatformKey, TokenType } from '../../../db/types';
import { getJson } from '../../shared/http';

export type TokenStatusSnapshot = {
  status: 'active' | 'expired' | 'invalid' | 'unknown';
  displayName?: string;
  subjectExternalId?: string;
  expiresAt?: string;
  scopes: string[];
  checkedAt: string;
  metadata: Record<string, unknown>;
};

type FacebookMeResponse = { id?: string; name?: string; category?: string };
type FacebookPermissionsResponse = { data?: Array<{ permission?: string; status?: string }> };
type FacebookDebugTokenResponse = {
  data?: {
    app_id?: string;
    application?: string;
    data_access_expires_at?: number;
    expires_at?: number;
    is_valid?: boolean;
    issued_at?: number;
    scopes?: string[];
    type?: string;
    user_id?: string;
  };
};

export async function collectMetaTokenStatus(input: {
  platform: PlatformKey;
  tokenType: TokenType;
  tokenValue: string;
  config: AppConfig;
  fallbackName?: string;
}): Promise<TokenStatusSnapshot> {
  if (input.platform !== 'facebook') {
    return {
      status: 'unknown',
      displayName: input.fallbackName,
      scopes: [],
      checkedAt: new Date().toISOString(),
      metadata: { statusCheck: { unsupportedPlatform: input.platform } },
    };
  }

  const checkedAt = new Date().toISOString();
  const metadata: Record<string, unknown> = {};
  let profile: FacebookMeResponse | undefined;
  let permissions: FacebookPermissionsResponse | undefined;
  let debug: FacebookDebugTokenResponse | undefined;
  let profileError: string | undefined;

  try {
    profile = await getJson<FacebookMeResponse>(input.config.facebookGraphApiBaseUrl, 'me', {
      token: input.tokenValue,
      query: { fields: 'id,name,category' },
    });
    metadata.profile = profile;
  } catch (error) {
    profileError = error instanceof Error ? error.message : String(error);
    metadata.profileError = profileError;
  }

  try {
    permissions = await getJson<FacebookPermissionsResponse>(input.config.facebookGraphApiBaseUrl, 'me/permissions', {
      token: input.tokenValue,
    });
    metadata.permissions = permissions;
  } catch (error) {
    metadata.permissionsError = error instanceof Error ? error.message : String(error);
  }

  if (input.config.metaAppId && input.config.metaAppSecret) {
    try {
      debug = await getJson<FacebookDebugTokenResponse>(input.config.facebookGraphApiBaseUrl, 'debug_token', {
        token: `${input.config.metaAppId}|${input.config.metaAppSecret}`,
        query: { input_token: input.tokenValue },
      });
      metadata.debugToken = debug;
    } catch (error) {
      metadata.debugTokenError = error instanceof Error ? error.message : String(error);
    }
  }

  const expiresAt = debug?.data?.expires_at ? new Date(debug.data.expires_at * 1000).toISOString() : undefined;
  const permissionScopes = permissions?.data?.filter((item) => item.status === 'granted' && item.permission).map((item) => item.permission!) ?? [];
  const scopes = Array.from(new Set([...(debug?.data?.scopes ?? []), ...permissionScopes])).sort();
  const status = resolveStatus({ profile, profileError, isValid: debug?.data?.is_valid, expiresAt });
  const subjectExternalId = debug?.data?.user_id ?? profile?.id;
  const displayName = profile?.name ? `${profile.name} ${input.platform === 'facebook' && input.tokenType === 'page' ? 'Facebook Page Token' : 'Facebook User Token'}` : input.fallbackName;

  return { status, displayName, subjectExternalId, expiresAt, scopes, checkedAt, metadata };
}

function resolveStatus(input: { profile?: FacebookMeResponse; profileError?: string; isValid?: boolean; expiresAt?: string }): TokenStatusSnapshot['status'] {
  if (input.isValid === false) return 'invalid';
  if (input.expiresAt && new Date(input.expiresAt).getTime() <= Date.now()) return 'expired';
  if (input.profile) return 'active';
  if (input.profileError) return 'invalid';
  return 'unknown';
}
