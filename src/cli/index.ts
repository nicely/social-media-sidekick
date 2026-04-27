#!/usr/bin/env node
import { Command } from 'commander';
import { CliError } from '../core/errors';
import { registerCommentCommands } from './commands/comments';
import { registerDbCommands } from './commands/db';
import { registerInitCommand } from './commands/init';
import { registerPageCommands } from './commands/page';
import { registerPlatformCommands } from './commands/platform';
import { registerSearchCommands } from './commands/search';
import { registerTokenCommands } from './commands/token';
import { registerWebCommand } from './commands/web';

export function buildProgram(): Command {
  const program = new Command();
  program.name('social-sidekick').description('Manage social media tokens, pages, posts, and comments.').version('0.1.0');
  registerInitCommand(program);
  registerPlatformCommands(program);
  registerPageCommands(program);
  registerTokenCommands(program);
  registerSearchCommands(program);
  registerCommentCommands(program);
  registerDbCommands(program);
  registerWebCommand(program);
  return program;
}

async function main(): Promise<void> {
  if (process.argv.length <= 2) {
    buildProgram().help();
    return;
  }

  await buildProgram().parseAsync(process.argv);
}

main().catch((error: unknown) => {
  if (error instanceof CliError) { console.error(error.message); process.exit(error.exitCode); }
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
