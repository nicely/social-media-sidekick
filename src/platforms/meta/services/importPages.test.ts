import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../../core/config';
import { ValidationError } from '../../../core/errors';
import { openMigratedDatabase } from '../../../db/connection';
import { createRepositories } from '../../../db/repositories';
import { importMetaPages } from './importPages';

const tempDirs: string[] = [];

afterEach(() => {
  vi.unstubAllGlobals();
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('importMetaPages', () => {
  it('imports Facebook pages and page tokens from a user token', async () => {
    const { db, repos, config } = setup();
    const fetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({
        data: [
          { id: 'page-1', name: 'Example Page', access_token: 'page-token-1', category: 'Business' },
          { id: 'page-2', name: 'Second Page', access_token: 'page-token-2' },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({ id: 'page-1', name: 'Example Page' }))
      .mockResolvedValueOnce(jsonResponse({ data: [{ permission: 'pages_read_engagement', status: 'granted' }] }))
      .mockResolvedValueOnce(jsonResponse({ id: 'page-2', name: 'Second Page' }))
      .mockResolvedValueOnce(jsonResponse({ data: [] }));
    vi.stubGlobal('fetch', fetch);

    try {
      const platform = repos.platforms.requireByKey('facebook');
      const userToken = repos.tokens.add({ platformId: platform.id, tokenType: 'user', name: 'User Token', tokenValue: 'user-token' });

      const result = await importMetaPages(repos, config, { platform: 'facebook', userTokenId: userToken.id });

      expect(result.pages.map((page) => page.external_id)).toEqual(['page-1', 'page-2']);
      expect(result.tokenCount).toBe(2);
      expect(result.savedUserToken).toBe(false);
      expect(result.userToken.id).toBe(userToken.id);
      expect(repos.pages.list(platform.id)).toHaveLength(2);
      const pageTokens = repos.tokens.list(platform.id).filter((token) => token.token_type === 'page');
      expect(pageTokens).toHaveLength(2);
      expect(pageTokens[0]!.status).toBe('active');
      expect(fetch).toHaveBeenCalledTimes(5);
      const requestUrl = String(fetch.mock.calls[0]![0]);
      expect(requestUrl).toContain('https://graph.facebook.com/v20.0/me/accounts');
      expect(requestUrl).toContain('fields=');
    } finally {
      db.close();
    }
  });

  it('saves a raw user token before importing pages', async () => {
    const { db, repos, config } = setup();
    const fetch = vi.fn()
      .mockResolvedValueOnce(jsonResponse({ id: 'user-1', name: 'Jane Doe' }))
      .mockResolvedValueOnce(jsonResponse({ data: [{ permission: 'pages_show_list', status: 'granted' }] }))
      .mockResolvedValueOnce(jsonResponse({
        data: [
          { id: 'page-1', name: 'Example Page', access_token: 'page-token-1' },
        ],
      }))
      .mockResolvedValueOnce(jsonResponse({ id: 'page-1', name: 'Example Page' }))
      .mockResolvedValueOnce(jsonResponse({ data: [] }));
    vi.stubGlobal('fetch', fetch);

    try {
      const platform = repos.platforms.requireByKey('facebook');

      const result = await importMetaPages(repos, config, { platform: 'facebook', tokenValue: 'raw-user-token' });

      expect(result.savedUserToken).toBe(true);
      expect(result.userToken.name).toBe('Jane Doe Facebook User Token');
      expect(result.userToken.status).toBe('active');
      expect(result.userToken.token_value).toBe('raw-user-token');
      expect(repos.tokens.list(platform.id).filter((token) => token.token_type === 'user')).toHaveLength(1);
      expect(repos.tokens.list(platform.id).filter((token) => token.token_type === 'page')).toHaveLength(1);
      expect(fetch).toHaveBeenCalledTimes(5);
    } finally {
      db.close();
    }
  });

  it('rejects page tokens for page import', async () => {
    const { db, repos, config } = setup();
    try {
      const platform = repos.platforms.requireByKey('facebook');
      const page = repos.pages.add({ platformId: platform.id, externalId: 'page-1', name: 'Example Page' });
      const pageToken = repos.tokens.add({ platformId: platform.id, pageId: page.id, tokenType: 'page', name: 'Page Token', tokenValue: 'page-token' });

      await expect(importMetaPages(repos, config, { platform: 'facebook', userTokenId: pageToken.id })).rejects.toThrow(ValidationError);
    } finally {
      db.close();
    }
  });
});

function setup() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-media-sidekick-test-'));
  tempDirs.push(dir);
  const config = loadConfig(dir);
  const db = openMigratedDatabase(config);
  return { db, repos: createRepositories(db), config };
}

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
}
