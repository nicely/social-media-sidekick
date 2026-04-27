import type { AppConfig } from '../../../core/config';
import { ValidationError } from '../../../core/errors';
import { assertPlatformKey, type Repositories } from '../../../db/repositories';
import type { CommentRecord } from '../../../db/types';
import { getMetaAdapter } from '../registry';
import { resolveMetaPlatformContext } from './context';

export type FetchCommentsOptions = {
  platform: string;
  postId?: string;
  pageId?: number;
  pageExternalId?: string;
  limit: number;
  since?: string;
  apiBaseUrl?: string;
};

export async function fetchComments(repos: Repositories, config: AppConfig, options: FetchCommentsOptions): Promise<CommentRecord[]> {
  assertPlatformKey(options.platform);
  const context = resolveMetaPlatformContext(repos, config, {
    platformKey: options.platform,
    pageId: options.pageId,
    pageExternalId: options.pageExternalId,
    apiBaseUrl: options.apiBaseUrl,
  });
  const adapter = getMetaAdapter(options.platform);
  await adapter.validateConfig({ apiBaseUrl: context.apiBaseUrl, token: context.token });
  const posts = repos.posts.listByFilters({
    platformId: context.platform.id,
    pageId: context.page?.id,
    externalId: options.postId,
    since: options.since,
  });
  if (posts.length === 0) throw new ValidationError('No saved posts matched. Run `social-sidekick search posts --save` before fetching comments.');

  const savedComments: CommentRecord[] = [];
  for (const post of posts) {
    const comments = await adapter.fetchComments({
      postExternalId: post.external_id,
      limit: options.limit,
      since: options.since,
      token: context.token,
      apiBaseUrl: context.apiBaseUrl,
    });
    savedComments.push(...repos.comments.upsertMany(context.platform.id, post.id, comments));
  }
  return savedComments;
}
