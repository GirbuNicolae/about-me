import { useSyncExternalStore } from 'react'

/** Light or dark: the whole site, and day or night in the game. */
export type Theme = 'light' | 'dark'

const KEY = 'theme'
/** The page's background in each theme (the browser's theme-color, and the game's sky). */
export const PAGE_COLOUR: Record<Theme, string> = { light: '#f3f2ef', dark: '#131312' }

/** The saved choice, else the system's (index.html applies the same before the page paints, so it never flashes). */
export function initialTheme(): Theme {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === 'light' || saved === 'dark') return saved
  } catch {
    // Storage blocked: fall back to the system.
  }
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let current: Theme = typeof document === 'undefined' ? 'light' : initialTheme()
const listeners = new Set<() => void>()

function apply(theme: Theme) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', PAGE_COLOUR[theme])
}
apply(current)

export const getTheme = () => current

/** Switches the theme, remembers it, and tells every subscriber (the toggle, the game's lighting). */
export function setTheme(theme: Theme) {
  current = theme
  apply(theme)
  try {
    localStorage.setItem(KEY, theme)
  } catch {
    // Not remembered, but still applied.
  }
  for (const l of listeners) l()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useTheme = (): Theme => useSyncExternalStore(subscribe, getTheme, () => 'light')
