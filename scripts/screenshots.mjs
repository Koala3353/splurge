/**
 * Regenerates the README's screenshots.
 *
 *   npm run screenshots
 *
 * The four images in docs/screenshots/ used to be captured by hand, which is
 * why they sat two redesigns out of date: nothing failed when the app stopped
 * looking like them. This script makes them a build artifact — one command
 * after a visual change and the README tells the truth again.
 *
 * It drives headless Chrome over the DevTools Protocol with no dependencies
 * at all: Node 22+ has a global WebSocket, and CDP is just JSON over one. The
 * alternative was adding Playwright (~300 MB) to a project whose entire point
 * is that it has almost none.
 *
 * Output is 375x812 at deviceScaleFactor 2 — an iPhone's logical viewport at
 * retina density, which is both what the app is designed for and what GitHub
 * renders crisply in a two-column table.
 */

import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const PORT = 4178;
const CDP_PORT = 9333;
const BASE = `http://localhost:${PORT}/splurge/`;
const OUT = 'docs/screenshots';

const VIEWPORT = { width: 375, height: 812, deviceScaleFactor: 2, mobile: true };

const CHROME = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((p) => existsSync(p));

// ---------------------------------------------------------------------------
// The data in the pictures
//
// Fixed relative to "now" so the ages in the shots are always 16 / 9 / 1 days
// and the colour ramp shows all three of its states. Names and amounts are
// invented; the figures are chosen so the allocation remainders are visible
// (399.99 and 1272.55 both have a centavo that has to land somewhere).
// ---------------------------------------------------------------------------
const DAY = 86400000;
const ago = (d) => new Date(Date.now() - d * DAY).toISOString();

const SEED = {
  'split-people': [
    { id: 'me', name: 'Marco Cruz' },
    { id: 'raf', name: 'Rafael Santos' },
    { id: 'jer', name: 'Jericho Lim' },
    { id: 'bea', name: 'Bea Reyes' },
    { id: 'pao', name: 'Paolo Tan' },
  ],
  'split-me': 'me',

  // Each person sits on exactly one unpaid bill, so their oldest debt is that
  // bill's age and the three colour bands all appear at once: Rafael red at
  // 16 days, Jericho amber at 9, Paolo unmarked at 1. A seed where everyone
  // shares the same old dinner paints every row red and argues nothing.
  'split-bills': [
    {
      id: 'b1',
      title: 'Friday dinner',
      date: ago(16),
      participants: ['me', 'raf', 'bea'],
      items: [
        { id: 'i1', name: 'Sisig', price: 420, people: ['me', 'raf'] },
        { id: 'i2', name: 'Crispy pata', price: 880, people: ['me', 'raf', 'bea'] },
        { id: 'i3', name: 'Garlic rice x3', price: 120, people: ['me', 'raf', 'bea'] },
        { id: 'i4', name: 'San Mig Light x6', price: 390, people: ['raf'] },
      ],
      fees: [{ id: 'f1', name: 'Service charge', amount: 91 }],
    },
    {
      id: 'b2',
      title: 'Grab home',
      date: ago(22),
      participants: ['me', 'bea'],
      items: [{ id: 'i5', name: 'Grab home', price: 1200, people: ['me', 'bea'] }],
    },
    {
      id: 'b3',
      title: 'Groceries',
      date: ago(9),
      participants: ['me', 'jer'],
      items: [{ id: 'i6', name: 'Groceries run', price: 900, people: ['me', 'jer'] }],
    },
    {
      id: 'b4',
      title: 'Lunch at Toyo',
      date: ago(1),
      participants: ['me', 'pao'],
      items: [
        { id: 'i7', name: 'Tasting menu x2', price: 1700, people: ['me', 'pao'] },
        { id: 'i8', name: 'Calamansi soda', price: 180, people: ['pao'] },
      ],
    },

    // Older, settled history, so the statement's month-by-month chart has a
    // shape instead of one lonely December bar. All of it is Bea's and all of
    // it is paid off below, which keeps it out of the chase list entirely —
    // the ramp on Home stays exactly as composed above.
    {
      id: 'b5',
      title: 'Birthday dinner',
      date: ago(45),
      participants: ['me', 'bea'],
      items: [{ id: 'i9', name: 'Birthday dinner', price: 2400, people: ['me', 'bea'] }],
    },
    {
      id: 'b6',
      title: 'Taxi to the airport',
      date: ago(38),
      participants: ['me', 'bea'],
      items: [{ id: 'i10', name: 'Taxi to the airport', price: 300, people: ['me', 'bea'] }],
    },
    {
      id: 'b7',
      title: 'Ramen run',
      date: ago(75),
      participants: ['me', 'bea'],
      items: [{ id: 'i11', name: 'Ramen run', price: 900, people: ['me', 'bea'] }],
    },
  ],

  // Bea pays a round figure slightly over what she owes: it closes her out
  // with a SETTLED stamp and leaves a few pesos of credit, which is the one
  // state that is easy to lose silently and so worth photographing.
  'split-payments': [
    { id: 'p1', personId: 'bea', amount: 1800, date: ago(30), note: 'GCash' },
    { id: 'p2', personId: 'bea', amount: 1000, date: ago(12), note: 'GCash' },
  ],

  // Rafael was chased, and it did not work — which is the point of his row.
  'split-nudges': { raf: Date.now() - 11 * DAY },
};

// ---------------------------------------------------------------------------
// The four pictures
// ---------------------------------------------------------------------------
/** Who is on each line of the shot — deliberately not everyone, see typeLines. */
const ASSIGNMENTS = [
  ['Marco', 'Rafael'],              // the sisig, shared
  ['Marco', 'Rafael', 'Jericho'],   // the pata, the whole table
  ['Rafael'],                       // the beers, charged where they belong
];

const SHOTS = [
  { file: 'home-dark.jpg', path: '', theme: 'dark', wait: 'Oldest first' },
  {
    file: 'newbill-dark.jpg',
    path: 'new-bill',
    theme: 'dark',
    // Step two is where the app earns its keep, so the shot is of the lines
    // and their assignment strips, not the "who is splitting this" step.
    prepare: async (send) => {
      await click(send, 'Marco Cruz (you)');
      await click(send, 'Rafael Santos');
      await click(send, 'Jericho Lim');
      await click(send, 'Next: the lines');
      await pause(600);
      // Step two opens on the scan prompt; the manual route is behind this.
      await click(send, 'Type the lines in');
      await pause(400);
      await typeLines(send, [
        ['Sisig', '420'],
        ['Crispy pata', '880'],
        ['San Mig Light x6', '390'],
      ]);
    },
  },
  { file: 'people-light.jpg', path: 'people', theme: 'light', wait: 'STILL OWE YOU' },
  { file: 'stats-light.jpg', path: 'stats', theme: 'light', wait: 'Statement' },
];

// ---------------------------------------------------------------------------
// A very small CDP client
// ---------------------------------------------------------------------------
function cdp(url) {
  const ws = new WebSocket(url);
  const pending = new Map();
  let next = 1;
  const ready = new Promise((res, rej) => {
    ws.onopen = res;
    ws.onerror = rej;
  });
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    const p = pending.get(msg.id);
    if (!p) return;
    pending.delete(msg.id);
    msg.error ? p.rej(new Error(msg.error.message)) : p.res(msg.result);
  };
  const send = async (method, params = {}) => {
    await ready;
    const id = next++;
    return new Promise((res, rej) => {
      pending.set(id, { res, rej });
      ws.send(JSON.stringify({ id, method, params }));
    });
  };
  return { send, close: () => ws.close() };
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

const evaluate = async (send, expression) => {
  const { result, exceptionDetails } = await send('Runtime.evaluate', {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (exceptionDetails) throw new Error(exceptionDetails.text + ' :: ' + expression.slice(0, 80));
  return result.value;
};

/** Clicks the first element whose trimmed text equals (or matches) `label`. */
const click = async (send, label) => {
  const matcher = label instanceof RegExp
    ? `new RegExp(${JSON.stringify(label.source)})`
    : JSON.stringify(String(label));
  const hit = await evaluate(send, `(() => {
    const m = ${matcher};
    const test = (t) => m instanceof RegExp ? m.test(t) : t === m;
    const el = [...document.querySelectorAll('button, [role="button"], label')]
      .find((e) => test(e.textContent.trim()));
    if (!el) return false;
    el.click();
    return true;
  })()`);
  if (!hit) throw new Error(`no control labelled ${label}`);
  await pause(250);
};

/**
 * Fills the wizard's line rows.
 *
 * A fresh split opens step two with no rows at all — the list stopped growing
 * itself when you type, so every row including the first comes from the
 * button. Hence one click per line, not one per line after the first.
 */
const typeLines = async (send, lines) => {
  for (let i = 0; i < lines.length; i += 1) {
    await click(send, /Add a line/);
    const [name, price] = lines[i];
    await evaluate(send, `(() => {
      const set = (el, v) => {
        const d = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
        d.set.call(el, v);
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      const names = document.querySelectorAll('.line__name');
      const prices = document.querySelectorAll('.line__price');
      set(names[${i}], ${JSON.stringify(name)});
      set(prices[${i}], ${JSON.stringify(price)});
      return true;
    })()`);
    await pause(200);
  }
  // Give each line a DIFFERENT set of people.
  //
  // A new line starts with everyone on it, so left alone every strip looks
  // identical and the shot argues that per-line assignment does nothing. The
  // interesting state — and the real one — is the beers charged to the person
  // who drank them. Chips are toggled by comparing aria-pressed to the target
  // rather than blind-clicking, so this is idempotent.
  await evaluate(send, `(() => {
    const want = ${JSON.stringify(ASSIGNMENTS)};
    const rows = [...document.querySelectorAll('.line')];
    want.forEach((names, i) => {
      const row = rows[i];
      if (!row) return;
      [...row.querySelectorAll('.who__cell:not(.who__cell--all)')].forEach((cell) => {
        const who = cell.textContent.trim();
        const on = cell.getAttribute('aria-pressed') === 'true';
        if (on !== names.includes(who)) cell.click();
      });
    });
    return true;
  })()`);
  await pause(400);
};

// ---------------------------------------------------------------------------
async function main() {
  if (!CHROME) throw new Error('No Chrome or Chromium found.');
  mkdirSync(OUT, { recursive: true });

  const preview = spawn('npx', ['vite', 'preview', '--port', String(PORT)], {
    stdio: 'ignore',
    detached: false,
  });

  const chrome = spawn(CHROME, [
    '--headless=new',
    `--remote-debugging-port=${CDP_PORT}`,
    '--hide-scrollbars',
    '--force-color-profile=srgb',
    '--disable-gpu',
    '--no-first-run',
    '--user-data-dir=/tmp/splurge-shots',
    'about:blank',
  ], { stdio: 'ignore' });

  const stop = () => {
    try { chrome.kill(); } catch { /* already gone */ }
    try { preview.kill(); } catch { /* already gone */ }
  };
  process.on('exit', stop);
  process.on('SIGINT', () => { stop(); process.exit(1); });

  // Wait for both to answer.
  let target;
  for (let i = 0; i < 50; i += 1) {
    await pause(200);
    try {
      const r = await fetch(`http://localhost:${CDP_PORT}/json/list`);
      const pages = (await r.json()).filter((t) => t.type === 'page');
      if (pages.length) { target = pages[0]; break; }
    } catch { /* not up yet */ }
  }
  if (!target) throw new Error('Chrome never opened its debugging port.');

  for (let i = 0; i < 50; i += 1) {
    try {
      const r = await fetch(BASE);
      if (r.ok) break;
    } catch { /* not up yet */ }
    await pause(200);
  }

  const { send, close } = cdp(target.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', VIEWPORT);

  // Seed once, against the origin the app is served from.
  await send('Page.navigate', { url: BASE });
  await pause(1200);
  await evaluate(send, `(() => {
    const seed = ${JSON.stringify(SEED)};
    Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
    return true;
  })()`);

  for (const shot of SHOTS) {
    await evaluate(send, `localStorage.setItem('splurge.theme', ${JSON.stringify(shot.theme)})`);
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: shot.theme }],
    });
    await send('Page.navigate', { url: BASE + shot.path });
    await pause(1400);
    await evaluate(send, 'document.fonts.ready.then(() => true)');

    if (shot.prepare) await shot.prepare(send);

    if (shot.wait) {
      const found = await evaluate(
        send,
        `document.body.innerText.toLowerCase().includes(${JSON.stringify(shot.wait.toLowerCase())})`,
      );
      if (!found) throw new Error(`${shot.file}: never showed "${shot.wait}"`);
    }

    // Let the settle stamp and any entrance motion finish before the shutter.
    await pause(700);

    const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
    writeFileSync(join(OUT, shot.file), Buffer.from(data, 'base64'));
    console.log(`  ${shot.file}`);
  }

  close();
  stop();
  console.log(`\n${SHOTS.length} screenshots written to ${OUT}/`);
}

main().catch((err) => {
  console.error('\nscreenshots failed:', err.message);
  process.exit(1);
});
