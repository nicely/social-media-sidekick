import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createAppRuntime } from '../app/runtime';
import { createApiApp } from './api';

const tempDirs: string[] = [];

afterEach(() => {
  for (const dir of tempDirs.splice(0)) fs.rmSync(dir, { recursive: true, force: true });
});

describe('api app', () => {
  it('reports health', async () => {
    const app = createApiApp({ createRuntime: () => createRuntime() });

    await request(app).get('/api/health').expect(200, { ok: true });
  });

  it('lists saved pages through the shared repositories', async () => {
    const runtime = createRuntime();
    const platform = runtime.repos.platforms.requireByKey('facebook');
    runtime.repos.pages.add({ platformId: platform.id, externalId: 'page-1', name: 'Example Page' });
    runtime.close();
    const app = createApiApp({ createRuntime: () => createAppRuntime(path.dirname(path.dirname(runtime.config.dbPath))) });

    const response = await request(app).get('/api/pages?platform=facebook').expect(200);

    expect(response.body.pages).toHaveLength(1);
    expect(response.body.pages[0]).toMatchObject({ external_id: 'page-1', name: 'Example Page' });
  });
});

function createRuntime() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'social-media-sidekick-api-test-'));
  tempDirs.push(dir);
  return createAppRuntime(dir);
}
