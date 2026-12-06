import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

import {
  ACTION_LABEL,
  NEXT_STATUS,
  STATUSES,
  boardColumnEmpty,
  boardHtml,
  boardSignature,
  columnHtml,
  groupOrders,
  statusStamp,
  ticketHtml,
} from '../public/client/board.js';

const stylesCss = readFileSync(new URL('../public/styles.css', import.meta.url), 'utf8');

// Layout butuh browser sungguhan; runner menyediakan Chromium headless-shell lewat env.
// Tanpa env itu tes di-skip dengan alasan tercetak supaya `npm test` tetap hijau di mesin mana pun.
const browserExecutable =
  process.env.CHROME_PATH ??
  process.env.LE_HEADLESS_SHELL ??
  process.env.PUPPETEER_EXECUTABLE_PATH;

const kopiSusu = { menuId: 1, name: 'Kopi Susu Gula Aren', price: 24000, qty: 2 };

function order(overrides = {}) {
  return {
    id: 12,
    dailyNumber: 12,
    customer: 'Rani',
    note: '',
    status: 'baru',
    total: 48000,
    createdAt: '2026-01-01T00:00:00.000Z',
    items: [kopiSusu],
    ...overrides,
  };
}

function cssRules(css) {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, rawSelector, declarations]) => ({
    selector: rawSelector.replace(/\/\*[\s\S]*?\*\//g, '').trim(),
    declarations,
  }));
}

function declarationsFor(selector) {
  return cssRules(stylesCss)
    .filter((rule) => rule.selector === selector)
    .map((rule) => rule.declarations)
    .join(' ');
}

function mediaBlock(condition) {
  const start = stylesCss.indexOf(`@media ${condition} {`);
  if (start === -1) return '';

  let depth = 0;
  for (let index = start; index < stylesCss.length; index += 1) {
    if (stylesCss[index] === '{') depth += 1;
    else if (stylesCss[index] === '}') {
      depth -= 1;
      if (depth === 0) return stylesCss.slice(start, index + 1);
    }
  }

  return '';
}

function mediaDeclarationsFor(condition, selector) {
  return cssRules(mediaBlock(condition))
    .filter((rule) => rule.selector === selector)
    .map((rule) => rule.declarations)
    .join(' ');
}

function delay(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function connectCdp(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  const pending = new Map();
  const waiters = new Map();
  let nextId = 0;

  const opened = new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });

  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    if (typeof message.id === 'number') {
      const settle = pending.get(message.id);
      pending.delete(message.id);
      settle?.(message);
      return;
    }
    const waiter = waiters.get(message.method);
    if (waiter !== undefined) {
      waiters.delete(message.method);
      waiter(message.params);
    }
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
    async waitFor(method) {
      await opened;
      return new Promise((resolve) => {
        waiters.set(method, resolve);
      });
    },
    close() {
      socket.close();
    },
  };
}

test('groupOrders memisahkan semua status dan mengurutkan nomor harian menaik', () => {
  const groups = groupOrders([
    order({ id: 3, dailyNumber: 3, status: 'siap' }),
    order({ id: 7, dailyNumber: 7, status: 'diambil' }),
    order({ id: 1, dailyNumber: 1, status: 'baru' }),
    order({ id: 5, dailyNumber: 5, status: 'baru' }),
    order({ id: 2, dailyNumber: 2, status: 'diseduh' }),
  ]);

  assert.deepEqual(groups.baru.map((entry) => entry.dailyNumber), [1, 5]);
  assert.deepEqual(groups.diseduh.map((entry) => entry.dailyNumber), [2]);
  assert.deepEqual(groups.siap.map((entry) => entry.dailyNumber), [3]);
  assert.deepEqual(groups.diambil.map((entry) => entry.dailyNumber), [7]);
});

test('groupOrders kosong memberi empat array kosong', () => {
  const groups = groupOrders([]);

  assert.deepEqual(groups, { baru: [], diseduh: [], siap: [], diambil: [] });
});

test('groupOrders mengabaikan status tak dikenal', () => {
  const groups = groupOrders([order({ id: 9, status: 'hilang' })]);

  assert.deepEqual(groups, { baru: [], diseduh: [], siap: [], diambil: [] });
});

test('statusStamp memakai kelas dan label per status', () => {
  assert.equal(statusStamp('baru'), '<span class="stamp stamp--baru">Baru</span>');
  assert.equal(statusStamp('diseduh'), '<span class="stamp stamp--diseduh">Diseduh</span>');
  assert.equal(statusStamp('siap'), '<span class="stamp stamp--siap">Siap</span>');
  assert.equal(statusStamp('diambil'), '<span class="stamp stamp--diambil">Diambil</span>');
});

test('ticketHtml memuat nomor, nama, item, cap, dan tombol maju', () => {
  const html = ticketHtml(order());

  assert.match(html, /<article class="ticket" data-order-id="12" data-status="baru">/);
  assert.match(html, /<span class="ticket__num">#12<\/span>/);
  assert.match(html, /<span class="stamp stamp--baru">Baru<\/span>/);
  assert.match(html, /<p class="ticket__who">Rani<\/p>/);
  assert.match(
    html,
    /<li><span class="qty">2 ×<\/span> Kopi Susu Gula Aren<\/li>/,
  );
  assert.match(html, /data-advance="12" data-next="diseduh"/);
  assert.match(html, />\s*Mulai seduh\s*</);
  assert.doesNotMatch(html, /ticket__note/);
});

test('ticketHtml memakai label aksi sesuai status', () => {
  assert.match(ticketHtml(order({ status: 'baru' })), />\s*Mulai seduh\s*</);
  assert.match(ticketHtml(order({ status: 'diseduh' })), />\s*Tandai siap\s*</);
  assert.match(ticketHtml(order({ status: 'siap' })), />\s*Sudah diambil\s*</);
  assert.equal(ACTION_LABEL.diambil, null);
  assert.equal(NEXT_STATUS.diambil, null);
});

test('tiket diambil tidak punya tombol dan tidak menulis catatan kosong', () => {
  const html = ticketHtml(order({ status: 'diambil', note: '' }));

  assert.doesNotMatch(html, /<button/);
  assert.doesNotMatch(html, /ticket__note/);
});

test('ticketHtml menampilkan catatan dalam tanda kutip', () => {
  const html = ticketHtml(order({ note: 'tanpa gula' }));

  assert.match(html, /<p class="ticket__note">“tanpa gula”<\/p>/);
});

test('ticketHtml meng-escape nama, catatan, dan pesan error', () => {
  const html = ticketHtml(
    order({ customer: '<script>&"x"', note: 'tanpa <gula>' }),
    { error: '<b>gagal</b> & "coba"' },
  );

  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<b>gagal<\/b>/);
  assert.match(html, /&lt;script&gt;&amp;&quot;x&quot;/);
  assert.match(html, /“tanpa &lt;gula&gt;”/);
  assert.match(html, /&lt;b&gt;gagal&lt;\/b&gt; &amp; &quot;coba&quot;/);
});

test('ticketHtml pending menonaktifkan tombol dan berlabel Memajukan…', () => {
  const html = ticketHtml(order(), { pending: true });

  assert.match(html, /<button[^>]*disabled[^>]*>\s*Memajukan…\s*<\/button>/);
});

test('ticketHtml menampilkan pesan error sebagai alert', () => {
  const html = ticketHtml(order(), { error: 'Gagal memajukan pesanan. Coba lagi.' });

  assert.match(
    html,
    /<p class="ticket__error" role="alert">Gagal memajukan pesanan\. Coba lagi\.<\/p>/,
  );
});

test('columnHtml hanya memuat tiket status itu, urut, dan empty state', () => {
  const orders = [
    order({ id: 2, dailyNumber: 2, status: 'baru' }),
    order({ id: 1, dailyNumber: 1, status: 'baru' }),
    order({ id: 3, dailyNumber: 3, status: 'siap' }),
  ];
  const html = columnHtml('baru', orders, {});

  assert.match(html, /data-order-id="1"/);
  assert.match(html, /data-order-id="2"/);
  assert.doesNotMatch(html, /data-order-id="3"/);
  assert.ok(html.indexOf('data-order-id="1"') < html.indexOf('data-order-id="2"'));

  const empty = columnHtml('diambil', orders, {});
  assert.match(empty, /Tidak ada tiket/);
  assert.match(empty, /\bstate--inline\b/);
  assert.match(boardColumnEmpty('diambil'), /Tidak ada tiket/);
  assert.match(boardColumnEmpty('diambil'), /\bstate--empty\b/);
});

test('columnHtml meneruskan meta pending dan error per id', () => {
  const html = columnHtml('baru', [order({ id: 12 })], {
    12: { pending: true, error: 'Pesanan sudah berubah. Papan akan disegarkan.' },
  });

  assert.match(html, />\s*Memajukan…\s*</);
  assert.match(html, /<button[^>]*disabled[^>]*>/);
  assert.match(html, /Pesanan sudah berubah\. Papan akan disegarkan\./);
});

test('boardHtml menampilkan empat kolom dengan jumlah tiket di header', () => {
  const html = boardHtml(
    [
      order({ id: 1, dailyNumber: 1, status: 'baru' }),
      order({ id: 2, dailyNumber: 2, status: 'baru' }),
      order({ id: 3, dailyNumber: 3, status: 'siap' }),
    ],
    {},
  );

  for (const status of STATUSES) {
    assert.match(html, new RegExp(`data-status="${status}"`));
  }
  assert.match(html, /<h2 class="board__head" id="status-baru">Baru <span class="count">2<\/span><\/h2>/);
  assert.match(html, /<h2 class="board__head" id="status-diseduh">Diseduh <span class="count">0<\/span><\/h2>/);
  assert.match(html, /<h2 class="board__head" id="status-siap">Siap <span class="count">1<\/span><\/h2>/);
  assert.match(html, /<h2 class="board__head" id="status-diambil">Diambil <span class="count">0<\/span><\/h2>/);
});

test('boardSignature berubah saat status berubah', () => {
  const before = boardSignature([order({ status: 'baru' })], {});
  const after = boardSignature([order({ status: 'diseduh' })], {});

  assert.notEqual(before, after);
});

test('boardSignature tetap saat objek order baru membawa id dan status sama', () => {
  const before = boardSignature([order()], {});
  const after = boardSignature([{ ...order(), customer: 'Sari', total: 99000 }], {});

  assert.equal(before, after);
});

test('boardSignature berubah saat pending atau error tiket berubah', () => {
  const base = boardSignature([order()], {});

  assert.notEqual(boardSignature([order()], { 12: { pending: true } }), base);
  assert.notEqual(boardSignature([order()], { 12: { error: 'Gagal.' } }), base);
});

test('CSS tiket memakai paper, klip kuningan, nomor tabular, dan catatan ink-soft', () => {
  const ticket = declarationsFor('.ticket');
  const number = declarationsFor('.ticket__num');
  const note = declarationsFor('.ticket__note');

  assert.match(ticket, /background:\s*var\(--paper\)/);
  assert.match(ticket, /border:\s*1px solid var\(--border\)/);
  assert.match(ticket, /border-radius:\s*var\(--radius-md\)/);
  assert.match(ticket, /box-shadow:\s*inset 0 3px 0 var\(--stamp-brass\)/);
  assert.match(number, /color:\s*var\(--stamp-brass\)/);
  assert.match(number, /font-size:\s*2rem/);
  assert.match(number, /font-weight:\s*500/);
  assert.match(number, /font-variant-numeric:\s*tabular-nums/);
  assert.match(note, /color:\s*var\(--ink-soft\)/);
});

test('CSS strip ringkasan dibatasi lebar konten, membungkus, dan menumpuk di 390px', () => {
  const mobile = '(max-width: 700px)';

  assert.match(declarationsFor('.summary'), /max-width:\s*1180px/);
  assert.match(declarationsFor('.summary'), /margin:\s*0 auto/);
  assert.match(declarationsFor('.summary'), /flex-wrap:\s*wrap/);
  assert.match(declarationsFor('.summary'), /padding:\s*14px var\(--space-4\)/);
  assert.doesNotMatch(declarationsFor('.summary'), /overflow-x:\s*auto/);

  assert.match(mediaDeclarationsFor(mobile, '.summary'), /display:\s*grid/);
  assert.match(
    mediaDeclarationsFor(mobile, '.summary'),
    /grid-template-columns:\s*minmax\(0, 1fr\)/,
  );

  assert.match(declarationsFor('.summary__stat'), /min-width:\s*0/);
  assert.doesNotMatch(mediaDeclarationsFor(mobile, '.summary__stat'), /flex:\s*0 0 auto/);

  assert.match(declarationsFor('.summary__value'), /white-space:\s*normal/);
  assert.match(declarationsFor('.summary__value'), /overflow-wrap:\s*anywhere/);
});

test('CSS papan: kolom kosong terlihat, header lengket, dan geser snap 390px', () => {
  assert.match(declarationsFor('.board__list'), /min-height:\s*120px/);
  assert.match(declarationsFor('.board__empty'), /color:\s*var\(--ink-mute\)/);
  assert.match(declarationsFor('.board__head'), /position:\s*sticky/);
  assert.match(declarationsFor('.board__head'), /background:\s*var\(--ground\)/);

  assert.match(stylesCss, /@media \(max-width: 700px\)[\s\S]*?\.board\s*\{[^}]*overflow-x:\s*auto/);
  assert.match(
    stylesCss,
    /@media \(max-width: 700px\)[\s\S]*?\.board\s*\{[^}]*scroll-snap-type:\s*x mandatory/,
  );
  assert.match(
    stylesCss,
    /@media \(max-width: 700px\)[\s\S]*?\.board\s*\{[^}]*scroll-padding-inline:\s*var\(--space-4\)/,
  );
  assert.match(
    stylesCss,
    /@media \(max-width: 700px\)[\s\S]*?\.board__col\s*\{[^}]*min-width:\s*calc\(100vw - 32px\)/,
  );
  assert.match(
    stylesCss,
    /@media \(max-width: 700px\)[\s\S]*?\.board__col\s*\{[^}]*scroll-snap-align:\s*start/,
  );
  assert.match(declarationsFor('.board__col'), /min-width:\s*0/);
});

test('di 390px header kolom menempel di puncak viewport saat halaman digulir', async (t) => {
  if (browserExecutable === undefined) {
    t.skip(
      'tanpa browser (CHROME_PATH/LE_HEADLESS_SHELL tidak diset); layout diverifikasi saat env browser ada',
    );
    return;
  }

  const directory = mkdtempSync(path.join(tmpdir(), 'client-board-layout-'));
  const profile = path.join(directory, 'profile');
  const fixture = path.join(directory, 'barista.html');
  const cssHref = new URL('../public/styles.css', import.meta.url).href;
  const markup = readFileSync(new URL('../public/barista.html', import.meta.url), 'utf8').replace(
    'href="/styles.css"',
    `href="${cssHref}"`,
  );
  writeFileSync(fixture, markup);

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
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 600,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const loaded = cdp.waitFor('Page.loadEventFired');
    await cdp.send('Page.navigate', { url: pathToFileURL(fixture).href });
    await loaded;

    const evaluate = async (expression) => {
      const result = await cdp.send('Runtime.evaluate', {
        expression,
        returnByValue: true,
        awaitPromise: true,
      });
      if (result.exceptionDetails !== undefined) {
        throw new Error(JSON.stringify(result.exceptionDetails));
      }
      return result.result.value;
    };

    const stuck = await evaluate(`(async () => {
      const tickets = Array.from({ length: 20 }, (_, index) =>
        '<article class="ticket" data-order-id="' + (index + 1) + '" data-status="baru">' +
        '<div class="ticket__top"><span class="ticket__num">#' + (index + 1) + '</span></div>' +
        '<p class="ticket__who">Pesanan ' + (index + 1) + '</p>' +
        '<ul class="ticket__items"><li>Kopi Susu Gula Aren</li></ul>' +
        '<button class="btn btn--advance" type="button">Mulai seduh</button></article>'
      ).join('');
      for (const list of document.querySelectorAll('.board__list')) list.innerHTML = tickets;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      window.scrollTo(0, 448);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const board = document.querySelector('.board');
      const head = document.querySelector('.board__head');
      return {
        scrollY: window.scrollY,
        top: head.getBoundingClientRect().top,
        overflowY: getComputedStyle(board).overflowY,
      };
    })()`);

    assert.ok(stuck.scrollY > 0, 'halaman tidak dapat digulir pada fixture');
    assert.ok(
      Math.abs(stuck.top) <= 1,
      `header kolom tidak menempel di puncak saat digulir: top ${stuck.top}`,
    );
    assert.equal(stuck.overflowY, 'clip');
  } finally {
    cdp?.close();
    browser.kill('SIGKILL');
    rmSync(directory, { recursive: true, force: true });
  }
});
