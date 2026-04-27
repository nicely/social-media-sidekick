import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../../../core/config';
import { fallbackTokenName, identifyMetaToken } from './tokenIdentity';

const config: AppConfig = {
  cwd: '/tmp/social-media-sidekick',
  dbPath: '/tmp/social-media-sidekick/data.sqlite',
  outputsDir: '/tmp/social-media-sidekick/outputs',
  platformApiBaseUrls: {},
  facebookGraphApiBaseUrl: 'https://graph.facebook.com/v20.0/',
  instagramGraphApiBaseUrl: 'https://graph.instagram.com/',
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('identifyMetaToken', () => {
  it('infers a Facebook user token display name from /me', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(jsonResponse({ id: 'user-1', name: 'Jane Doe' }));
    vi.stubGlobal('fetch', fetch);

    const identity = await identifyMetaToken({ platform: 'facebook', tokenType: 'user', tokenValue: 'token', config });

    expect(identity.displayName).toBe('Jane Doe Facebook User Token');
    expect(identity.externalId).toBe('user-1');
    expect(String(fetch.mock.calls[0]![0])).toContain('https://graph.facebook.com/v20.0/me');
  });

  it('provides deterministic fallback names', () => {
    expect(fallbackTokenName('facebook', 'user')).toBe('Facebook User Token');
    expect(fallbackTokenName('instagram', 'page')).toBe('Instagram Account Token');
  });
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
