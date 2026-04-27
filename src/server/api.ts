import express, { type NextFunction, type Request, type Response } from 'express';
import { setupAccount } from '../app/accounts';
import { addPage, importPages, listPages } from '../app/pages';
import { listLatestPosts } from '../app/posts';
import { createAppRuntime, type AppRuntime } from '../app/runtime';
import { addToken, listTokens } from '../app/tokens';
import { CliError } from '../core/errors';
import { assertPlatformKey } from '../db/repositories';
import type { PlatformKey, TokenType } from '../db/types';

type ApiOptions = {
  createRuntime?: () => AppRuntime;
};

export function createApiApp(options: ApiOptions = {}): express.Express {
  const app = express();
  const createRuntime = options.createRuntime ?? (() => createAppRuntime());

  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/tokens', (req, res, next) => withRuntime(createRuntime, res, next, (runtime) => {
    const platform = optionalPlatform(req.query.platform);
    return { tokens: listTokens(runtime.repos, platform) };
  }));

  app.post('/api/tokens', (req, res, next) => withRuntime(createRuntime, res, next, async (runtime) => {
    const body = req.body as Partial<{
      platform: string;
      tokenType: TokenType;
      tokenValue: string;
      pageId: number;
      name: string;
      apiBaseUrl: string;
      expiresAt: string;
      exchangeLongLived: boolean;
      metaAppId: string;
      metaAppSecret: string;
    }>;
    if (!body.platform || !body.tokenType || !body.tokenValue) throw new CliError('platform, tokenType, and tokenValue are required.');
    assertPlatformKey(body.platform);
    const result = await addToken(runtime.repos, runtime.config, {
      platform: body.platform,
      tokenType: body.tokenType,
      tokenValue: body.tokenValue,
      pageId: body.pageId,
      name: body.name,
      apiBaseUrl: body.apiBaseUrl,
      expiresAt: body.expiresAt,
      exchangeLongLived: body.exchangeLongLived,
      metaAppId: body.metaAppId,
      metaAppSecret: body.metaAppSecret,
    });
    return result;
  }));

  app.get('/api/pages', (req, res, next) => withRuntime(createRuntime, res, next, (runtime) => {
    const platform = optionalPlatform(req.query.platform);
    return { pages: listPages(runtime.repos, platform) };
  }));

  app.post('/api/pages', (req, res, next) => withRuntime(createRuntime, res, next, (runtime) => {
    const body = req.body as Partial<{ platform: string; externalId: string; name: string; handle: string; apiBaseUrl: string }>;
    if (!body.platform || !body.externalId || !body.name) throw new CliError('platform, externalId, and name are required.');
    assertPlatformKey(body.platform);
    return { page: addPage(runtime.repos, { platform: body.platform, externalId: body.externalId, name: body.name, handle: body.handle, apiBaseUrl: body.apiBaseUrl }) };
  }));

  app.post('/api/pages/import', (req, res, next) => withRuntime(createRuntime, res, next, async (runtime) => {
    const body = req.body as Partial<{ platform: string; userTokenId: number; tokenValue: string }>;
    const platform = body.platform ?? 'facebook';
    assertPlatformKey(platform);
    return await importPages(runtime.repos, runtime.config, { platform, userTokenId: body.userTokenId, tokenValue: body.tokenValue });
  }));

  app.post('/api/accounts/setup', (req, res, next) => withRuntime(createRuntime, res, next, async (runtime) => {
    const body = req.body as Partial<{ tokenValue: string }>;
    if (!body.tokenValue) throw new CliError('tokenValue is required.');
    return await setupAccount(runtime.repos, runtime.config, { tokenValue: body.tokenValue });
  }));

  app.get('/api/pages/:id/posts', (req, res, next) => withRuntime(createRuntime, res, next, async (runtime) => {
    const platform = optionalPlatform(req.query.platform) ?? 'facebook';
    const pageId = parsePositiveInteger(req.params.id, 'page id');
    const limit = parsePositiveInteger(req.query.limit, 'limit', 25);
    const save = req.query.save === undefined ? true : req.query.save !== 'false';
    return { posts: await listLatestPosts(runtime.repos, runtime.config, { platform, pageId, limit, save }) };
  }));

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    void next;
    if (error instanceof CliError) {
      res.status(error.name === 'NotFoundError' ? 404 : 400).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: error instanceof Error ? error.message : String(error) });
  });

  return app;
}

function withRuntime<T>(createRuntime: () => AppRuntime, res: Response, next: NextFunction, action: (runtime: AppRuntime) => T | Promise<T>): void {
  const runtime = createRuntime();
  Promise.resolve(action(runtime))
    .then((result) => res.json(result))
    .catch(next)
    .finally(() => runtime.close());
}

function optionalPlatform(value: unknown): PlatformKey | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') throw new CliError('platform must be a string.');
  assertPlatformKey(value);
  return value;
}

function parsePositiveInteger(value: unknown, name: string, defaultValue?: number): number {
  if (value === undefined) {
    if (defaultValue !== undefined) return defaultValue;
    throw new CliError(`${name} is required.`);
  }
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) throw new CliError(`${name} must be a positive integer.`);
  return parsed;
}
