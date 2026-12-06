import express, { type ErrorRequestHandler } from 'express';

import type { Db } from './db.js';

export interface AppDeps {
  db: Db;
  now?: () => Date;
}

export function createApp(deps: AppDeps): express.Express {
  const app = express();
  app.locals.now = deps.now ?? (() => new Date());

  app.use(express.json({ limit: '64kb' }));
  app.use(express.static('public'));

  app.get('/api/health', (_req, res) => {
    deps.db.prepare('SELECT 1').get();
    res.json({ ok: true });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint API tidak ditemukan.' },
    });
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({
      error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server.' },
    });
  };
  app.use(errorHandler);

  return app;
}
