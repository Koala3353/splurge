/**
 * What a split-out route shows while its chunk arrives.
 *
 * It is shaped like the page that is coming — a figure and a few receipt rows
 * — rather than a spinner in the middle of nothing. A spinner says "wait"; a
 * shape says "this is where your splits will be", and the swap to real content
 * does not move the layout under a thumb that is already reaching.
 *
 * The skeleton classes have existed in shell.css since the rebuild and nothing
 * used them, because every route was in the main bundle and there was never a
 * moment to fill. Splitting the bundle created that moment.
 */
export default function RouteFallback({ label = 'Loading', rows = 4 }) {
  return (
    <main className="app__main">
      <div className="column">
        {/* The label is for screen readers and slow connections alike: the
            region announces itself once, politely, instead of the reader
            meeting an unexplained set of empty boxes. */}
        <p className="u-sr-only" role="status">
          {label}
        </p>
        <div className="skel skel--figure" aria-hidden="true" />
        {Array.from({ length: rows }, (_, i) => (
          <div className="skel skel--row" key={i} aria-hidden="true" />
        ))}
      </div>
    </main>
  );
}
