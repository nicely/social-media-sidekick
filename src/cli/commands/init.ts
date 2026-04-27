import type { Command } from 'commander';
import { ensureRuntimeDirectories, loadConfig } from '../../core/config';
import { openDatabase } from '../../db/connection';
import { migrate } from '../../db/schema';

export function registerInitCommand(program: Command): void {
  program.command('init').description('Initialize local directories and SQLite database.').action(() => {
    const config = loadConfig();
    ensureRuntimeDirectories(config);
    const db = openDatabase(config);
    try { migrate(db); console.log(`Initialized database at ${config.dbPath}`); } finally { db.close(); }
  });
}
