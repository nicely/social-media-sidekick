import Database from 'better-sqlite3';
import { ensureRuntimeDirectories, type AppConfig } from '../core/config';
import { migrate } from './schema';

export function openDatabase(config: AppConfig): Database.Database {
  ensureRuntimeDirectories(config);
  const db = new Database(config.dbPath);
  db.pragma('foreign_keys = ON');
  return db;
}

export function openMigratedDatabase(config: AppConfig): Database.Database {
  const db = openDatabase(config);
  migrate(db);
  return db;
}
