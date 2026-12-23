// Contrast gate — runs in CI, and a failure here fails the deploy.
//
// This script exists because a 2.28:1 CTA shipped once and nothing caught it.
// It then stayed green while `.btn-danger` shipped `color: white` at 2.69:1,
// because it measured `--on-danger-fill`: a token declared three times and
// used zero. So the rule for this file is now explicit:
//
//   Test the value the COMPONENT uses, not the token the system wishes it
//   used. Where a component composites — opacity, the grain overlay, a scrim
//   — composite it here the same way before measuring.
//
// Second rule: `--ink-3` is checked at 4.5, not 3.0. It ships on 13px mono
// micro-labels and placeholders, which is body-text territory. The old script
// asserted it at the large-text threshold, which is the single wrong number
// that made every one of these failures invisible.
//
// Third rule, learned the hard way: this file READS src/styles/tokens.css.
//
// It used to hand-copy the palette, with a comment saying that a value
// changed there and not here was the bug this file is for. It could not
// catch that bug, because it had no way to see it: when the whole scheme was
// recoloured, every pair below went on measuring the retired hex values and
// the gate stayed green on a palette that no longer shipped. A gate that
// mirrors its subject by hand is a gate that passes when it matters least.
//
// So the primitives and the semantic layer are parsed out of the token file
// at run time. Add a colour there and it is measurable here; change one and
// this gate measures the change.

/* ------------------------------------------------------------------ math */
const rgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const toHex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

/** Source-over: one translucent layer onto an opaque one. */
const over = (fg, alpha, bg) => {
  const [a, b] = [rgb(fg), rgb(bg)];
  return toHex(a.map((v, i) => b[i] + (v - b[i]) * alpha));
};

const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => v / 255);
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
};
const ratio = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/* --------------------------------------------------------------- palette */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const TOKENS = resolve(dirname(fileURLToPath(import.meta.url)), '../src/styles/tokens.css');
const css = readFileSync(TOKENS, 'utf8');

/** Every `--name: value;` inside one block, by the text that opens it. */
function block(opener) {
  const at = css.indexOf(opener);
  if (at === -1) throw new Error(`tokens.css no longer contains \`${opener}\``);
  let depth = 0;
  let i = css.indexOf('{', at);
  const start = i + 1;
  for (; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}' && --depth === 0) break;
  }
  const out = {};
  for (const m of css.slice(start, i).matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    out[m[1]] = m[2].trim();
  }
  return out;
}

// The first :root holds the primitives AND the carbon semantics; the forced
// light block holds paper's. Both resolve against the same primitives.
const ROOT = block(':root {');
const LIGHT = block(":root[data-theme='light']");

/** Follow `var(--x)` until a literal falls out. */
function literal(value, scope) {
  let v = value;
  for (let i = 0; i < 10; i++) {
    const m = /^var\(\s*(--[\w-]+)\s*\)$/.exec(v.trim());
    if (!m) return v.trim();
    const next = scope[m[1]] ?? ROOT[m[1]];
    if (next === undefined) throw new Error(`tokens.css: ${m[1]} is referenced but never declared`);
    v = next;
  }
  throw new Error(`tokens.css: ${value} does not resolve to a literal`);
}

const theme = (scope) => {
  const get = (name) => {
    const raw = scope[name] ?? ROOT[name];
    if (raw === undefined) throw new Error(`tokens.css: ${name} is missing`);
    const hex = literal(raw, scope);
    if (!/^#[0-9a-f]{6}$/i.test(hex)) {
      throw new Error(`tokens.css: ${name} resolves to ${hex}, which is not a six-digit hex`);
    }
    return hex.toUpperCase();
  };
  return {
    paper: get('--paper'),
    raised: get('--paper-raised'),
    sunk: get('--paper-sunk'),
    ink: get('--ink'),
    ink2: get('--ink-2'),
    ink3: get('--ink-3'),
    rule: get('--rule'),
    ruleStrong: get('--rule-strong'),
    stamp: get('--stamp'),
    warn: get('--warn'),
    ledger: get('--ledger'),
  };
};

const THEMES = {
  // Dark is the primary scene — a restaurant table at night — so it is the
  // one designed and measured first.
  carbon: theme(ROOT),
  paper: theme(LIGHT),
};

// The grain overlay is fixed over the entire app at --grain-opacity, so NO
// surface in this product is ever its bare token value. Desaturated
// fractalNoise averages to mid-grey; compositing that at 2.5% is the honest
// version of the background a component actually sits on.
const GRAIN = '#808080';
const GRAIN_ALPHA = 0.025;
const grained = (surface) => over(GRAIN, GRAIN_ALPHA, surface);

// .stamp ships at opacity .85, which pulls its ink toward whatever it sits
// on. The old script would have measured the token and missed this.
const STAMP_ALPHA = 0.85;

/* ----------------------------------------------------------------- pairs */
// [foreground, background, minimum, what ships at this pair]
const pairs = (t) => {
  const page = grained(t.paper);
  const sheet = grained(t.raised);
  const well = grained(t.sunk);

  // Buttons: the fills resolve from --btn-*, which resolve from semantics.
  // There is no literal colour anywhere in the component to measure instead.
  const solidBg = t.ink;
  const solidBgHover = t.ink2;
  const solidFg = t.paper;

  return [
    // --- body and chrome, on every surface a component can sit on --------
    [t.ink, page, 4.5, 'body text on the page'],
    [t.ink, sheet, 4.5, 'body text on a bill sheet'],
    [t.ink, well, 4.5, 'body text in a well'],
    [t.ink2, page, 4.5, 'secondary text on the page'],
    [t.ink2, sheet, 4.5, 'secondary text on a bill sheet'],
    [t.ink2, well, 4.5, 'secondary text in a well'],

    // --- the token that was checked at the wrong threshold ---------------
    [t.ink3, page, 4.5, 'micro-label (13px mono) on the page'],
    [t.ink3, sheet, 4.5, 'micro-label (13px mono) on a bill sheet'],
    [t.ink3, well, 4.5, 'input placeholder in a field'],
    [t.ink3, sheet, 4.5, 'row note under an item name'],

    // --- the age ramp, the only place colour is allowed ------------------
    // These ship on 13px text ("9 days", "16 days"), so they are body-text
    // thresholds, not large-text ones. An amount is ink now and is measured
    // as body text above.
    [t.warn, page, 4.5, 'over a week — the age on the page'],
    [t.warn, sheet, 4.5, 'over a week — the age on a bill sheet'],
    [t.stamp, page, 4.5, 'over a fortnight — the age on the page'],
    [t.stamp, sheet, 4.5, 'over a fortnight — the age on a bill sheet'],
    [t.ledger, page, 4.5, 'a settled amount on the page'],
    [t.ledger, sheet, 4.5, 'a settled amount on a bill sheet'],

    // The Remind button's edge takes the age colour. A control's edge is
    // what identifies it as a control, so it is held to 3:1 like every other
    // border here — which is why it is the full value and not the 45% tint
    // it was drawn as.
    [t.warn, page, 3.0, 'Remind on a week-old row — its edge'],
    [t.stamp, page, 3.0, 'Remind on a fortnight-old row — its edge'],
    [t.ink2, page, 4.5, 'Remind on a fresh row — its label'],
    [t.ink3, page, 3.0, 'Remind on a fresh row — its edge'],

    // --- Button, every variant and state that renders text ---------------
    [solidFg, solidBg, 4.5, 'Button variant=solid — label on the fill'],
    [solidFg, solidBgHover, 4.5, 'Button variant=solid :hover — label on the fill'],
    [t.ink, page, 4.5, 'Button variant=quiet — label at rest'],
    [t.ink, well, 4.5, 'Button variant=quiet :hover — label on the hover fill'],
    [t.ink3, page, 3.0, 'Button variant=quiet — its border, the only edge it has'],
    [t.ink, well, 4.5, 'Button variant=danger — label on its sunk fill'],
    [t.ink, well, 3.0, 'Button variant=danger — its 1.5px border'],
    [t.ink3, well, 4.5, 'Button :disabled — label on the disabled fill'],

    // --- Field -----------------------------------------------------------
    [t.ink, well, 4.5, 'Field — typed value'],
    [t.ink2, page, 4.5, 'Field — its label'],
    [t.ink3, page, 4.5, 'Field — its hint'],
    [t.ink3, well, 3.0, 'Field — the rule under it at rest'],
    [t.ink, well, 3.0, 'Field :focus — the rule under it'],

    // --- Focus ring. Ink, not accent, because accent means money here ----
    [t.ink, page, 3.0, 'focus ring on the page'],
    [t.ink, sheet, 3.0, 'focus ring on a bill sheet'],
    [t.ink, well, 3.0, 'focus ring against a well'],

    // --- Stamp, composited at its real .85 opacity -----------------------
    [over(t.ledger, STAMP_ALPHA, sheet), sheet, 4.5, 'Stamp SETTLED — its ink at 85%'],
    [
      over(t.ledger, STAMP_ALPHA, sheet),
      sheet,
      3.0,
      'Stamp SETTLED — its 1.5px pressed border at 85%',
    ],
    [over(t.ink2, STAMP_ALPHA, sheet), sheet, 4.5, 'Stamp PARTIAL — its ink at 85%'],
    [over(t.ink2, STAMP_ALPHA, sheet), sheet, 3.0, 'Stamp PARTIAL — its border at 85%'],

    // --- Sheet -----------------------------------------------------------
    [t.ink, sheet, 4.5, 'Sheet — its title'],
    [t.ink2, sheet, 4.5, 'Sheet — its close control'],

    // --- Avatar: the one round thing -------------------------------------
    [t.ink2, well, 4.5, 'Avatar — initials'],
  ];
};

// Hairlines and the dotted leader are decorative separators, not controls or
// text, so WCAG sets no minimum for them. They are printed anyway, because a
// separator nobody can see is still a bug — just not this gate's bug.
const informational = (t) => [
  [t.rule, grained(t.raised), 'hairline between rows'],
  [t.ruleStrong, grained(t.raised), 'the dotted leader'],
  [t.rule, grained(t.paper), 'section rule on the page'],
];

/* ------------------------------------------------------------------- run */
let failed = 0;
const worst = {};

for (const [name, t] of Object.entries(THEMES)) {
  console.log(
    `\n${name.toUpperCase()}  page ${grained(t.paper)} · sheet ${grained(t.raised)} · well ${grained(t.sunk)}  (grain composited at ${GRAIN_ALPHA})`,
  );

  for (const [fg, bg, min, what] of pairs(t)) {
    const r = ratio(fg, bg);
    const ok = r >= min;
    if (!ok) failed++;
    else if (!worst[name] || r - min < worst[name].margin) {
      worst[name] = { margin: r - min, r, min, what, fg, bg };
    }
    console.log(
      `  ${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)}:1  (needs ${min.toFixed(1)})  ${what}` +
        `  ${fg} on ${bg}`,
    );
  }

  for (const [fg, bg, what] of informational(t)) {
    console.log(`  --   ${ratio(fg, bg).toFixed(2).padStart(5)}:1  (no minimum)  ${what}`);
  }
}

console.log('');
for (const [name, w] of Object.entries(worst)) {
  console.log(
    `${name}: thinnest passing pair ${w.r.toFixed(2)}:1 against ${w.min.toFixed(1)} — ${w.what}`,
  );
}

console.log(failed ? `\n${failed} pair(s) below AA.` : '\nAll pairs clear AA.');
process.exit(failed ? 1 : 0);
