import type { Command } from 'commander';
import { searchPlatformPosts } from '../../app/posts';
import { createCliApp } from '../app';
import { parseLimit, parseOptionalNumber } from '../options';
import { printPosts } from '../output';

export function registerSearchCommands(program: Command): void {
  const search = program.command('search').description('Search social media data.');
  search.command('posts').requiredOption('-p, --platform <platform>', 'Platform key: facebook or instagram').requiredOption('-q, --query <query>', 'Post search query').option('--page-id <id>', 'Local page ID').option('--page-external-id <externalId>', 'Platform page/account external ID').option('--since <isoDate>', 'Filter posts since timestamp/date').option('--until <isoDate>', 'Filter posts until timestamp/date').option('-l, --limit <limit>', 'Maximum posts to fetch', '25').option('--api-base-url <url>', 'Custom API base URL override').option('--no-save', 'Do not save normalized posts into SQLite').description('Search posts through a platform custom API.').action(async (options) => {
    const app = createCliApp();
    try { const posts = await searchPlatformPosts(app.repos, app.config, { platform: options.platform, query: options.query, pageId: parseOptionalNumber(options.pageId, 'page-id'), pageExternalId: options.pageExternalId, since: options.since, until: options.until, limit: parseLimit(options.limit, 25), apiBaseUrl: options.apiBaseUrl, save: options.save }); printPosts(posts); console.log(`${options.save ? 'Saved' : 'Found'} ${posts.length} post(s).`); } finally { app.close(); }
  });
}
