import type { Command } from 'commander';
import { loadConfig } from '../../core/config';
import { openDatabase } from '../../db/connection';
import { migrate } from '../../db/schema';

export function registerDbCommands(program: Command): void {
  const dbCommand = program.command('db').description('Database utilities.');
  dbCommand.command('migrate').description('Run pending SQLite migrations.').action(() => {
    const config = loadConfig(); const db = openDatabase(config);
    try { migrate(db); console.log(`Migrations complete for ${config.dbPath}.`); } finally { db.close(); }
  });
  dbCommand.command('status').description('Show database status and row counts.').action(() => {
    const config = loadConfig(); const db = openDatabase(config);
    try { migrate(db); const tables = ['platforms', 'pages', 'tokens', 'posts', 'comments']; const counts = Object.fromEntries(tables.map((table) => [table, (db.prepare(`SELECT COUNT(*) AS count FROM ${table}`).get() as { count: number }).count])); console.log(`Database: ${config.dbPath}`); console.table(counts); } finally { db.close(); }
  });
}
