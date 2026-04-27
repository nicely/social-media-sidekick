import type { PageRecord, PlatformKey, TokenRecord } from '../../db/types';

export type PlatformPost = {
  externalId: string;
  url?: string;
  authorExternalId?: string;
  authorName?: string;
  content?: string;
  mediaType?: string;
  publishedAt?: string;
  likeCount?: number;
  commentCount?: number;
  shareCount?: number;
  raw?: unknown;
};

export type PlatformComment = {
  externalId: string;
  parentExternalId?: string;
  authorExternalId?: string;
  authorName?: string;
  message?: string;
  likeCount?: number;
  publishedAt?: string;
  raw?: unknown;
};

export type SearchPostsInput = {
  query: string;
  limit: number;
  since?: string;
  until?: string;
  page?: PageRecord;
  token: TokenRecord;
  apiBaseUrl: string;
};

export type FetchCommentsInput = {
  postExternalId: string;
  limit: number;
  since?: string;
  token: TokenRecord;
  apiBaseUrl: string;
};

export type PlatformAdapter = {
  key: PlatformKey;
  name: string;
  searchPosts(input: SearchPostsInput): Promise<PlatformPost[]>;
  fetchComments(input: FetchCommentsInput): Promise<PlatformComment[]>;
  validateConfig(input: { apiBaseUrl?: string; token?: TokenRecord }): Promise<void>;
};
