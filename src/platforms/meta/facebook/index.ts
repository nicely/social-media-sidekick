import { ValidationError } from '../../../core/errors';
import type { PlatformAdapter } from '../../shared/types';
import { fetchFacebookComments, searchFacebookPosts } from './client';

export const facebookAdapter: PlatformAdapter = {
  key: 'facebook',
  name: 'Facebook',
  searchPosts: searchFacebookPosts,
  fetchComments: fetchFacebookComments,
  async validateConfig(input) {
    if (!input.apiBaseUrl) throw new ValidationError('Facebook API base URL is required.');
    if (!input.token) throw new ValidationError('Facebook token is required.');
  },
};
