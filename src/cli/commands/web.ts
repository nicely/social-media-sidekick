import type { Command } from 'commander';
import { startWebServer } from '../../server/web';

export function registerWebCommand(program: Command): void {
  program.command('web')
    .description('Start the local web UI and API server.')
    .option('-p, --port <port>', 'Port to listen on', '4321')
    .option('--host <host>', 'Host to bind', '127.0.0.1')
    .option('--no-open', 'Do not open the browser automatically')
    .option('--dev-ui', 'Serve the Vue UI through Vite middleware')
    .action(async (options) => {
      const port = Number(options.port);
      if (!Number.isInteger(port) || port <= 0) throw new Error('port must be a positive integer.');
      const started = await startWebServer({ host: options.host, port, openBrowser: options.open, devUi: options.devUi });
      console.log(`Web UI running at ${started.url}`);
    });
}
