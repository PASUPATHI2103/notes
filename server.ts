import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createApp, registerErrorHandler } from './server/app.ts';
import { connectDatabase, disconnectDatabase } from './server/db.ts';

const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

function resolveDistDir(): string {
  const candidates = [
    path.resolve(import.meta.dirname, 'dist'),
    path.resolve(process.cwd(), 'dist'),
  ];
  for (const dir of candidates) {
    if (fs.existsSync(path.join(dir, 'index.html'))) {
      return dir;
    }
  }
  return candidates[0];
}

async function startServer() {
  await connectDatabase();
  const app = createApp();

  const runningUnderTsx = process.execArgv.some((arg) => arg.includes('tsx'));
  const isDev =
    process.env.NODE_ENV !== 'production' &&
    (runningUnderTsx || process.env.npm_lifecycle_event === 'dev');
  const isProduction = !isDev;

  if (isProduction) {
    let distDir = resolveDistDir();
    let indexFile = path.join(distDir, 'index.html');

    if (!fs.existsSync(indexFile)) {
      const { build } = await import('vite');
      await build();
      distDir = resolveDistDir();
      indexFile = path.join(distDir, 'index.html');
    }

    app.use(express.static(distDir, { index: 'index.html' }));

    app.get('/', (_req, res) => {
      res.sendFile(indexFile);
    });

    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        next();
        return;
      }
      res.sendFile(indexFile);
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  registerErrorHandler(app);

  const server = app.listen(PORT, HOST, () => {
    console.log(`NoteNest server running at http://${HOST}:${PORT} (${isProduction ? 'production' : 'development'})`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start NoteNest server:', err);
  process.exit(1);
});
