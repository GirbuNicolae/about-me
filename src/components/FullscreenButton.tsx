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
      {active ? 'Exit full screen' : 'Full screen'}
    </button>
  )
}
