import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { createApiApp } from './api';

export type StartWebServerOptions = {
  host?: string;
  port?: number;
  openBrowser?: boolean;
  devUi?: boolean;
};

export type StartedWebServer = {
  server: http.Server;
  url: string;
  close(): Promise<void>;
};

export async function startWebServer(options: StartWebServerOptions = {}): Promise<StartedWebServer> {
  const host = options.host ?? '127.0.0.1';
  const port = options.port ?? 4321;
  const app = createApiApp();
  await attachWebUi(app, options.devUi ?? shouldUseDevUi());

  const server = await new Promise<http.Server>((resolve) => {
    const listener = app.listen(port, host, () => resolve(listener));
  });
  const address = server.address();
  const actualPort = typeof address === 'object' && address ? address.port : port;
  const url = `http://${host}:${actualPort}`;

  if (options.openBrowser !== false) {
    const { default: open } = await import('open');
    await open(url);
  }

  return {
    server,
    url,
    close: () => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())),
  };
}

async function attachWebUi(app: express.Express, devUi: boolean): Promise<void> {
  const webRoot = path.join(process.cwd(), 'web');
  const staticRoot = path.join(process.cwd(), 'dist-web');

  if (devUi && fs.existsSync(path.join(webRoot, 'index.html'))) {
    const vite = await import('vite');
    const viteServer = await vite.createServer({
      configFile: path.join(process.cwd(), 'vite.config.ts'),
      root: webRoot,
      appType: 'spa',
      server: { middlewareMode: true },
    });
    app.use(viteServer.middlewares);
    return;
  }

  if (fs.existsSync(path.join(staticRoot, 'index.html'))) {
    app.use(express.static(staticRoot));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(staticRoot, 'index.html'));
    });
    return;
  }

  app.get('/', (_req, res) => {
    res.type('html').send('<h1>Social Media Sidekick Web</h1><p>Build the web UI with <code>npm run build:web</code>, or run with <code>--dev-ui</code>.</p>');
  });
}

function shouldUseDevUi(): boolean {
  return process.env.NODE_ENV !== 'production' && !fs.existsSync(path.join(process.cwd(), 'dist-web', 'index.html'));
}
