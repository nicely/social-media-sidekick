import type { PlatformComment, PlatformPost } from '../../shared/types';
import type { InstagramComment, InstagramPost } from './schemas';

export function mapInstagramPost(post: InstagramPost): PlatformPost {
  const permalink = post.permalink ?? (post.shortcode ? `https://www.instagram.com/p/${post.shortcode}/` : undefined);
  return {
    externalId: post.id,
    url: post.url ?? permalink ?? undefined,
    authorExternalId: post.owner_id ?? undefined,
    authorName: post.author_name ?? post.username ?? undefined,
    content: post.caption ?? post.text ?? undefined,
    mediaType: post.media_type ?? undefined,
    publishedAt: post.published_at ?? post.timestamp ?? undefined,
    likeCount: post.like_count ?? undefined,
    commentCount: post.comment_count ?? post.comments_count ?? undefined,
    raw: post,
  };
}

export function mapInstagramComment(comment: InstagramComment): PlatformComment {
  return {
    externalId: comment.id,
    parentExternalId: comment.parent_id ?? undefined,
    authorExternalId: comment.user_id ?? undefined,
    authorName: comment.author_name ?? comment.username ?? undefined,
    message: comment.message ?? comment.text ?? undefined,
    likeCount: comment.like_count ?? undefined,
    publishedAt: comment.published_at ?? comment.timestamp ?? undefined,
    raw: comment,
  };
}
