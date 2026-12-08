import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/**
 * After client-side navigation, move focus to the new page's h1 so screen reader and keyboard
 * users start at the top of the new content (and hear its title). Skipped on first load.
 */
export function RouteFocus() {
  const { pathname } = useLocation()
  // Previous pathname, not a "first render" flag: StrictMode runs effects twice on mount.
  const previous = useRef(pathname)

  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    const h1 = document.querySelector<HTMLElement>('main h1')
    if (!h1) return
    h1.setAttribute('tabindex', '-1')
    h1.focus()
  }, [pathname])

  return null
}
