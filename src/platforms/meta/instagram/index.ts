import { ValidationError } from '../../../core/errors';
import type { PlatformAdapter } from '../../shared/types';
import { fetchInstagramComments, searchInstagramPosts } from './client';

export const instagramAdapter: PlatformAdapter = {
  key: 'instagram',
  name: 'Instagram',
  searchPosts: searchInstagramPosts,
  fetchComments: fetchInstagramComments,
  async validateConfig(input) {
    if (!input.apiBaseUrl) throw new ValidationError('Instagram API base URL is required.');
    if (!input.token) throw new ValidationError('Instagram token is required.');
  },
};
