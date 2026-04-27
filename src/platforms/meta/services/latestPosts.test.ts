import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadConfig } from '../../../core/config';
import { openMigratedDatabase } from '../../../db/connection';
import { createRepositories } from '../../../db/repositories';
import { listLatestPagePosts } from './latestPosts';

const tempDirs: string[] = [];

afterEach(() => {
  vi.unstubAllGlobals();
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('listLatestPagePosts', () => {
  it('fetches recent Facebook page posts with the saved page token', async () => {
    const { db, repos, config } = setup();
    const fetch = vi.fn().mockResolvedValueOnce(jsonResponse({
      data: [
        {
          id: 'post-1',
          message: 'Recent post',
          created_time: '2026-01-01T00:00:00Z',
          permalink_url: 'https://facebook.example/post-1',
          comments: { summary: { total_count: 4 } },
          likes: { summary: { total_count: 9 } },
        },
      ],
    }));
    vi.stubGlobal('fetch', fetch);

    try {
      const platform = repos.platforms.requireByKey('facebook');
      const page = repos.pages.add({ platformId: platform.id, externalId: 'page-1', name: 'Example Page' });
      repos.tokens.add({ platformId: platform.id, pageId: page.id, tokenType: 'page', name: 'Page Token', tokenValue: 'page-token' });

      const posts = await listLatestPagePosts(repos, config, { platform: 'facebook', pageId: page.id, limit: 5, save: true });

      expect(posts).toHaveLength(1);
      expect(posts[0]!).toMatchObject({ external_id: 'post-1', page_id: page.id, content: 'Recent post', comment_count: 4, like_count: 9 });
      expect(repos.posts.listByFilters({ platformId: platform.id, pageId: page.id })).toHaveLength(1);
      expect(fetch).toHaveBeenCalledTimes(1);
      const requestUrl = String(fetch.mock.calls[0]![0]);
      expect(requestUrl).toContain('https://graph.facebook.com/v20.0/page-1/posts');
      expect(requestUrl).toContain('limit=5');
      expect(fetch.mock.calls[0]![1]).toMatchObject({ headers: expect.objectContaining({ Authorization: 'Bearer page-token' }) });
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
