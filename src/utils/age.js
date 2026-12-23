// How long someone has had your money.
//
// This is the whole colour scheme of the app, so it lives in one tested place
// rather than as a ternary inside three components.
//
// The first design coloured every amount by the largest banknote inside it —
// ₱1,560 blue because a thousand-peso note is blue. It looked good and told
// you nothing you could act on: you cannot do anything about an amount being
// large, and the hue competed with the only signal on the screen that is
// actionable. What you act on is age. A ₱200 debt from three weeks ago is a
// problem; a ₱3,000 one from last night is not.
//
// So: hue means time, and nothing else means hue.
//
//   under a week      no colour at all
//   over a week       --age-warn   worth a nudge
//   over a fortnight  --age-late   chase it today
//   settled           --age-settled
//
// Most rows therefore carry no colour, which is exactly what makes the two
// that do stand out. The band is always rendered beside the number of days,
// never instead of it, and the list is sorted oldest-first regardless — so
// someone who cannot tell amber from red loses an accent, never the order.
//
// This file deliberately does NOT use billTime() from bills.js, which is the
// obvious thing to reach for. billTime resolves an unreadable date to 0 — the
// oldest possible split — because it feeds a comparator and the oldest-first
// payment allocation, where NaN would make the sort unstable and change which
// split someone's money paid off. Correct there, wrong here: an age built on
// it reads a bill with a missing date as 20,810 days old, which would pin a
// permanent red row to the top of the chase list and never clear. Age needs
// "I cannot tell", and that is null.
const DAY = 86400000;

/** Over a week. Long enough that a second message is a normal thing to send. */
export const WEEK_DAYS = 7;

/** Over a fortnight. Long enough that it is now a thing you have to do. */
export const FORTNIGHT_DAYS = 14;

/**
 * Whole days since a bill, floored at zero.
 *
 * Floored because a clock skew or a bill dated tomorrow should read as today,
 * not as a negative age that would sort to the bottom of the chase list and
 * hide the row.
 */
export function daysSince(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return null;
  return Math.max(0, Math.floor((now - t) / DAY));
}

/**
 * The age of the OLDEST unpaid split a person is on.
 *
 * Takes `unpaidBillShares[personId]` straight from the store, which is
 * already settlement-aware: a split they have paid off is not in it, so a
 * long-settled dinner cannot keep colouring someone red forever.
 *
 * Returns null when they owe nothing, which is not the same as zero days.
 */
export function oldestDebtDays(shares = [], now = Date.now()) {
  let oldest = null;
  for (const share of shares) {
    const days = daysSince(share?.bill?.date, now);
    if (days === null) continue;
    if (oldest === null || days > oldest) oldest = days;
  }
  return oldest;
}

/**
 * Which band an age falls in: 'calm' | 'warn' | 'late', or null for no debt.
 *
 * The boundaries are inclusive of the threshold — day 7 is already a warning,
 * not "nearly one". Rounding a week down to six days of silence is how a
 * reminder gets forgotten for another week.
 */
export function ageBand(days) {
  if (days === null || days === undefined || !Number.isFinite(days)) return null;
  if (days >= FORTNIGHT_DAYS) return 'late';
  if (days >= WEEK_DAYS) return 'warn';
  return 'calm';
}

/**
 * The age said the way a person says it.
 *
 * Plain words at the near end, because "0 days" and "1 day" are things no one
 * says out loud, and the near end is where most rows live.
 */
export function ageLabel(days) {
  if (days === null || days === undefined || !Number.isFinite(days)) return '';
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return `${days} days`;
}
