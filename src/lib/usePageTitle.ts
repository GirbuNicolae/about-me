import { useEffect } from 'react'
import { profile } from '../content.ts'

/** Sets document.title as "<page> · <name>" (or just the name for the home page). */
export function usePageTitle(page?: string) {
  useEffect(() => {
    document.title = page ? `${page} · ${profile.name}` : `${profile.name}: About me`
  }, [page])
}
