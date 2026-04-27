import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AppConfig } from '../../../core/config';
import { exchangeMetaTokenIfPossible } from './tokenExchange';

const config: AppConfig = {
  cwd: '/tmp/social-media-sidekick',
  dbPath: '/tmp/social-media-sidekick/data.sqlite',
  outputsDir: '/tmp/social-media-sidekick/outputs',
  platformApiBaseUrls: {},
  metaAppId: 'app-id',
  metaAppSecret: 'app-secret',
  facebookGraphApiBaseUrl: 'https://graph.facebook.com/v20.0/',
  instagramGraphApiBaseUrl: 'https://graph.instagram.com/',
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('exchangeMetaTokenIfPossible', () => {
  it('exchanges short-lived Facebook tokens before saving', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
    const fetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ data: { expires_at: Math.floor(Date.now() / 1000) + 3600 } }))
      .mockResolvedValueOnce(jsonResponse({ access_token: 'long-token', expires_in: 5_184_000 }));
    vi.stubGlobal('fetch', fetch);

    const result = await exchangeMetaTokenIfPossible({ platform: 'facebook', tokenValue: 'short-token', config });

    expect(result.exchanged).toBe(true);
    expect(result.tokenValue).toBe('long-token');
    expect(result.expiresAt).toBe('2026-03-02T00:00:00.000Z');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keeps already long-lived Facebook tokens', async () => {
    const fetch = vi.fn().mockResolvedValueOnce(jsonResponse({ data: { expires_at: Math.floor(Date.now() / 1000) + 5_184_000 } }));
    vi.stubGlobal('fetch', fetch);

    const result = await exchangeMetaTokenIfPossible({ platform: 'facebook', tokenValue: 'long-token', config });

    expect(result.exchanged).toBe(false);
    expect(result.tokenValue).toBe('long-token');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('does not block saving when exchange credentials are missing', async () => {
    const result = await exchangeMetaTokenIfPossible({
      platform: 'instagram',
      tokenValue: 'token',
      config: { ...config, metaAppSecret: undefined },
    });

    expect(result.exchanged).toBe(false);
    expect(result.tokenValue).toBe('token');
    expect(result.message).toContain('Meta app secret missing');
  });
});

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
