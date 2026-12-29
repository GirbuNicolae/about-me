import { useEffect, useState } from 'react'

/** Toggles the browser's full-screen mode for `target`. Renders nothing where full screen isn't supported (e.g. iPhone). */
export function FullscreenButton({ target }: { target: HTMLElement | null }) {
  const [active, setActive] = useState(false)

  useEffect(() => {
    const onChange = () => setActive(document.fullscreenElement !== null && document.fullscreenElement === target)
    onChange()
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [target])

  if (!document.fullscreenEnabled || !target) return null

  return (
    <button
      type="button"
      className="button button-small"
      onClick={() => {
        if (active) void document.exitFullscreen()
        else void target.requestFullscreen().catch(() => {})
      }}
    >
      {/* Four corners (pointing in while full screen); on phones only the icon shows, and the words stay its name. */}
      <svg className="toolbar-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" focusable="false">
        <path
          d={active ? 'M6 1v5H1M10 1v5h5M6 15v-5H1M10 15v-5h5' : 'M1 6V1h5M15 6V1h-5M1 10v5h5M15 10v5h-5'}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
        />
      </svg>
      <span className="toolbar-label">{active ? 'Exit full screen' : 'Full screen'}</span>
    </button>
  )
}
