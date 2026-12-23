import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  daysSince, oldestDebtDays, ageBand, ageLabel, WEEK_DAYS, FORTNIGHT_DAYS,
} from './age.js';

const NOW = Date.parse('2026-12-23T12:00:00Z');
const daysAgo = (n) => new Date(NOW - n * 86400000).toISOString();

describe('daysSince', () => {
  it('counts whole days back', () => {
    assert.equal(daysSince(daysAgo(0), NOW), 0);
    assert.equal(daysSince(daysAgo(1), NOW), 1);
    assert.equal(daysSince(daysAgo(16), NOW), 16);
  });

  it('floors a future date at zero rather than going negative', () => {
    // A negative age would sort to the bottom of a list ordered oldest-first,
    // which hides the row instead of showing a bill dated tomorrow.
    assert.equal(daysSince(daysAgo(-3), NOW), 0);
  });

  it('returns null for a date it cannot read', () => {
    assert.equal(daysSince(undefined, NOW), null);
    assert.equal(daysSince('not a date', NOW), null);
  });
});

describe('oldestDebtDays', () => {
  const share = (n) => ({ bill: { date: daysAgo(n) }, remaining: 100 });

  it('takes the oldest, not the newest or the first', () => {
    assert.equal(oldestDebtDays([share(2), share(16), share(9)], NOW), 16);
  });

  it('is null when nothing is owed', () => {
    assert.equal(oldestDebtDays([], NOW), null);
  });

  it('skips shares whose bill has no readable date', () => {
    assert.equal(oldestDebtDays([{ bill: {} }, share(4)], NOW), 4);
  });

  it('survives a hand-edited backup with holes in it', () => {
    assert.equal(oldestDebtDays([null, undefined, share(3)], NOW), 3);
  });
});

describe('ageBand', () => {
  it('is calm under a week', () => {
    assert.equal(ageBand(0), 'calm');
    assert.equal(ageBand(6), 'calm');
  });

  it('warns ON the seventh day, not after it', () => {
    // Rounding a week down to six days of silence is how a reminder gets
    // forgotten for another week.
    assert.equal(ageBand(WEEK_DAYS), 'warn');
    assert.equal(ageBand(13), 'warn');
  });

  it('is late on the fortnight itself', () => {
    assert.equal(ageBand(FORTNIGHT_DAYS), 'late');
    assert.equal(ageBand(400), 'late');
  });

  it('is null when there is no debt to age', () => {
    assert.equal(ageBand(null), null);
    assert.equal(ageBand(undefined), null);
    assert.equal(ageBand(NaN), null);
  });
});

describe('ageLabel', () => {
  it('says the near end in words', () => {
    assert.equal(ageLabel(0), 'Today');
    assert.equal(ageLabel(1), 'Yesterday');
  });

  it('counts days past that', () => {
    assert.equal(ageLabel(2), '2 days');
    assert.equal(ageLabel(16), '16 days');
  });

  it('is empty, not a dash, when there is nothing to say', () => {
    assert.equal(ageLabel(null), '');
  });
});
