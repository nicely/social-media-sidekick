import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { loadConfig } from '../core/config';
import { writeCommentsCsv } from './commentsCsv';

const tempDirs: string[] = [];
afterEach(() => { for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true }); });

describe('comments CSV exporter', () => {
  it('writes stable headers and escaped values', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-media-sidekick-test-')); tempDirs.push(dir); const output = path.join(dir, 'comments.csv');
    await writeCommentsCsv(loadConfig(dir), 'facebook', [{ platform: 'facebook', page_name: 'Page', page_external_id: 'page-1', post_external_id: 'post-1', post_url: 'https://example.test/post', post_published_at: '2026-01-01T00:00:00Z', comment_external_id: 'comment-1', parent_comment_external_id: null, author_external_id: 'author-1', author_name: 'Author', message: 'Hello, "CSV"', like_count: 1, comment_published_at: '2026-01-02T00:00:00Z', exported_at: '2026-01-03T00:00:00Z' }], output);
    const csv = fs.readFileSync(output, 'utf8');
    expect(csv.split('\n')[0]).toBe('platform,page_name,page_external_id,post_external_id,post_url,post_published_at,comment_external_id,parent_comment_external_id,author_external_id,author_name,message,like_count,comment_published_at,exported_at');
    expect(csv).toContain('"Hello, ""CSV"""');
  });
});
