import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import { createApp } from './app.js';
import { openDatabase } from './db.js';
import { seedMenu } from './menu.js';

const port = Number(process.env.PORT ?? 3000);
const databaseFile = process.env.DATABASE_FILE ?? 'data/kedai.db';

mkdirSync(dirname(databaseFile), { recursive: true });
const db = openDatabase(databaseFile);
seedMenu(db);
const app = createApp({ db });

const server = app.listen(port, () => {
  console.log(`Kedai Kopi Board berjalan di http://localhost:${port}`);
});

function shutdown(): void {
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
