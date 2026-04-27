import { z } from 'zod';

export const instagramPostSchema = z.object({
  id: z.string(),
  shortcode: z.string().optional().nullable(),
  permalink: z.string().optional().nullable(),
  url: z.string().optional().nullable(),
  owner_id: z.string().optional().nullable(),
  username: z.string().optional().nullable(),
  author_name: z.string().optional().nullable(),
  caption: z.string().optional().nullable(),
  text: z.string().optional().nullable(),
  media_type: z.string().optional().nullable(),
  timestamp: z.string().optional().nullable(),
  published_at: z.string().optional().nullable(),
  like_count: z.number().optional().nullable(),
  comments_count: z.number().optional().nullable(),
  comment_count: z.number().optional().nullable(),
}).passthrough();

export const instagramCommentSchema = z.object({
  id: z.string(),
  parent_id: z.string().optional().nullable(),
  user_id: z.string().optional().nullable(),
  username: z.string().optional().nullable(),
  author_name: z.string().optional().nullable(),
  text: z.string().optional().nullable(),
  message: z.string().optional().nullable(),
  like_count: z.number().optional().nullable(),
  timestamp: z.string().optional().nullable(),
  published_at: z.string().optional().nullable(),
}).passthrough();

export const instagramPostSearchResponseSchema = z.object({ data: z.array(instagramPostSchema), paging: z.unknown().optional() }).passthrough();
export const instagramCommentsResponseSchema = z.object({ data: z.array(instagramCommentSchema), paging: z.unknown().optional() }).passthrough();
export type InstagramPost = z.infer<typeof instagramPostSchema>;
export type InstagramComment = z.infer<typeof instagramCommentSchema>;
