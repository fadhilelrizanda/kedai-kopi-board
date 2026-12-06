import express, { type ErrorRequestHandler } from 'express';

import type { Db } from './db.js';
import { listMenu } from './menu.js';

export interface AppDeps {
  db: Db;
  now?: () => Date;
}

function clientErrorStatus(err: unknown): number | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const { status, statusCode } = err as { status?: unknown; statusCode?: unknown };
  const candidate = typeof status === 'number' ? status : statusCode;
  if (typeof candidate !== 'number' || !Number.isInteger(candidate)) return undefined;
  return candidate >= 400 && candidate < 500 ? candidate : undefined;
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

  app.get('/api/menu', (_req, res) => {
    res.set('cache-control', 'no-store');
    res.json({ items: listMenu(deps.db) });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint API tidak ditemukan.' },
    });
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = clientErrorStatus(err);
    if (status !== undefined) {
      const clientError =
        status === 413
          ? { code: 'PAYLOAD_TOO_LARGE', message: 'Body permintaan terlalu besar.' }
          : { code: 'BAD_REQUEST', message: 'Permintaan tidak valid.' };
      console.warn(`Permintaan klien ditolak (${status} ${clientError.code}).`);
      res.status(status).json({ error: clientError });
      return;
    }

    console.error(err);
    res.status(500).json({
      error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server.' },
    });
  };
  app.use(errorHandler);

  return app;
}
