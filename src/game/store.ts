import { createStore } from 'zustand/vanilla'
import type { Vec3 } from './levels/layout.ts'

export interface GameState {
  player: Vec3
  grounded: boolean
  respawns: number
}

/** Game state shared between the 3D world and the HTML around it (panels, HUD in later steps). */
export const gameStore = createStore<GameState>(() => ({ player: [0, 0, 0], grounded: false, respawns: 0 }))

declare global {
  interface Window {
    /** Read-only hook for end-to-end tests. */
    __aboutMeGame?: { player: () => Vec3; grounded: () => boolean; respawns: () => number }
  }
}

if (typeof window !== 'undefined') {
  window.__aboutMeGame = {
    player: () => gameStore.getState().player,
    grounded: () => gameStore.getState().grounded,
    respawns: () => gameStore.getState().respawns,
  }
}
