import fs from 'node:fs';
import path from 'node:path';
import { createObjectCsvWriter } from 'csv-writer';
import type { AppConfig } from '../core/config';
import { timestampForFile } from '../core/time';
import type { CommentExportRow, PlatformKey } from '../db/types';

export const commentCsvHeaders = [
  { id: 'platform', title: 'platform' }, { id: 'page_name', title: 'page_name' }, { id: 'page_external_id', title: 'page_external_id' },
  { id: 'post_external_id', title: 'post_external_id' }, { id: 'post_url', title: 'post_url' }, { id: 'post_published_at', title: 'post_published_at' },
  { id: 'comment_external_id', title: 'comment_external_id' }, { id: 'parent_comment_external_id', title: 'parent_comment_external_id' },
  { id: 'author_external_id', title: 'author_external_id' }, { id: 'author_name', title: 'author_name' }, { id: 'message', title: 'message' },
  { id: 'like_count', title: 'like_count' }, { id: 'comment_published_at', title: 'comment_published_at' }, { id: 'exported_at', title: 'exported_at' },
] as const;

export async function writeCommentsCsv(config: AppConfig, platform: PlatformKey, rows: CommentExportRow[], outputPath?: string): Promise<{ path: string; rowCount: number }> {
  fs.mkdirSync(config.outputsDir, { recursive: true });
  const resolvedPath = outputPath ?? path.join(config.outputsDir, `comments-${platform}-${timestampForFile()}.csv`);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  const writer = createObjectCsvWriter({ path: resolvedPath, header: [...commentCsvHeaders] });
  await writer.writeRecords(rows);
  return { path: resolvedPath, rowCount: rows.length };
}
