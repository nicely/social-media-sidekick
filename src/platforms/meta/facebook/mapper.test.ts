import { describe, expect, it } from 'vitest';
import { mapFacebookComment, mapFacebookPost } from './mapper';

describe('meta facebook mapper', () => {
  it('normalizes posts', () => {
    const post = mapFacebookPost({ id: 'fb-post', permalink_url: 'https://facebook.example/post', from: { id: 'author-1', name: 'Author' }, message: 'Hello Facebook', created_time: '2026-01-01T00:00:00Z', comments: { summary: { total_count: 3 } }, likes: { summary: { total_count: 5 } } });
    expect(post).toMatchObject({ externalId: 'fb-post', url: 'https://facebook.example/post', authorExternalId: 'author-1', authorName: 'Author', content: 'Hello Facebook', commentCount: 3, likeCount: 5 });
  });

  it('normalizes comments', () => {
    const comment = mapFacebookComment({ id: 'fb-comment', from: { id: 'user-1', name: 'User' }, message: 'Nice', like_count: 2, created_time: '2026-01-02T00:00:00Z' });
    expect(comment).toMatchObject({ externalId: 'fb-comment', authorName: 'User', message: 'Nice', likeCount: 2 });
  });
});
