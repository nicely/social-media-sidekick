import type { PlatformComment, PlatformPost } from '../../shared/types';
import type { FacebookComment, FacebookPost } from './schemas';

export function mapFacebookPost(post: FacebookPost): PlatformPost {
  return {
    externalId: post.id,
    url: post.url ?? post.permalink_url ?? undefined,
    authorExternalId: post.author_id ?? post.from?.id ?? undefined,
    authorName: post.author_name ?? post.from?.name ?? undefined,
    content: post.message ?? post.caption ?? undefined,
    mediaType: post.media_type ?? undefined,
    publishedAt: post.published_at ?? post.created_time ?? undefined,
    likeCount: post.like_count ?? post.likes?.summary?.total_count,
    commentCount: post.comment_count ?? post.comments?.summary?.total_count,
    shareCount: post.share_count ?? post.shares?.count,
    raw: post,
  };
}

export function mapFacebookComment(comment: FacebookComment): PlatformComment {
  return {
    externalId: comment.id,
    parentExternalId: comment.parent_id ?? undefined,
    authorExternalId: comment.author_id ?? comment.from?.id ?? undefined,
    authorName: comment.author_name ?? comment.from?.name ?? undefined,
    message: comment.message ?? undefined,
    likeCount: comment.like_count ?? undefined,
    publishedAt: comment.published_at ?? comment.created_time ?? undefined,
    raw: comment,
  };
}
