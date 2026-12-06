import assert from 'node:assert/strict';
import test from 'node:test';

import { startTestServer } from './helpers.js';

interface Page {
  status: number;
  contentType: string | null;
  html: string;
}

async function getPage(base: string, path: string): Promise<Page> {
  const response = await fetch(`${base}${path}`);
  return {
    status: response.status,
    contentType: response.headers.get('content-type'),
    html: await response.text(),
  };
}

test('GET / menyajikan halaman kasir sebagai HTML', async () => {
  const server = await startTestServer();
  try {
    const page = await getPage(server.base, '/');

    assert.equal(page.status, 200);
    assert.equal(page.contentType, 'text/html; charset=utf-8');
    assert.match(page.html, /<html lang="id" data-page="kasir">/);
    assert.match(page.html, /Kedai Kopi Board/);
  } finally {
    await server.close();
  }
});

test('GET /barista menyajikan papan barista sebagai HTML', async () => {
  const server = await startTestServer();
  try {
    const page = await getPage(server.base, '/barista');

    assert.equal(page.status, 200);
    assert.equal(page.contentType, 'text/html; charset=utf-8');
    assert.match(page.html, /<html lang="id" data-page="barista">/);
    assert.match(page.html, /Kedai Kopi Board/);
  } finally {
    await server.close();
  }
});

test('kedua halaman memuat header dan dua tautan rute yang sama', async () => {
  const server = await startTestServer();
  try {
    for (const path of ['/', '/barista']) {
      const page = await getPage(server.base, path);

      assert.match(page.html, /Kedai Kopi Board/);
      assert.match(page.html, /href="\/"/);
      assert.match(page.html, /href="\/barista"/);
      assert.match(page.html, />Kasir</);
      assert.match(page.html, />Papan barista</);
    }
  } finally {
    await server.close();
  }
});

test('tepat satu tautan memakai aria-current sesuai halamannya', async () => {
  const server = await startTestServer();
  try {
    const cases = [
      { path: '/', href: '/', label: 'Kasir' },
      { path: '/barista', href: '/barista', label: 'Papan barista' },
    ];

    for (const { path, href, label } of cases) {
      const page = await getPage(server.base, path);
      const currentLinks = page.html.match(/<a[^>]*aria-current="page"[^>]*>[^<]*<\/a>/g) ?? [];

      assert.equal(currentLinks.length, 1, `aria-current di ${path}`);
      const link = currentLinks[0] ?? '';
      assert.match(link, new RegExp(`href="${href}"`));
      assert.match(link, new RegExp(`>${label}<`));
    }
  } finally {
    await server.close();
  }
});

test('stylesheet dan font statis tersedia', async () => {
  const server = await startTestServer();
  try {
    const stylesheet = await fetch(`${server.base}/styles.css`);
    const font = await fetch(`${server.base}/fonts/fraunces-latin-600-normal.woff2`);

    assert.equal(stylesheet.status, 200);
    assert.equal(font.status, 200);
  } finally {
    await server.close();
  }
});
