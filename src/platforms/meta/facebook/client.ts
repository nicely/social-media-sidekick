import { ValidationError } from '../../../core/errors';
import { getJson } from '../../shared/http';
import type { FetchCommentsInput, PlatformComment, PlatformPost, SearchPostsInput } from '../../shared/types';
import { mapFacebookComment, mapFacebookPost } from './mapper';
import { facebookCommentsResponseSchema, facebookPostSearchResponseSchema } from './schemas';

export async function searchFacebookPosts(input: SearchPostsInput): Promise<PlatformPost[]> {
  const response = await getJson<unknown>(input.apiBaseUrl, 'facebook/posts/search', {
    token: input.token.token_value,
    query: { q: input.query, query: input.query, limit: input.limit, since: input.since, until: input.until, pageId: input.page?.external_id },
  });
  const parsed = facebookPostSearchResponseSchema.safeParse(response);
  if (!parsed.success) throw new ValidationError(`Invalid Facebook post search response: ${parsed.error.message}`);
  return parsed.data.data.map(mapFacebookPost);
}

export async function fetchFacebookComments(input: FetchCommentsInput): Promise<PlatformComment[]> {
  const response = await getJson<unknown>(input.apiBaseUrl, `facebook/posts/${encodeURIComponent(input.postExternalId)}/comments`, {
    token: input.token.token_value,
    query: { limit: input.limit, since: input.since },
  });
  const parsed = facebookCommentsResponseSchema.safeParse(response);
  if (!parsed.success) throw new ValidationError(`Invalid Facebook comments response: ${parsed.error.message}`);
  return parsed.data.data.map(mapFacebookComment);
}
