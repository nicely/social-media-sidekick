import type { Command } from 'commander';
import { fetchComments } from '../../platforms/meta/services/comments';
import { exportComments } from '../../platforms/meta/services/exportComments';
import { createCliApp } from '../app';
import { parseLimit, parseOptionalNumber } from '../options';

export function registerCommentCommands(program: Command): void {
  const comments = program.command('comments').description('Fetch and export comments.');
  comments.command('fetch').requiredOption('-p, --platform <platform>', 'Platform key: facebook or instagram').option('--post-id <externalId>', 'Saved post external ID').option('--page-id <id>', 'Local page ID').option('--page-external-id <externalId>', 'Platform page/account external ID').option('--since <isoDate>', 'Fetch comments since timestamp/date').option('-l, --limit <limit>', 'Maximum comments per post', '100').option('--api-base-url <url>', 'Custom API base URL override').description('Fetch comments for saved posts through a platform custom API.').action(async (options) => {
    const app = createCliApp();
    try { const saved = await fetchComments(app.repos, app.config, { platform: options.platform, postId: options.postId, pageId: parseOptionalNumber(options.pageId, 'page-id'), pageExternalId: options.pageExternalId, since: options.since, limit: parseLimit(options.limit, 100), apiBaseUrl: options.apiBaseUrl }); console.log(`Saved ${saved.length} comment(s).`); } finally { app.close(); }
  });
  comments.command('export').requiredOption('-p, --platform <platform>', 'Platform key: facebook or instagram').option('--post-id <externalId>', 'Saved post external ID').option('--page-id <id>', 'Local page ID').option('--page-external-id <externalId>', 'Platform page/account external ID').option('--since <isoDate>', 'Export comments since timestamp/date').option('--until <isoDate>', 'Export comments until timestamp/date').option('-o, --output <path>', 'CSV output path').description('Export saved comments to CSV.').action(async (options) => {
    const app = createCliApp();
    try { const result = await exportComments(app.repos, app.config, { platform: options.platform, postId: options.postId, pageId: parseOptionalNumber(options.pageId, 'page-id'), pageExternalId: options.pageExternalId, since: options.since, until: options.until, output: options.output }); console.log(`Exported ${result.rowCount} comment(s) to ${result.path}.`); } finally { app.close(); }
  });
}
