import type { AppConfig } from '../../../core/config';
import { ValidationError } from '../../../core/errors';
import { assertPlatformKey, type Repositories } from '../../../db/repositories';
import type { PostRecord } from '../../../db/types';
import { getJson } from '../../shared/http';
import { mapFacebookPost } from '../facebook/mapper';
import { facebookPostSearchResponseSchema } from '../facebook/schemas';

type ListLatestPostsOptions = {
  platform: string;
  pageId: number;
  limit: number;
  save: boolean;
};

export async function listLatestPagePosts(repos: Repositories, config: AppConfig, options: ListLatestPostsOptions): Promise<PostRecord[]> {
  assertPlatformKey(options.platform);
  if (options.platform !== 'facebook') throw new ValidationError('Latest page posts currently supports Facebook only.');

  const platform = repos.platforms.requireByKey(options.platform);
  const page = repos.pages.requireById(options.pageId);
  if (page.platform_id !== platform.id) throw new ValidationError(`Page ${options.pageId} does not belong to ${options.platform}.`);

  const token = repos.tokens.findUsable(platform.id, page.id);
  if (!token) throw new ValidationError(`A saved token is required for page ${page.external_id}. Import pages or add a page token first.`);

  const response = await getJson<unknown>(config.facebookGraphApiBaseUrl, `${encodeURIComponent(page.external_id)}/posts`, {
    token: token.token_value,
    query: {
      fields: 'id,message,created_time,permalink_url,from,comments.summary(true),likes.summary(true),shares',
      limit: options.limit,
    },
  });
  const parsed = facebookPostSearchResponseSchema.safeParse(response);
  if (!parsed.success) throw new ValidationError(`Invalid Facebook latest posts response: ${parsed.error.message}`);

  const posts = parsed.data.data.map(mapFacebookPost);
  if (options.save) return repos.posts.upsertMany(platform.id, page.id, posts);

  const timestamp = new Date().toISOString();
  return posts.map((post, index) => ({
    id: index + 1,
    platform_id: platform.id,
    page_id: page.id,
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
