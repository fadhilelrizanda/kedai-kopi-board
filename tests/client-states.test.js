import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  emptyState,
  errorState,
  loadingState,
  summary,
} from '../public/client/render.js';
import { startTestServer } from './helpers.js';

const browserExecutable =
  process.env.CHROME_PATH ??
  process.env.LE_HEADLESS_SHELL ??
  process.env.PUPPETEER_EXECUTABLE_PATH;

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function connectCdp(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map();
  let nextId = 0;

  const opened = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (typeof message.id !== 'number') return;
    const settle = pending.get(message.id);
    pending.delete(message.id);
    settle?.(message);
  });

  return {
    async send(method, params = {}) {
      await opened;
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, (message) => {
          if (message.error === undefined) resolve(message.result);
          else reject(new Error(`${method}: ${JSON.stringify(message.error)}`));
        });
        socket.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      socket.close();
    },
  };
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails !== undefined) {
    throw new Error(JSON.stringify(result.exceptionDetails));
  }
  return result.result.value;
}

async function waitForValue(cdp, expression, predicate, timeout) {
  const deadline = Date.now() + timeout;
  let value;
  while (Date.now() < deadline) {
    value = await evaluate(cdp, expression);
    if (predicate(value)) return value;
    await delay(50);
  }
  return value;
}

test('loadingState memberi pesan Indonesia di wadah status', () => {
  const html = loadingState('Memuat menu…');

  assert.match(html, /Memuat menu…/);
  assert.match(html, /role="status"/);
  assert.match(html, /\bstate--loading\b/);
});

test('emptyState menampilkan pesan, kelas bawaan, dan ikon opsional', () => {
  const plain = emptyState('Belum ada menu hari ini.');

  assert.match(plain, /Belum ada menu hari ini\./);
  assert.match(plain, /\bstate\b/);
  assert.match(plain, /\bstate--empty\b/);

  const inline = emptyState('Tidak ada tiket', { className: 'state--empty state--inline' });
  assert.match(inline, /\bstate--inline\b/);
  assert.match(inline, /Tidak ada tiket/);

  const withIcon = emptyState('Kosong.', { icon: '<svg aria-hidden="true"></svg>' });
  assert.match(withIcon, /<svg aria-hidden="true"><\/svg>/);
});

test('emptyState meng-escape pesan', () => {
  const html = emptyState('<script>alert(1)</script>');

  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
});

test('errorState memakai alert dan tombol Coba lagi dengan data-action', () => {
  const html = errorState('Menu gagal dimuat. Periksa koneksi lalu muat ulang.', {
    actionLabel: 'Coba lagi',
    actionName: 'retry-menu',
  });

  assert.match(html, /role="alert"/);
  assert.match(html, /\bstate--error\b/);
  assert.match(html, /Menu gagal dimuat\. Periksa koneksi lalu muat ulang\./);
  assert.match(
    html,
    /<button[^>]*type="button"[^>]*data-action="retry-menu"[^>]*>\s*Coba lagi\s*<\/button>/,
  );
});

test('errorState tanpa aksi tidak menulis tombol', () => {
  const html = errorState('Papan gagal diperbarui. Mencoba lagi…');

  assert.doesNotMatch(html, /<button/);
});

test('teks keadaan berbahasa Indonesia tanpa istilah teknis', () => {
  const html = [
    loadingState('Memuat menu…'),
    emptyState('Belum ada menu hari ini.'),
    emptyState('Tidak ada tiket'),
    errorState('Menu gagal dimuat. Periksa koneksi lalu muat ulang.', {
      actionLabel: 'Coba lagi',
      actionName: 'retry-menu',
    }),
    errorState('Papan gagal diperbarui. Mencoba lagi…'),
  ].join('\n');

  assert.doesNotMatch(html, /\bfetch\b|\b500\b|\bundefined\b|\bnull\b/i);
});

test('summary tanpa item terlaris menampilkan tanda kosong dan Belum ada pesanan', () => {
  const html = summary({ orderCount: 0, revenue: 0, topItem: null });

  assert.match(html, /<span class="summary__value">—<\/span>/);
  assert.match(html, /<span class="summary__note">Belum ada pesanan<\/span>/);
  assert.doesNotMatch(html, /undefined/);
});

test('summary dengan item terlaris menampilkan nama dan kuantitas terjual', () => {
  const html = summary({
    orderCount: 3,
    revenue: 96000,
    topItem: { name: 'Kopi Susu Gula Aren', qty: 4 },
  });

  assert.match(html, /<span class="summary__value">Kopi Susu Gula Aren<\/span>/);
  assert.match(html, /<span class="summary__note">4 terjual<\/span>/);
});

test('summary menerima stats yang tidak ada sebagai nol', () => {
  for (const value of [undefined, null]) {
    const html = summary(value);

    assert.match(html, /Belum ada pesanan/);
    assert.match(html, /—/);
    assert.doesNotMatch(html, /undefined/);
  }
});

test('konfirmasi pesanan tampil tanpa menunggu GET /api/stats', async (t) => {
  if (browserExecutable === undefined) {
    t.skip(
      'tanpa browser (CHROME_PATH/LE_HEADLESS_SHELL tidak diset); jalur konfirmasi diverifikasi saat env browser ada',
    );
    return;
  }

  const server = await startTestServer();
  const directory = mkdtempSync(path.join(tmpdir(), 'client-order-confirm-'));
  const profile = path.join(directory, 'profile');
  const browser = spawn(
    browserExecutable,
    [
      '--remote-debugging-port=0',
      `--user-data-dir=${profile}`,
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  let browserErrors = '';
  browser.stderr.on('data', (chunk) => {
    browserErrors += chunk;
  });

  let cdp = null;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    const deadline = Date.now() + 15000;
    let port = 0;
    while (port === 0 && Date.now() < deadline) {
      await delay(50);
      try {
        port = Number(readFileSync(portFile, 'utf8').split('\n')[0]);
      } catch {
        port = 0;
      }
    }
    assert.ok(port > 0, `Chrome tidak membuka DevTools: ${browserErrors.slice(-300)}`);

    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const target = targets.find((entry) => entry.type === 'page');
    assert.ok(target?.webSocketDebuggerUrl, 'Chrome tidak memberi target halaman');

    cdp = connectCdp(target.webSocketDebuggerUrl);
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Page.navigate', { url: `${server.base}/` });

    const menuReady = await waitForValue(
      cdp,
      `document.querySelector('[data-add]') !== null`,
      (value) => value === true,
      10000,
    );
    assert.equal(menuReady, true, 'menu selesai dimuat');

    await evaluate(
      cdp,
      `(() => {
        const realFetch = window.fetch;
        window.fetch = (url, options) => {
          if (String(url) === '/api/stats') return new Promise(() => {});
          return realFetch(url, options);
        };
        document.querySelector('[data-add]').click();
        const input = document.querySelector('#customer');
        input.value = 'Sari';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        document.querySelector('#order-form').requestSubmit();
        return true;
      })()`,
    );

    const sent = await waitForValue(
      cdp,
      `document.querySelector('[data-action="new-order"]') !== null`,
      (value) => value === true,
      2500,
    );
    assert.equal(sent, true, 'panel terkirim tampil meski stats belum selesai');
  } finally {
    cdp?.close();
    browser.kill('SIGKILL');
    await server.close();
    rmSync(directory, { recursive: true, force: true });
  }
});
