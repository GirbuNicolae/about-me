import { setTheme, useTheme } from '../lib/theme.ts'

/** The light/dark switch in the header: a toggle button (pressed = dark), which also makes it night in the game. */
export function ThemeToggle() {
  const dark = useTheme() === 'dark'
  return (
    <button type="button" className="theme-toggle" aria-pressed={dark} onClick={() => setTheme(dark ? 'light' : 'dark')}>
      <span aria-hidden="true" className="theme-toggle-icon">
        {dark ? '☾' : '☀'}
      </span>
      Dark mode
    </button>
  )
}
