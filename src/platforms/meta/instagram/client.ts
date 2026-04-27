import { ValidationError } from '../../../core/errors';
import { getJson } from '../../shared/http';
import type { FetchCommentsInput, PlatformComment, PlatformPost, SearchPostsInput } from '../../shared/types';
import { mapInstagramComment, mapInstagramPost } from './mapper';
import { instagramCommentsResponseSchema, instagramPostSearchResponseSchema } from './schemas';

export async function searchInstagramPosts(input: SearchPostsInput): Promise<PlatformPost[]> {
  const response = await getJson<unknown>(input.apiBaseUrl, 'instagram/posts/search', {
    token: input.token.token_value,
    query: { q: input.query, query: input.query, limit: input.limit, since: input.since, until: input.until, pageId: input.page?.external_id },
  });
  const parsed = instagramPostSearchResponseSchema.safeParse(response);
  if (!parsed.success) throw new ValidationError(`Invalid Instagram post search response: ${parsed.error.message}`);
  return parsed.data.data.map(mapInstagramPost);
}

export async function fetchInstagramComments(input: FetchCommentsInput): Promise<PlatformComment[]> {
  const response = await getJson<unknown>(input.apiBaseUrl, `instagram/posts/${encodeURIComponent(input.postExternalId)}/comments`, {
    token: input.token.token_value,
    query: { limit: input.limit, since: input.since },
  });
  const parsed = instagramCommentsResponseSchema.safeParse(response);
  if (!parsed.success) throw new ValidationError(`Invalid Instagram comments response: ${parsed.error.message}`);
  return parsed.data.data.map(mapInstagramComment);
}
