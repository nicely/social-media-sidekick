import type { AppConfig } from '../../../core/config';
import { assertPlatformKey, type Repositories } from '../../../db/repositories';
import type { PostRecord } from '../../../db/types';
import { getMetaAdapter } from '../registry';
import { resolveMetaPlatformContext } from './context';

export type SearchPostsOptions = {
  platform: string;
  query: string;
  limit: number;
  since?: string;
  until?: string;
  pageId?: number;
  pageExternalId?: string;
  apiBaseUrl?: string;
  save: boolean;
};

export async function searchPosts(repos: Repositories, config: AppConfig, options: SearchPostsOptions): Promise<PostRecord[]> {
  assertPlatformKey(options.platform);
  const context = resolveMetaPlatformContext(repos, config, {
    platformKey: options.platform,
    pageId: options.pageId,
    pageExternalId: options.pageExternalId,
    apiBaseUrl: options.apiBaseUrl,
  });
  const adapter = getMetaAdapter(options.platform);
  await adapter.validateConfig({ apiBaseUrl: context.apiBaseUrl, token: context.token });
  const posts = await adapter.searchPosts({
    query: options.query,
    limit: options.limit,
    since: options.since,
    until: options.until,
    page: context.page,
    token: context.token,
    apiBaseUrl: context.apiBaseUrl,
  });

  if (!options.save) {
    const timestamp = new Date().toISOString();
    return posts.map((post, index) => ({
      id: index + 1,
      platform_id: context.platform.id,
      page_id: context.page?.id ?? null,
      external_id: post.externalId,
      url: post.url ?? null,
      author_external_id: post.authorExternalId ?? null,
      author_name: post.authorName ?? null,
      content: post.content ?? null,
      media_type: post.mediaType ?? null,
      published_at: post.publishedAt ?? null,
      like_count: post.likeCount ?? null,
      comment_count: post.commentCount ?? null,
      share_count: post.shareCount ?? null,
      raw_json: post.raw === undefined ? null : JSON.stringify(post.raw),
      created_at: timestamp,
      updated_at: timestamp,
    }));
  }

  return repos.posts.upsertMany(context.platform.id, context.page?.id ?? null, posts);
}
