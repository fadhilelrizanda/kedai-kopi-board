import express, { type ErrorRequestHandler } from 'express';
import { join, resolve } from 'node:path';

import type { Db } from './db.js';
import { listMenu } from './menu.js';
import {
  OrderError,
  advanceStatus,
  createOrder,
  listTodayOrders,
  type OrderErrorCode,
} from './orders.js';
import { getTodayStats } from './stats.js';
import { validateNewOrder } from './validation.js';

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

function orderErrorStatus(code: OrderErrorCode): number {
  if (code === 'ORDER_NOT_FOUND') return 404;
  if (code === 'INVALID_TRANSITION') return 409;
  return 400;
}

function errorType(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null) return undefined;
  const { type } = err as { type?: unknown };
  return typeof type === 'string' ? type : undefined;
}

export function createApp(deps: AppDeps): express.Express {
  const app = express();
  const now = deps.now ?? (() => new Date());
  const publicDir = resolve(process.cwd(), 'public');
  app.locals.now = now;

  app.use(express.json({ limit: '64kb' }));
  app.use(express.static(publicDir, { index: false, extensions: false }));

  app.get('/api/health', (_req, res) => {
    deps.db.prepare('SELECT 1').get();
    res.json({ ok: true });
  });

  app.get('/api/menu', (_req, res) => {
    res.set('cache-control', 'no-store');
    res.json({ items: listMenu(deps.db) });
  });

  app.post('/api/orders', (req, res, next) => {
    try {
      const input = validateNewOrder(req.body);
      const order = createOrder(deps.db, now(), input);
      res.status(201).json({ order });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/orders', (_req, res) => {
    res.set('cache-control', 'no-store').json({ orders: listTodayOrders(deps.db, now()) });
  });

  app.get('/api/stats', (_req, res) => {
    res.set('cache-control', 'no-store').json({ stats: getTodayStats(deps.db, now()) });
  });

  app.patch('/api/orders/:id/status', (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        throw new OrderError('INVALID_ID', 'id pesanan harus bilangan bulat positif.');
      }
      const order = advanceStatus(deps.db, id, req.body?.status, now());
      res.json({ order });
    } catch (err) {
      next(err);
    }
  });

  app.get('/', (_req, res) => {
    res.sendFile(join(publicDir, 'index.html'));
  });

  app.get('/barista', (_req, res) => {
    res.sendFile(join(publicDir, 'barista.html'));
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({
      error: { code: 'NOT_FOUND', message: 'Endpoint API tidak ditemukan.' },
    });
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof OrderError) {
      res
        .status(orderErrorStatus(err.code))
        .json({ error: { code: err.code, message: err.message } });
      return;
    }

    const type = errorType(err);
    if (type === 'entity.parse.failed') {
      res.status(400).json({
        error: { code: 'INVALID_JSON', message: 'Body bukan JSON yang valid.' },
      });
      return;
    }
    if (type === 'entity.too.large') {
      res.status(413).json({
        error: { code: 'PAYLOAD_TOO_LARGE', message: 'Body terlalu besar.' },
      });
      return;
    }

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
