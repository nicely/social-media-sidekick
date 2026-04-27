import { describe, expect, it } from 'vitest';
import { mapInstagramComment, mapInstagramPost } from './mapper';

describe('meta instagram mapper', () => {
  it('normalizes posts', () => {
    const post = mapInstagramPost({ id: 'ig-post', shortcode: 'abc123', owner_id: 'owner-1', username: 'creator', caption: 'Hello Instagram', media_type: 'IMAGE', timestamp: '2026-01-01T00:00:00Z', comments_count: 7, like_count: 11 });
    expect(post).toMatchObject({ externalId: 'ig-post', url: 'https://www.instagram.com/p/abc123/', authorExternalId: 'owner-1', authorName: 'creator', content: 'Hello Instagram', mediaType: 'IMAGE', commentCount: 7, likeCount: 11 });
  });

  it('normalizes comments', () => {
    const comment = mapInstagramComment({ id: 'ig-comment', user_id: 'user-1', username: 'viewer', text: 'Great', like_count: 1, timestamp: '2026-01-02T00:00:00Z' });
    expect(comment).toMatchObject({ externalId: 'ig-comment', authorName: 'viewer', message: 'Great', likeCount: 1 });
  });
});
