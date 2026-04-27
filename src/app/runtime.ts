import type Database from 'better-sqlite3';
import { loadConfig, type AppConfig } from '../core/config';
import { openMigratedDatabase } from '../db/connection';
import { createRepositories, type Repositories } from '../db/repositories';

export type AppRuntime = {
  config: AppConfig;
  db: Database.Database;
  repos: Repositories;
  close(): void;
};

export function createAppRuntime(cwd = process.cwd()): AppRuntime {
  const config = loadConfig(cwd);
  const db = openMigratedDatabase(config);
  return { config, db, repos: createRepositories(db), close: () => db.close() };
}
