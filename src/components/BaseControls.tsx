/**
 * The basic controls in one line, under the journey strip. It also describes the game area for screen readers
 * (`aria-describedby="play-controls"`); the full list is in the Info dialog.
 */
export function BaseControls({ touch }: { touch: boolean }) {
  return (
    <p id="play-controls" className="base-controls">
      {touch ? (
        <>Joystick: walk or drive · Go in: tap at a stop · More in Info</>
      ) : (
        <>
          <kbd>←</kbd> <kbd>→</kbd> move · <kbd>↑</kbd> <kbd>↓</kbd> step · <kbd>E</kbd> go in, drive, ask ·{' '}
          <kbd>Esc</kbd> back · More in Info
        </>
      )}
    </p>
  )
}
