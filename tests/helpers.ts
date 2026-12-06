import type { Express } from 'express';

import { createApp } from '../src/app.js';
import { openDatabase, type Db } from '../src/db.js';
import { seedMenu } from '../src/menu.js';

export interface TestServer {
  app: Express;
  db: Db;
  base: string;
  close(): Promise<void>;
}

export async function startTestServer(
  opts: { now?: () => Date; db?: Db; seedMenu?: boolean } = {},
): Promise<TestServer> {
  const ownsDb = opts.db === undefined;
  const db = opts.db ?? openDatabase(':memory:');
  if (opts.seedMenu !== false) seedMenu(db);
  const app = createApp({ db, now: opts.now });

  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  const address = server.address();
  if (address === null || typeof address === 'string') {
    server.close();
    if (ownsDb) db.close();
    throw new Error('Server tes tidak memakai port TCP.');
  }

  return {
    app,
    db,
    base: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (ownsDb) db.close();
          if (error) reject(error);
          else resolve();
        });
      }),
  };
}
