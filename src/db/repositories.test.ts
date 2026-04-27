import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../core/config';
import { ValidationError } from '../core/errors';
import { openMigratedDatabase } from './connection';
import { assertPlatformKey, createRepositories } from './repositories';

const tempDirs: string[] = [];
function setup() { const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-media-sidekick-test-')); tempDirs.push(dir); const db = openMigratedDatabase(loadConfig(dir)); return { db, repos: createRepositories(db) }; }
afterEach(() => { for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

describe('repositories', () => {
  it('validates token types', () => {
    const { db, repos } = setup();
    try {
      const platform = repos.platforms.requireByKey('instagram');
      expect(() => repos.tokens.add({ platformId: platform.id, tokenType: 'bad' as 'user', name: 'Invalid', tokenValue: 'secret' })).toThrow(ValidationError);
    } finally { db.close(); }
  });

  it('rejects unsupported platforms', () => {
    expect(() => assertPlatformKey('tiktok')).toThrow(ValidationError);
  });
});
