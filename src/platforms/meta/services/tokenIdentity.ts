import type { AppConfig } from '../../../core/config';
import type { PlatformKey, TokenType } from '../../../db/types';
import { getJson } from '../../shared/http';

type IdentifyTokenInput = {
  platform: PlatformKey;
  tokenValue: string;
  tokenType: TokenType;
  config: AppConfig;
};

export type TokenIdentity = {
  externalId?: string;
  displayName: string;
  metadata: Record<string, unknown>;
};

type FacebookMeResponse = {
  id?: string;
  name?: string;
};

type InstagramMeResponse = {
  id?: string;
  username?: string;
  account_type?: string;
};

export async function identifyMetaToken(input: IdentifyTokenInput): Promise<TokenIdentity> {
  if (input.platform === 'facebook') {
    const me = await getJson<FacebookMeResponse>(input.config.facebookGraphApiBaseUrl, 'me', {
      token: input.tokenValue,
      query: { fields: 'id,name' },
    });
    const subject = me.name ?? me.id ?? 'Facebook';
    return {
      externalId: me.id,
      displayName: `${subject} ${platformLabel(input.platform, input.tokenType)}`,
      metadata: { tokenSubject: me },
    };
  }

  const me = await getJson<InstagramMeResponse>(input.config.instagramGraphApiBaseUrl, 'me', {
    token: input.tokenValue,
    query: { fields: 'id,username,account_type' },
  });
  const subject = me.username ?? me.id ?? 'Instagram';
  return {
    externalId: me.id,
    displayName: `${subject} ${platformLabel(input.platform, input.tokenType)}`,
    metadata: { tokenSubject: me },
  };
}

export function fallbackTokenName(platform: PlatformKey, tokenType: TokenType): string {
  return platformLabel(platform, tokenType);
}

function platformLabel(platform: PlatformKey, tokenType: TokenType): string {
  return `${capitalize(platform)} ${labelFor(platform, tokenType)}`;
}

function labelFor(platform: PlatformKey, tokenType: TokenType): string {
  if (platform === 'facebook') return tokenType === 'page' ? 'Page Token' : 'User Token';
  return tokenType === 'page' ? 'Account Token' : 'User Token';
}

function capitalize(value: string): string {
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}
