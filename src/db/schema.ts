import type Database from 'better-sqlite3';
import { nowIso } from '../core/time';

export type Migration = { id: number; name: string; up: string };

export const migrations: Migration[] = [{
  id: 1,
  name: 'initial_schema',
  up: `
    CREATE TABLE IF NOT EXISTS platforms (
      id INTEGER PRIMARY KEY,
      key TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1,
      supports_post_search INTEGER NOT NULL DEFAULT 1,
      supports_comment_export INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS pages (
      id INTEGER PRIMARY KEY,
      platform_id INTEGER NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
      external_id TEXT NOT NULL,
      name TEXT NOT NULL,
      handle TEXT,
      api_base_url TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(platform_id, external_id)
    );
    CREATE TABLE IF NOT EXISTS tokens (
      id INTEGER PRIMARY KEY,
      platform_id INTEGER NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
      page_id INTEGER REFERENCES pages(id) ON DELETE CASCADE,
      token_type TEXT NOT NULL CHECK(token_type IN ('page', 'user')),
      name TEXT NOT NULL,
      token_value TEXT NOT NULL,
      api_base_url TEXT,
      expires_at TEXT,
      metadata_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY,
      platform_id INTEGER NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
      page_id INTEGER REFERENCES pages(id) ON DELETE SET NULL,
      external_id TEXT NOT NULL,
      url TEXT,
      author_external_id TEXT,
      author_name TEXT,
      content TEXT,
      media_type TEXT,
      published_at TEXT,
      like_count INTEGER,
      comment_count INTEGER,
      share_count INTEGER,
      raw_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(platform_id, external_id)
    );
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY,
      platform_id INTEGER NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      external_id TEXT NOT NULL,
      parent_external_id TEXT,
      author_external_id TEXT,
      author_name TEXT,
      message TEXT,
      like_count INTEGER,
      published_at TEXT,
      raw_json TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(platform_id, external_id)
    );
    CREATE INDEX IF NOT EXISTS idx_pages_platform ON pages(platform_id);
    CREATE INDEX IF NOT EXISTS idx_tokens_platform_page ON tokens(platform_id, page_id);
    CREATE INDEX IF NOT EXISTS idx_posts_platform_page ON posts(platform_id, page_id);
    CREATE INDEX IF NOT EXISTS idx_comments_post ON comments(post_id);
  `,
}, {
  id: 2,
  name: 'token_status_fields',
  up: `
    ALTER TABLE tokens ADD COLUMN status TEXT NOT NULL DEFAULT 'unknown';
    ALTER TABLE tokens ADD COLUMN subject_external_id TEXT;
    ALTER TABLE tokens ADD COLUMN scopes_json TEXT;
    ALTER TABLE tokens ADD COLUMN last_checked_at TEXT;
  `,
}];

export function migrate(db: Database.Database): void {
  db.pragma('foreign_keys = ON');
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL);`);
  const applied = new Set(db.prepare('SELECT id FROM schema_migrations').all().map((r) => (r as { id: number }).id));
  db.transaction(() => {
    for (const migration of migrations) {
      if (applied.has(migration.id)) continue;
      db.exec(migration.up);
      db.prepare('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)').run(migration.id, migration.name, nowIso());
    }
  })();
  seedPlatforms(db);
}

export function seedPlatforms(db: Database.Database): void {
  const timestamp = nowIso();
  const stmt = db.prepare(`
    INSERT INTO platforms (key, name, enabled, supports_post_search, supports_comment_export, created_at, updated_at)
    VALUES (@key, @name, 1, 1, 1, @timestamp, @timestamp)
    ON CONFLICT(key) DO UPDATE SET name = excluded.name, enabled = 1,
      supports_post_search = 1, supports_comment_export = 1, updated_at = excluded.updated_at
  `);
  stmt.run({ key: 'facebook', name: 'Facebook', timestamp });
  stmt.run({ key: 'instagram', name: 'Instagram', timestamp });
}
