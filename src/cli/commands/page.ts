import type { Command } from 'commander';
import { addPage, importPages, listPages } from '../../app/pages';
import { listLatestPosts } from '../../app/posts';
import { assertPlatformKey } from '../../db/repositories';
import { createCliApp } from '../app';
import { parseLimit, parseOptionalNumber } from '../options';
import { printPages, printPosts } from '../output';

export function registerPageCommands(program: Command): void {
  const page = program.command('page').description('Manage tracked pages/accounts.');
  page.command('add').requiredOption('-p, --platform <platform>', 'Platform key: facebook or instagram').requiredOption('--external-id <externalId>', 'Platform page/account external ID').requiredOption('-n, --name <name>', 'Display name').option('--handle <handle>', 'Page/account handle').option('--api-base-url <url>', 'Custom API base URL override for this page').description('Add or update a tracked page/account.').action((options) => {
    assertPlatformKey(options.platform); const app = createCliApp();
    try { const saved = addPage(app.repos, { platform: options.platform, externalId: options.externalId, name: options.name, handle: options.handle, apiBaseUrl: options.apiBaseUrl }); console.log(`Saved page ${saved.name} (${saved.external_id}) with id ${saved.id}.`); } finally { app.close(); }
  });
  page.command('list').option('-p, --platform <platform>', 'Filter by platform key').description('List tracked pages/accounts.').action((options) => {
    const app = createCliApp();
    try { if (options.platform) assertPlatformKey(options.platform); printPages(listPages(app.repos, options.platform)); } finally { app.close(); }
  });
  page.command('import')
    .requiredOption('-p, --platform <platform>', 'Platform key. Currently only facebook supports import.')
    .option('--user-token-id <id>', 'Saved user token ID to call Meta with. Defaults to latest saved platform user token.')
    .option('--token <token>', 'Optional raw user token to save first. If omitted, a saved user token from SQLite is used.')
    .description('Import managed Facebook pages using a saved user token and save returned page tokens.')
    .action(async (options) => {
      assertPlatformKey(options.platform);
      const app = createCliApp();
      try {
        const result = await importPages(app.repos, app.config, {
          platform: options.platform,
          userTokenId: parseOptionalNumber(options.userTokenId, 'user-token-id'),
          tokenValue: options.token,
        });
        printPages(result.pages);
        if (result.savedUserToken) console.error(`Saved Facebook user token "${result.userToken.name}" with id ${result.userToken.id}.`);
        console.log(`Imported ${result.pages.length} page(s) and saved ${result.tokenCount} page token(s).`);
      } finally {
        app.close();
      }
    });
  page.command('posts')
    .requiredOption('-p, --platform <platform>', 'Platform key. Currently only facebook supports latest posts.')
    .requiredOption('--page-id <id>', 'Local saved page ID')
    .option('-l, --limit <limit>', 'Maximum recent posts to fetch', '25')
    .option('--no-save', 'Do not save normalized posts into SQLite')
    .description('List latest posts for a saved page without a search query.')
    .action(async (options) => {
      assertPlatformKey(options.platform);
      const app = createCliApp();
      try {
        const posts = await listLatestPosts(app.repos, app.config, {
          platform: options.platform,
          pageId: parseOptionalNumber(options.pageId, 'page-id')!,
          limit: parseLimit(options.limit, 25),
          save: options.save,
        });
        printPosts(posts);
        console.log(`${options.save ? 'Saved' : 'Found'} ${posts.length} recent post(s).`);
      } finally {
        app.close();
      }
    });
}
