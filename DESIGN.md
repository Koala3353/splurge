# Splurge — Design System

**World:** Receipt paper. **Mode:** Operate. **Committed:** 2026-11-26.
This file is the contract. Components do not invent values; they consume tokens declared here.

---

## The idea

A bill splitter should feel like the thing it replaces: the paper receipt lying on the table between five people.

Not skeuomorphism — no torn-paper images, no curling drop-shadowed corners, no faux crumple. We take the *grammar* of a printed receipt and use it as interface structure:

- a **narrow column** (receipts are 58–80mm wide — natively mobile)
- **monospaced figures** in a right-aligned money column
- **dotted leaders** running from an item's name to its price
- **hairline rules** that separate, instead of boxes that contain
- **stamps** for status, instead of pills for status
- the quiet authority of a document that has already been printed

### Why this direction and not another

1. **It is product-specific.** No unrelated app could wear it unchanged — which is exactly the test the previous surface failed.
2. **It is structurally opposed to every AI tell.** No glass, no blur, no gradient, no indigo/violet, no three equal cards, no pill badges, no rounded-rect-with-border-and-shadow. Those patterns are not *banned* here; there is simply nowhere for them to sit.
3. **Mono is earned, not worn.** The craft floor refuses monospace as a costume for "technical". Here it carries money — measurement — which is precisely the case it is for.
4. **Paper has tooth.** A receipt is a physical object, which licenses grain, pressure and ink behaviour as real material properties rather than decoration.

### The use scene decides the default

This app opens at a restaurant table, at night, in dim light, on a phone held one-handed while four people watch. **Dark is not an afterthought mode — it is the primary scene.** Light mode is the morning-after scene: settling up, checking balances, at a desk.

So dark is designed first as *ink on carbon*, and light second as *ink on paper*. Neither is a tinted inversion of the other.

---

## Color

One gray family, and it is **cool**. The neutrals used to carry a trace of yellow-red; they no longer do, because the scheme below leans on amber and red to mean something and a warm charcoal made both of them read as part of the background.

### Dark — "carbon"

The primary scene: a restaurant table, at night, a phone held one-handed while four people watch.

| Token | Value | Job |
|---|---|---|
| `--paper` | `#0C1113` | base; cool carbon |
| `--paper-raised` | `#10171A` | the sheet |
| `--paper-sunk` | `#080C0E` | inputs, wells |
| `--ink` | `#E8E6DF` | primary |
| `--ink-2` | `#AEB7B7` | secondary |
| `--ink-3` | `#8E9A9A` | tertiary — clears 4.5:1 on `--paper` |
| `--rule` | `#1A2325` | hairlines |
| `--rule-strong` | `#2E3A3D` | section breaks |
| `--warn` | `#E0A93C` | owed over a week |
| `--stamp` | `#E0685C` | owed over a fortnight |
| `--ledger` | `#5FB98C` | settled |

### Light — "paper"

The morning-after scene: settling up at a desk. Its own decisions, not a tinted inversion — the carbon amber and green both fail AA on a light ground, so paper has its own three.

| Token | Value | Job |
|---|---|---|
| `--paper` | `#F2EEE3` | base; thermal-paper warm white. Never `#FFFFFF` |
| `--paper-raised` | `#FBF9F3` | the bill sheet, lifted off the base |
| `--paper-sunk` | `#E7E1D2` | inputs, pressed states |
| `--ink` | `#16181A` | primary text. Never `#000000` |
| `--ink-2` | `#4A4D4E` | secondary |
| `--ink-3` | `#5C5F60` | tertiary — clears 4.5:1 on all three surfaces |
| `--rule` | `#DFD9CB` | hairlines |
| `--rule-strong` | `#C8C2B4` | section breaks, the fold |
| `--warn` | `#8A6212` | owed over a week |
| `--stamp` | `#B03A48` | owed over a fortnight |
| `--ledger` | `#216044` | settled — dark enough to survive the stamp's 85% opacity |

### The two color rules

**Rule 1 — colour is time, not money.**

An amount is **ink**, at every size. The only thing in the interface that earns a hue is *how long someone has had your money*, because that is the only thing on these screens you can act on. You cannot do anything about an amount being large.

| Age | Token | Means |
|---|---|---|
| under a week | — | no colour at all |
| 7 days and over | `--age-warn` | worth a nudge |
| 14 days and over | `--age-late` | chase it today |
| settled | `--age-settled` | money in, and done |

Most rows therefore carry no colour, which is exactly what makes the two that do stand out. The bands live in `src/utils/age.js`, tested, so three components cannot disagree about when a week starts.

This replaces the previous rule, which was *"`--stamp` marks money you are owed"*. Under it ₱20 and ₱20,000 were the same red and the colour told you nothing — it marked the category, not anything you could decide about.

**Rule 2 — colour never carries a fact alone.** The number of days is always written beside the dot, and every list that uses the ramp is sorted oldest-first regardless. Someone who cannot distinguish amber from red loses an accent, never the order and never the information.

Chrome is ink and rules. That is the whole palette for every control, nav item and surface.

### Shadows

Receipts rest on a surface; they do not float. Shadows are warm-tinted, offset downward, never a zero-offset halo.

```
--shadow-sheet: 0 1px 2px rgba(60,48,32,.08), 0 8px 24px -12px rgba(60,48,32,.18);
--shadow-lift:  0 2px 4px rgba(60,48,32,.10), 0 16px 40px -16px rgba(60,48,32,.24);
```
In carbon both drop to near-black warm (`rgba(0,0,0,.5)`) and lean on `--rule` for edge definition instead.

---

## Type

Three faces, self-hosted, latin and latin-ext subsets each.

- **Instrument Serif** — the balance on Home, and every page's `h1`. Engraved and high-contrast, the way an amount is set on a banknote. The italic is the wordmark and nothing else.
- **Instrument Sans** — interface: names, labels, buttons, body.
- **IBM Plex Mono** — every number, every amount, every quantity, every machine-printed field. Always `font-variant-numeric: tabular-nums`.

A fully-mono interface would be costume, and a serif subheading every forty pixels is a magazine. Mono is reserved for what a receipt printer would have printed; the serif appears twice per screen at most.

**Both subsets are required, not an optimisation.** The peso sign is `U+20B1`, which lives in `latin-ext`. Shipping `latin` alone looks correct in every mockup and then sets every ₱ in the app from the fallback face — a Georgia peso butted against an Instrument Serif digit, overlapping, at 66px on the balance. A currency app cannot subset out its own currency.

### Scale — fixed rem, ratio ≈1.2

Replaces 28 ad-hoc sizes with seven steps. **The floor is 13px, not 11px** — the old 11px `.lab` micro-label was both the smallest type and the worst contrast in the app.

| Token | px | Use |
|---|---|---|
| `--text-micro` | 13 | labels, metadata, stamp text. **Floor.** |
| `--text-sm` | 15 | secondary rows, captions |
| `--text-base` | 17 | body, item names, inputs |
| `--text-md` | 20 | row totals, person names |
| `--text-lg` | 24 | section headings |
| `--text-xl` | 32 | bill total |
| `--text-display` | 44 | bill totals, page heroes |
| `--text-hero` | 66 | the balance figure on Home, and nothing else |

Tracking: `-0.02em` at `--text-xl` and above; `+0.14em` on mono micro-labels (receipts print loose); `0` elsewhere. Weights: 400 / 500 / 600 only — no 700, which reads as shouting on paper.

---

## Structure

### No cards

The sheet of paper is the only container, and it is usually the page itself. Rows are separated by hairlines, never boxed. Where a card seems necessary, the answer is a rule above and generous space below.

### The dotted leader — the signature move

An item row is: name, a dotted leader that absorbs all remaining width, then the price in mono, right-aligned.

```css
.leader { flex: 1; border-bottom: 1px dotted var(--rule-strong); margin: 0 .5rem .34em; }
```

This one detail does more identity work than any color choice, it is instantly legible as a receipt, and it solves the real layout problem of binding a variable-length name to a right-aligned figure.

### Radius — three values, down from thirteen

Receipts are cut, not rounded.

- `0` — sheets, rows, section edges
- `2px` — inputs, buttons, anything you press
- `999px` — avatars only

### Perforation

The top and bottom edge of a bill sheet carry a perforated cut, built with a repeating radial gradient — no image, no asset. Used **once per bill sheet**. The moment it appears on a nav bar or a settings panel it has become decoration and must come out.

### Grain

A single fixed, `pointer-events: none` overlay at ~2.5% opacity. Paper has tooth; this is what keeps large flat fields from reading as sterile vector. One element, whole app.

It is a **128px raster tile, repeated** — not a live filter. It was an inline SVG `feTurbulence` until a phone showed what that costs: a full-viewport fractal-noise filter above every scrollable region has to re-rasterise whenever compositing changes, which is every scroll, and content stayed blank for a second or more behind it. Desktop hides this completely, because it rasterises the filter once and caches it on the GPU. The tile is generated deterministically into `public/grain.png` and precached by the service worker. **No live filter may cover the viewport.**

### Spacing — 4px base, eight steps

`--space-1` … `--space-8` = 4, 8, 12, 16, 24, 32, 48, 64. The old system declared these and then used 41 ad-hoc values instead. Nothing ships a raw pixel value.

---

## Status is a stamp, not a pill

Pill badges are a category default and they are gone. Status is rendered as a rubber stamp: mono caps, `--text-micro`, letter-spaced, a 1.5px border in the status color, rotated `-4deg`, at 85% opacity, with the border very slightly broken so the ink reads as pressed rather than drawn.

`SETTLED` in `--ledger`. `PARTIAL` in `--ink-3`. Owed is not stamped — it is simply the amount in `--stamp`, because an unpaid debt is the default state of this app and does not need a label.

---

## Motion

150–250ms, state only, never decoration. Two authored moments in the whole product and no more:

1. **The stamp lands.** When a balance reaches settled, the `SETTLED` stamp scales from 1.18 → 1 with a slight rotation overshoot in ~220ms, ease-out. It is the emotional peak of the product — the moment a friend's debt closes — and it is the one place delight is spent.
2. **The sheet prints.** The review screen reveals top-to-bottom via `clip-path` over ~380ms, the way a thermal printer feeds. Once per bill, on the review step only.

Everything else: 180ms ease-out on state change. No page-load choreography; users arrive mid-task. Every one of these respects `prefers-reduced-motion`, which collapses both authored moments to an opacity fade.

---

## Icons

Lucide-everywhere is itself a recognised AI tell, and the audit found inconsistent stroke widths. Two-part answer:

- Lucide stays for the utility long tail, standardised at `strokeWidth={1.5}`, `24px`.
- The six identity-carrying glyphs — scan, split, person, settled-stamp, peso, and the nav marks — are **custom inline SVG**, drawn as single-weight ink strokes with squared caps, matching the stamp's pressed-ink logic.

Low cost, and it is the difference between a themed default set and a drawn one.

---

## Accessibility — non-negotiable, and the reason the old system failed

Everything below is a build requirement, not an aspiration. The previous system declared the right intentions and shipped the opposite; these are the specific traps.

- **Cascade order is `@layer tokens, base, components, utilities`.** The old file's a11y adaptation blocks targeted bare `:root` (0,1,0) while the light theme layers were (0,2,0), so *every* light-mode adaptation was dead. Layers make specificity irrelevant and fix six of the seven `!important`s for free.
- **Contrast:** body ≥4.5:1, large ≥3:1, **in both themes**, and `--ink-3` is checked at **4.5**, not 3.0 — it ships on 13px micro-labels, not large text. `scripts/check-contrast.mjs` must test the values components actually use, not the tokens the system wishes they used.
- **No component hardcodes a foreground.** `color: white` on a danger surface is what shipped 2.69:1 last time. Every on-color is a token.
- **Focus is visible on every interactive element, inputs included.** No rule may set `outline: none` without replacing the indicator in the same declaration. Focus ring: 2px `--ink`, 2px offset — ink, not accent, because the accent means money here.
- **Tap targets ≥44×44**, with the hit area extended by padding or a pseudo-element where the visual mark is deliberately smaller.
- **Reduced transparency / reduced motion / forced colors** all handled in the `utilities` layer so they cannot be out-specified.
- Minimum type size in the product is **13px**. There is no 11px.

---

## What this replaces

Prism — translucent glass panes over an ambient color wash, indigo chrome, mint/rose money. It is kept in git history as evidence and anti-reference, not extended. Its two stated rules were sound; its execution leaked (59 dead classes, 17 dead tokens, 28 font sizes, tinted-glass and indigo-on-money violations), and it was the fourth retheme in twenty-five commits. The sediment is not migrated. It is removed.
