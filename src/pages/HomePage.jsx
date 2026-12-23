import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings } from 'lucide-react';
import { useAppContext } from '../store/AppContext';
import { formatCurrency, formatRelativeDate } from '../utils/format';
import { sortBillsByDate } from '../utils/bills';
import { oldestDebtDays } from '../utils/age';
import { isSettled } from '../utils/split';
import Button from '../components/ui/Button';
import Row from '../components/ui/Row';
import ChaseRow from '../components/ChaseRow';
import BillDetailModal from '../components/BillDetailModal';
import SettingsModal from '../components/SettingsModal';
import ShareSheet from '../components/ShareSheet';
import SuggestionRow from '../components/SuggestionRow';
import DuePrompt from '../components/recurring/DuePrompt';
import SelfIdentityBanner from '../components/SelfIdentityBanner';
import Toast from '../components/Toast';
import '../components/shell.css';

/**
 * How many people the chase list shows before it defers to People.
 *
 * Three, so the primary action stays on the first screen. The list is the
 * reason to open the app, but "Start a split" is the reason to open it at a
 * table, and an unbounded list would push that button off the bottom the
 * week four people happen to owe you. The rest are one tap away, already
 * sorted the same way.
 */
const CHASE_SHOWN = 3;

export default function HomePage() {
  const navigate = useNavigate();
  const {
    bills, people, balances, meId, totalOwedToYou, credits,
    unpaidBillShares, nudges, recordNudge, buildShareText,
  } = useAppContext();
  const [detailBillId, setDetailBillId] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [remindWho, setRemindWho] = useState(null);
  const [toast, setToast] = useState('');
  // Pinned once per mount, the same way SuggestionRow and DuePrompt do it: an
  // age read fresh on every render is an impure read, and a row that silently
  // ticked from "6 days" to "7 days" mid-interaction would recolour itself
  // under the user's thumb.
  const [now] = useState(() => Date.now());

  /**
   * Who owes you, oldest debt first.
   *
   * Age, not amount. The figure is right there to be read, and a ₱200 debt
   * from three weeks ago is a problem in a way a ₱3,000 one from last night
   * is not. Ties break on size, then on name, so the order is total and the
   * list cannot reshuffle itself between renders.
   */
  const chase = useMemo(() => people
    .filter((p) => p.id !== meId && (balances[p.id] || 0) > 0 && !isSettled(balances[p.id]))
    .map((person) => ({
      person,
      amount: balances[person.id] || 0,
      days: oldestDebtDays(unpaidBillShares?.[person.id] || [], now),
    }))
    .sort((a, b) => (b.days ?? 0) - (a.days ?? 0)
      || b.amount - a.amount
      || a.person.name.localeCompare(b.person.name)),
  [people, meId, balances, unpaidBillShares, now]);

  const shown = chase.slice(0, CHASE_SHOWN);
  const waiting = chase.filter((c) => (c.days ?? 0) >= 7).length;

  // Money that has come in and has nothing yet to be applied to: someone paid
  // ahead, or the split they paid for was deleted. It is real money sitting in
  // the ledger, and no screen said so.
  const holding = useMemo(
    () => people
      .map((p) => ({ person: p, amount: credits[p.id] || 0 }))
      .filter((c) => c.amount > 0 && !isSettled(c.amount)),
    [people, credits],
  );

  // Through the shared selector in utils/bills.js — the one place this
  // ordering is defined, so History cannot drift away from it again.
  const recent = useMemo(() => sortBillsByDate(bills).slice(0, 6), [bills]);

  // The one-person message, not the group one. Passing a single name as the
  // group's label produced "Rafael Santos, still open: Rafael Santos: ₱930" —
  // the name twice, in a message you cannot edit once it is in a group chat.
  const buildReminderBody = useCallback(
    (options) => (remindWho ? buildShareText(remindWho.id, options) : ''),
    [buildShareText, remindWho],
  );

  const note = () => {
    if (bills.length === 0) return 'Nothing split yet.';
    if (chase.length === 0) return `Everyone has settled up across ${bills.length} ${bills.length === 1 ? 'split' : 'splits'}.`;
    const who = `${chase.length} ${chase.length === 1 ? 'person' : 'people'}`;
    if (waiting === 0) return `${who}, all within the week.`;
    if (waiting === chase.length) return `${who}, ${chase.length === 1 ? 'waiting' : 'all waiting'} over a week.`;
    return `${who}. ${waiting} ${waiting === 1 ? 'has' : 'have'} been waiting over a week.`;
  };

  return (
    <>
      <main className="app__main">
        <div className="column">
          <header className="masthead">
            <h1 className="masthead__mark">Splurge</h1>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings size={20} strokeWidth={1.5} aria-hidden="true" />
              <span className="u-sr-only">Settings</span>
            </button>
          </header>

          <SelfIdentityBanner />

          {/* The one display moment in the product, and the only place the
              serif gets to be this big. Ink, not an accent: the figure is
              the answer to the question, not a warning. */}
          <section className="balance section" aria-labelledby="balance-label">
            <h2 className="section__label" id="balance-label">
              You are owed
            </h2>
            <span className="figure figure--hero balance__figure">
              {formatCurrency(totalOwedToYou)}
            </span>
            <p className="balance__note">{note()}</p>
          </section>

          {/* Above the chase list, because a split that has come round is a
              thing to decide now, where the list below is a standing state. */}
          <DuePrompt
            onLogged={(title) => {
              setToast(`${title} logged`);
              setTimeout(() => setToast(''), 2200);
            }}
          />

          {chase.length > 0 && (
            <section className="section" aria-labelledby="chase-label">
              <h2 className="section__label" id="chase-label">
                Oldest first
              </h2>
              <ul className="chase-list">
                {shown.map((c) => (
                  <li key={c.person.id}>
                    <ChaseRow
                      person={c.person}
                      amount={c.amount}
                      days={c.days}
                      nudgedAt={nudges?.[c.person.id]}
                      onRemind={() => setRemindWho(c.person)}
                    />
                  </li>
                ))}
              </ul>
              {chase.length > shown.length && (
                <Button
                  variant="quiet"
                  block
                  className="section__more"
                  onClick={() => navigate('/people')}
                >
                  All {chase.length} who owe you
                </Button>
              )}
            </section>
          )}

          <SuggestionRow
            onLogged={(title) => {
              setToast(`${title} logged`);
              setTimeout(() => setToast(''), 2200);
            }}
          />

          {/* The primary action of the entire app. It shipped as a 40.7 ×
              13.8px text link in a row of metadata; it is now the one solid
              button on the screen, at the full width of the column. */}
          <Button
            variant="solid"
            block
            className="home__cta"
            onClick={() => navigate('/new-bill')}
          >
            Start a split
          </Button>

          {holding.length > 0 && (
            <section className="section" aria-labelledby="credits-label">
              <h2 className="section__label" id="credits-label">
                Received, not yet applied
              </h2>
              <ul>
                {holding.map(({ person, amount }) => (
                  <li key={person.id}>
                    <Row
                      name={person.name}
                      note="Covers their next split"
                      figure={formatCurrency(amount)}
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {bills.length === 0 ? (
            <section className="teach" aria-labelledby="teach-label">
              <h2 className="section__label" id="teach-label">
                How a split works
              </h2>
              <ol className="teach__steps">
                <li>Scan the receipt, or type the items in by hand.</li>
                <li>Tap who is on each item. The math is ours.</li>
                <li>Send each person their share, then tick them off as they pay.</li>
              </ol>
              <p className="u-ink-3">
                Everything stays on this phone. Nothing is uploaded.
              </p>
            </section>
          ) : (
            <section className="section" aria-labelledby="recent-label">
              <h2 className="section__label" id="recent-label">
                Recent splits
              </h2>
              <ul>
                {recent.map((bill) => (
                  <li key={bill.id}>
                    <Row
                      name={bill.title}
                      note={`${formatRelativeDate(bill.date)} · ${bill.items.length} ${bill.items.length === 1 ? 'item' : 'items'}`}
                      figure={formatCurrency(bill.total || 0)}
                      onClick={() => setDetailBillId(bill.id)}
                    />
                  </li>
                ))}
              </ul>
              {bills.length > recent.length && (
                <Button
                  variant="quiet"
                  block
                  className="section__more"
                  onClick={() => navigate('/history')}
                >
                  See all {bills.length} splits
                </Button>
              )}
            </section>
          )}
        </div>
      </main>

      <BillDetailModal billId={detailBillId} onClose={() => setDetailBillId(null)} />

      {/* One person, straight from the row. Same sheet People uses, same
          record of who was chased — a reminder sent from here must count
          exactly as one sent from there, or the age note starts lying. */}
      <ShareSheet
        open={!!remindWho}
        title={remindWho ? `Remind ${remindWho.name}` : 'Remind'}
        actionLabel="Send reminder"
        buildText={buildReminderBody}
        fields={['showPaid', 'showPayInfo']}
        nudgeIds={remindWho ? [remindWho.id] : []}
        onSent={recordNudge}
        onClose={() => setRemindWho(null)}
      />

      <Toast message={toast} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  );
}
