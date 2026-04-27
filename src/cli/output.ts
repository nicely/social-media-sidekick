import { truncate } from '../core/format';
import type { PageRecord, PlatformRecord, PostRecord, TokenRecord } from '../db/types';

export function printPlatforms(platforms: PlatformRecord[]): void {
  console.table(platforms.map((platform) => ({ key: platform.key, name: platform.name, enabled: Boolean(platform.enabled) })));
}
export function printPages(pages: PageRecord[]): void {
  console.table(pages.map((page) => ({ id: page.id, platform_id: page.platform_id, external_id: page.external_id, name: page.name, handle: page.handle ?? '' })));
}
export function printTokens(tokens: TokenRecord[]): void {
  console.table(tokens.map((token) => ({ id: token.id, platform_id: token.platform_id, page_id: token.page_id ?? '', type: token.token_type, name: token.name, expires_at: token.expires_at ?? '' })));
}
export function printPosts(posts: PostRecord[]): void {
  console.table(posts.map((post) => ({ id: post.id, external_id: post.external_id, published_at: post.published_at ?? '', author: post.author_name ?? '', comments: post.comment_count ?? '', content: truncate(post.content, 90) })));
}
