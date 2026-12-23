/**
 * One person on the chase list: what they owe, how long they have owed it,
 * and the button that chases them.
 *
 * Remind sits ON the row rather than behind a tap into a detail screen. That
 * is the whole point of the screen: chasing someone was four taps from
 * opening the app (Home, People, the person, Remind) and is now one. A row
 * you can act on is worth more than a row you can read.
 *
 * The age is the only coloured thing here, and it is never colour alone —
 * the dot sits next to the number of days, and the list is ordered
 * oldest-first whether or not the colour is perceivable. See utils/age.js.
 */
import Leader from './ui/Leader.jsx';
import { ageBand, ageLabel } from '../utils/age.js';
import { nudgeNote } from '../utils/nudges.js';
import { formatCurrency } from '../utils/format.js';

export default function ChaseRow({ person, amount, days, nudgedAt, onRemind }) {
  const band = ageBand(days);
  const note = nudgeNote(nudgedAt);

  return (
    <div className="chase">
      <div className="chase__head">
        <span className="chase__name">{person.name}</span>
        <Leader />
        <span className="chase__figure figure">{formatCurrency(amount)}</span>
      </div>

      <div className="chase__foot">
        <span className={`age age--${band ?? 'calm'}`}>
          {/* Decorative: the words beside it already say the age, so a
              screen reader announcing "bullet" on every row is pure noise. */}
          {band !== 'calm' && <span className="age__dot" aria-hidden="true" />}
          {/* One flex child, not three. The dot is spaced by the flex gap;
              everything after it is a single run of text, or the gap lands
              between "16 days" and the "·" that is joining it to the note. */}
          <span className="age__text">
            {ageLabel(days)}
            {note ? <span className="age__note">{` · ${note.toLowerCase()}`}</span> : null}
          </span>
        </span>

        <button
          type="button"
          className={`chase__remind chase__remind--${band ?? 'calm'}`}
          onClick={onRemind}
        >
          Remind
          <span className="u-sr-only"> {person.name}</span>
        </button>
      </div>
    </div>
  );
}
