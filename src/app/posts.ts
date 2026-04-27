import type { AppConfig } from '../core/config';
import type { Repositories } from '../db/repositories';
import type { PostRecord } from '../db/types';
import { listLatestPagePosts } from '../platforms/meta/services/latestPosts';
import { searchPosts } from '../platforms/meta/services/search';

export function listLatestPosts(
  repos: Repositories,
  config: AppConfig,
  input: { platform: string; pageId: number; limit: number; save: boolean },
): Promise<PostRecord[]> {
  return listLatestPagePosts(repos, config, input);
}

export function searchPlatformPosts(
  repos: Repositories,
  config: AppConfig,
  input: {
    platform: string;
    query: string;
    limit: number;
    since?: string;
    until?: string;
    pageId?: number;
    pageExternalId?: string;
    apiBaseUrl?: string;
    save: boolean;
  },
): Promise<PostRecord[]> {
  return searchPosts(repos, config, input);
}
