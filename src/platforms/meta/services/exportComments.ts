import type { AppConfig } from '../../../core/config';
import { assertPlatformKey, type Repositories } from '../../../db/repositories';
import { writeCommentsCsv } from '../../../exporters/commentsCsv';

export type ExportCommentsOptions = {
  platform: string;
  postId?: string;
  pageId?: number;
  pageExternalId?: string;
  since?: string;
  until?: string;
  output?: string;
};

export async function exportComments(
  repos: Repositories,
  config: AppConfig,
  options: ExportCommentsOptions,
): Promise<{ path: string; rowCount: number }> {
  assertPlatformKey(options.platform);
  const platform = repos.platforms.requireByKey(options.platform);
  const page = options.pageId
    ? repos.pages.requireById(options.pageId)
    : options.pageExternalId
      ? repos.pages.requireByExternalId(platform.id, options.pageExternalId)
      : undefined;
  const rows = repos.comments.exportRows({
    platformId: platform.id,
    pageId: page?.id,
    postExternalId: options.postId,
    since: options.since,
    until: options.until,
  });
  return writeCommentsCsv(config, options.platform, rows, options.output);
}
