import type { Command } from 'commander';
import { createCliApp } from '../app';
import { printPlatforms } from '../output';

export function registerPlatformCommands(program: Command): void {
  const platform = program.command('platform').description('Manage supported platforms.');
  platform.command('list').description('List supported platforms.').action(() => {
    const app = createCliApp();
    try { printPlatforms(app.repos.platforms.list()); } finally { app.close(); }
  });
}
