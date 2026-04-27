import { z } from 'zod';

export const facebookPostSchema = z.object({
  id: z.string(),
  url: z.string().optional().nullable(),
  permalink_url: z.string().optional().nullable(),
  author_id: z.string().optional().nullable(),
  author_name: z.string().optional().nullable(),
  from: z.object({ id: z.string().optional(), name: z.string().optional() }).optional().nullable(),
  message: z.string().optional().nullable(),
  caption: z.string().optional().nullable(),
  media_type: z.string().optional().nullable(),
  created_time: z.string().optional().nullable(),
  published_at: z.string().optional().nullable(),
  like_count: z.number().optional().nullable(),
  likes: z.object({ summary: z.object({ total_count: z.number().optional() }).optional() }).optional().nullable(),
  comment_count: z.number().optional().nullable(),
  comments: z.object({ summary: z.object({ total_count: z.number().optional() }).optional() }).optional().nullable(),
  share_count: z.number().optional().nullable(),
  shares: z.object({ count: z.number().optional() }).optional().nullable(),
}).passthrough();

export const facebookCommentSchema = z.object({
  id: z.string(),
  parent_id: z.string().optional().nullable(),
  author_id: z.string().optional().nullable(),
  author_name: z.string().optional().nullable(),
  from: z.object({ id: z.string().optional(), name: z.string().optional() }).optional().nullable(),
  message: z.string().optional().nullable(),
  like_count: z.number().optional().nullable(),
  created_time: z.string().optional().nullable(),
  published_at: z.string().optional().nullable(),
}).passthrough();

export const facebookPostSearchResponseSchema = z.object({ data: z.array(facebookPostSchema), paging: z.unknown().optional() }).passthrough();
export const facebookCommentsResponseSchema = z.object({ data: z.array(facebookCommentSchema), paging: z.unknown().optional() }).passthrough();
export type FacebookPost = z.infer<typeof facebookPostSchema>;
export type FacebookComment = z.infer<typeof facebookCommentSchema>;
