import { useSyncExternalStore } from 'react'
import type { SoundEngine } from '../audio/engine.ts'

// The game's sound: off until the visitor turns it on (the toolbar's Sound button), and remembered. The sounds are
// made in the browser (Web Audio, no files): the engine is its own small chunk, loaded the first time sound is on.

const KEY = 'sound'

function saved(): boolean {
  try {
    return localStorage.getItem(KEY) === 'on'
  } catch {
    return false
  }
}

let on = typeof window === 'undefined' ? false : saved()
let engine: SoundEngine | null = null
let loading: Promise<SoundEngine | null> | null = null
const listeners = new Set<() => void>()

export const soundOn = () => on

/** The engine, once loaded and sound is on (else null: callers then play nothing). */
export const soundEngine = (): SoundEngine | null => (on ? engine : null)

/** Loads the engine (once). Called on the click that turns sound on, which lets the browser start audio. */
function load(): Promise<SoundEngine | null> {
  loading ??= import('../audio/engine.ts').then(
    (m) => (engine = m.createSoundEngine()),
    () => null,
  )
  return loading
}

/** Turns sound on or off, remembers it, and tells every subscriber (the button, the game). */
export function setSound(next: boolean) {
  on = next
  try {
    localStorage.setItem(KEY, next ? 'on' : 'off')
  } catch {
    // Not remembered, but still applied.
  }
  if (next) void load().then((e) => e?.resume())
  else engine?.suspend()
  for (const l of listeners) l()
}

/**
 * Sound was left on last visit: the engine loads, but browsers keep it silent until the visitor first presses a key
 * or taps (then it resumes).
 */
export function resumeOnFirstInput() {
  if (!on || typeof window === 'undefined') return
  const resume = () => {
    window.removeEventListener('pointerdown', resume)
    window.removeEventListener('keydown', resume)
    if (on) void load().then((e) => e?.resume())
  }
  window.addEventListener('pointerdown', resume)
  window.addEventListener('keydown', resume)
}

/** A short UI click (buttons in the game), when sound is on. */
export const tick = () => soundEngine()?.tick()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useSound = (): boolean => useSyncExternalStore(subscribe, soundOn, () => false)
