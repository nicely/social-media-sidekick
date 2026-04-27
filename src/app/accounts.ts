import type { AppConfig } from '../core/config';
import { ValidationError } from '../core/errors';
import type { Repositories } from '../db/repositories';
import { importPages, type ImportedPagesResult } from './pages';

export type SetupAccountResult = ImportedPagesResult & {
  platform: 'facebook';
};

export async function setupAccount(repos: Repositories, config: AppConfig, input: { tokenValue: string }): Promise<SetupAccountResult> {
  if (!input.tokenValue.trim()) throw new ValidationError('Token is required.');

  // Meta/Facebook is the first supported account setup path. Keep this behind
  // one service so Instagram and TikTok detection can be added without UI changes.
  const result = await importPages(repos, config, { platform: 'facebook', tokenValue: input.tokenValue.trim() });
  return { ...result, platform: 'facebook' };
}
