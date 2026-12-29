import { useSyncExternalStore } from 'react'
import { soundOn } from './sound.ts'

// The game's spoken lines: recorded files in `src/assets/speech/<key>.mp3` (script: docs/speech-lines.md), played one
// at a time, only with Sound on. While a line plays its text shows as a caption. A line with no file yet plays nothing
// (and requests nothing), but the caption still shows for about as long as the line would take to say.

export interface Caption {
  key: string
  text: string
}

let caption: Caption | null = null
let audio: HTMLAudioElement | null = null
let timer: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()
const emit = () => {
  for (const l of listeners) l()
}

/** Roughly how long a line takes to say (about 15 characters a second), plus a pause to finish reading it. */
export const readingTime = (text: string) => 1500 + text.length * 65

// Only the files that exist get a URL (built into assets/ with a hashed name, under the site's base).
const files = import.meta.glob<string>('../assets/speech/*.mp3', { eager: true, query: '?url', import: 'default' })

/** The URL of a line's recording, or undefined if it has none yet. */
export const speechUrl = (key: string): string | undefined => files[`../assets/speech/${key}.mp3`]

/** Stops the line playing now (if any) and hides its caption. */
export function hush(key?: string) {
  if (!caption || (key && caption.key !== key)) return
  clearTimeout(timer)
  audio?.pause()
  audio = null
  caption = null
  emit()
}

/** Says a line (stopping the one before), if Sound is on. */
export function say(key: string, text: string) {
  if (!soundOn()) return
  hush()
  caption = { key, text }
  emit()
  const done = () => {
    if (caption?.key === key) hush()
  }
  timer = setTimeout(done, readingTime(text))
  const url = speechUrl(key)
  if (!url || typeof Audio === 'undefined') return
  try {
    const a = new Audio(url)
    audio = a
    // The recording sets the caption's time once it starts; until then (or without a file) the reading time does.
    a.addEventListener('playing', () => {
      if (audio !== a) return
      clearTimeout(timer)
      a.addEventListener('ended', () => audio === a && setTimeout(done, 600))
    })
    a.addEventListener('error', () => audio === a && (audio = null))
    void a.play()?.catch(() => {
      if (audio === a) audio = null
    })
  } catch {
    audio = null
  }
}

const said = new Set<string>()

/** Says a line once per visit: a building's line doesn't repeat when you come back. */
export function sayOnce(key: string, text: string) {
  if (said.has(key) || !soundOn()) return
  said.add(key)
  say(key, text)
}

/** Forgets what was said (tests). */
export function resetVoice() {
  said.clear()
  hush()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useCaption = (): Caption | null => useSyncExternalStore(subscribe, () => caption, () => null)
