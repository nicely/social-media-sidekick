import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import type { Command } from 'commander';
import { addToken, listTokens } from '../../app/tokens';
import { ValidationError } from '../../core/errors';
import { assertPlatformKey } from '../../db/repositories';
import type { TokenType } from '../../db/types';
import { createCliApp } from '../app';
import { parseOptionalNumber } from '../options';
import { printTokens } from '../output';

async function readTokenValue(provided?: string): Promise<string> {
  if (provided) return provided;
  if (process.env.SOCIAL_SIDEKICK_TOKEN) return process.env.SOCIAL_SIDEKICK_TOKEN;
  const rl = readline.createInterface({ input, output });
  try { return await rl.question('Token/API key: '); } finally { rl.close(); }
}

export function registerTokenCommands(program: Command): void {
  const token = program.command('token').description('Manage custom API tokens.');
  token.command('add')
    .requiredOption('-p, --platform <platform>', 'Platform key: facebook or instagram')
    .requiredOption('-t, --type <type>', 'Token type: page or user')
    .option('-n, --name <name>', 'Token display name. If omitted, the CLI asks Meta to identify the token.')
    .option('--page-id <id>', 'Optional local page ID for page tokens')
    .option('--token <token>', 'Token/API key value. If omitted, SOCIAL_SIDEKICK_TOKEN or prompt is used.')
    .option('--api-base-url <url>', 'Custom API base URL override for this token')
    .option('--expires-at <isoDate>', 'Optional token expiration timestamp')
    .option('--no-exchange-long-lived', 'Store the token as provided without attempting Meta long-lived token exchange.')
    .option('--meta-app-id <id>', 'Meta app ID for Facebook token exchange. Defaults to SOCIAL_SIDEKICK_META_APP_ID.')
    .option('--meta-app-secret <secret>', 'Meta app secret for token exchange. Defaults to SOCIAL_SIDEKICK_META_APP_SECRET.')
    .description('Add a custom API token. Raw token values are never printed.')
    .action(async (options) => {
      assertPlatformKey(options.platform);
      if (!['page', 'user'].includes(options.type)) throw new ValidationError('Token type must be either page or user.');

      const app = createCliApp();
      try {
        const pageId = parseOptionalNumber(options.pageId, 'page-id');
        const result = await addToken(app.repos, app.config, {
          platform: options.platform,
          tokenType: options.type as TokenType,
          tokenValue: await readTokenValue(options.token),
          pageId,
          name: options.name,
          apiBaseUrl: options.apiBaseUrl,
          expiresAt: options.expiresAt,
          exchangeLongLived: options.exchangeLongLived,
          metaAppId: options.metaAppId,
          metaAppSecret: options.metaAppSecret,
        });
        console.error(result.message);
        console.log(`Saved ${result.token.token_type} token "${result.token.name}" with id ${result.token.id}.`);
      } finally {
        app.close();
      }
    });
  token.command('list').option('-p, --platform <platform>', 'Filter by platform key').description('List token metadata without raw token values.').action((options) => {
    const app = createCliApp();
    try {
      if (options.platform) assertPlatformKey(options.platform);
      printTokens(listTokens(app.repos, options.platform));
    } finally { app.close(); }
  });
}
