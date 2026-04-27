import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ quiet: true });

const configFileSchema = z.object({
  dbPath: z.string().optional(),
  defaultApiBaseUrl: z.string().optional(),
  facebookApiBaseUrl: z.string().optional(),
  instagramApiBaseUrl: z.string().optional(),
  metaAppId: z.string().optional(),
  metaAppSecret: z.string().optional(),
  facebookGraphApiBaseUrl: z.string().optional(),
  instagramGraphApiBaseUrl: z.string().optional(),
}).partial();

export type AppConfig = {
  cwd: string;
  dbPath: string;
  outputsDir: string;
  defaultApiBaseUrl?: string;
  platformApiBaseUrls: Partial<Record<'facebook' | 'instagram', string>>;
  metaAppId?: string;
  metaAppSecret?: string;
  facebookGraphApiBaseUrl: string;
  instagramGraphApiBaseUrl: string;
};

function readConfigFile(cwd: string): z.infer<typeof configFileSchema> {
  const filePath = path.join(cwd, '.social-media-sidekick.json');
  if (!fs.existsSync(filePath)) return {};
  return configFileSchema.parse(JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown);
}

export function loadConfig(cwd = process.cwd()): AppConfig {
  const fileConfig = readConfigFile(cwd);
  const dbPath = envValue('DB_PATH') ?? fileConfig.dbPath ?? path.join(cwd, 'data', 'social-media-sidekick.sqlite');
  return {
    cwd,
    dbPath,
    outputsDir: path.join(cwd, 'outputs'),
    defaultApiBaseUrl: envValue('DEFAULT_API_BASE_URL') ?? fileConfig.defaultApiBaseUrl,
    platformApiBaseUrls: {
      facebook: envValue('FACEBOOK_API_BASE_URL') ?? fileConfig.facebookApiBaseUrl,
      instagram: envValue('INSTAGRAM_API_BASE_URL') ?? fileConfig.instagramApiBaseUrl,
    },
    metaAppId: envValue('META_APP_ID') ?? fileConfig.metaAppId,
    metaAppSecret: envValue('META_APP_SECRET') ?? fileConfig.metaAppSecret,
    facebookGraphApiBaseUrl: envValue('FACEBOOK_GRAPH_API_BASE_URL') ?? fileConfig.facebookGraphApiBaseUrl ?? 'https://graph.facebook.com/v20.0/',
    instagramGraphApiBaseUrl: envValue('INSTAGRAM_GRAPH_API_BASE_URL') ?? fileConfig.instagramGraphApiBaseUrl ?? 'https://graph.instagram.com/',
  };
}

function envValue(name: string): string | undefined {
  return process.env[`SOCIAL_SIDEKICK_${name}`];
}

export function ensureRuntimeDirectories(config: AppConfig): void {
  fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
  fs.mkdirSync(config.outputsDir, { recursive: true });
}
