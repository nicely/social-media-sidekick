import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../core/config';
import { openMigratedDatabase } from './connection';
import { createRepositories } from './repositories';

const tempDirs: string[] = [];
function tempConfig() { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-media-sidekick-test-')); tempDirs.push(dir); return loadConfig(dir); }
afterEach(() => { for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

describe('database schema', () => {
  it('creates required tables and seeds Facebook and Instagram', () => {
    const db = openMigratedDatabase(tempConfig());
    try {
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table'").all() as { name: string }[];
      expect(tables.map((table) => table.name)).toEqual(expect.arrayContaining(['platforms', 'pages', 'tokens', 'posts', 'comments']));
      const tokenColumns = db.prepare('PRAGMA table_info(tokens)').all() as { name: string }[];
      expect(tokenColumns.map((column) => column.name)).toEqual(expect.arrayContaining(['status', 'subject_external_id', 'scopes_json', 'last_checked_at']));
      const repos = createRepositories(db);
      expect(repos.platforms.list().map((platform) => platform.key).sort()).toEqual(['facebook', 'instagram']);
    } finally { db.close(); }
  });

  it('upserts posts and comments by platform external IDs', () => {
    const db = openMigratedDatabase(tempConfig());
    try {
      const repos = createRepositories(db); const platform = repos.platforms.requireByKey('facebook');
      const post = repos.posts.upsert(platform.id, null, { externalId: 'post-1', content: 'first' });
      const updatedPost = repos.posts.upsert(platform.id, null, { externalId: 'post-1', content: 'updated' });
      expect(updatedPost.id).toBe(post.id); expect(updatedPost.content).toBe('updated');
      const comment = repos.comments.upsert(platform.id, post.id, { externalId: 'comment-1', message: 'hello' });
      const updatedComment = repos.comments.upsert(platform.id, post.id, { externalId: 'comment-1', message: 'updated' });
      expect(updatedComment.id).toBe(comment.id); expect(updatedComment.message).toBe('updated');
    } finally { db.close(); }
  });
});
