import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { checkpoints, type RoomTheme, segmentNotes, segmentTech, speech } from '../content.ts'
import { constructionLevel, stepsFor } from '../audio/params.ts'
import { soundEngine, useSound } from '../lib/sound.ts'
import { useTheme } from '../lib/theme.ts'
import { defaultTheme, SLOTS } from './levels/rooms.ts'
import { gameStore } from './store.ts'
import { ASK_KIOSK_ID, type Vec3 } from './levels/layout.ts'
import { hush, sayOnce } from '../lib/voice.ts'
import { isTouchDevice } from './support.ts'

/** Rooms where people type at keyboards (their ambience has a few soft key clicks). */
const OFFICES = new Set<RoomTheme>(['agency', 'shop-dev', 'team', 'open-plan', 'it-class', 'game-studio'])
/** Further than this in one frame is a jump (fast travel, going in or out), not a step. */
const JUMP = 3

const roomTheme = (segmentId: string): RoomTheme | null => {
  const c = checkpoints.find((s) => s.id === segmentId)
  return c ? (c.building.room ?? defaultTheme(c.building.kind)) : null
}
const spotsIn = (segmentId: string) => {
  const c = checkpoints.find((s) => s.id === segmentId)
  return c ? Math.min(segmentNotes(c).length + segmentTech(c).length, SLOTS.length) : 0
}
const flat = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[2] - b[2])

/**
 * Plays the game's sounds from what happens in it (nothing, unless sound is on): footsteps as you walk (softer
 * indoors), the car's hum rising with its speed, a car door as you get in or out, a building's door as you go in or
 * out, a chime at each thing you read in a room (a short arpeggio at the last one), and the ambience: birds and a
 * breeze by day, crickets at night, a room's quiet (and its keyboards) inside. Close to the road works past the
 * finish (`worksX`, its fence), the construction site's noise.
 */
export function SoundDirector({ worksX }: { worksX: number }) {
  const on = useSound()
  const night = useTheme() === 'dark'
  const last = useRef<{ player: Vec3; room: Vec3 | null; vehicle: string; phase: string | null; read: Record<string, number> } | null>(null)
  const carried = useRef(0)

  // The ambience follows where you are and the time of day.
  useEffect(() => {
    if (!on) return
    const update = () => {
      const s = gameStore.getState()
      const engine = soundEngine()
      if (!engine) return
      if (s.inside?.phase === 'inside') engine.ambience('room', OFFICES.has(roomTheme(s.inside.segmentId) ?? 'home'))
      else engine.ambience(night ? 'night' : 'day')
    }
    update()
    const stopTimer = setInterval(update, 1000)
    const unsubscribe = gameStore.subscribe((s, p) => s.inside?.phase !== p.inside?.phase && update())
    return () => {
      clearInterval(stopTimer)
      unsubscribe()
      soundEngine()?.ambience('off')
      soundEngine()?.engine(null)
      soundEngine()?.construction(0)
    }
  }, [on, night])

  // Spoken lines (each once per visit): the intro at your first key or tap, a building's line as you get inside, the
  // hint by the first car you reach (keyboards only: touch screens walk into it), and the kiosk's line. Each stops
  // when you walk away or go back out.
  useEffect(() => {
    if (!on) {
      hush()
      return
    }
    const intro = () => sayOnce('intro', speech.intro)
    window.addEventListener('keydown', intro, { once: true })
    window.addEventListener('pointerdown', intro, { once: true })
    const keyboard = !isTouchDevice()
    const unsubscribe = gameStore.subscribe((s, p) => {
      const phase = s.inside?.phase
      if (phase !== p.inside?.phase) {
        if (phase === 'inside') {
          const stop = checkpoints.find((c) => c.id === s.inside?.segmentId)
          if (stop) sayOnce(stop.id, stop.speech)
        } else if (phase === 'leaving' && p.inside) hush(p.inside.segmentId)
      }
      if (s.nearCar !== p.nearCar) {
        if (s.nearCar && keyboard && !s.inside) sayOnce('car', speech.car)
        else if (!s.nearCar) hush('car')
      }
      if (s.nearby !== p.nearby) {
        if (s.nearby === ASK_KIOSK_ID) sayOnce('kiosk', speech.kiosk)
        else if (p.nearby === ASK_KIOSK_ID) hush('kiosk')
      }
    })
    return () => {
      window.removeEventListener('keydown', intro)
      window.removeEventListener('pointerdown', intro)
      unsubscribe()
      // Leaving the game page (or turning Sound off) stops the line playing.
      hush()
    }
  }, [on])

  useFrame((_, frameDt) => {
    const engine = soundEngine()
    const s = gameStore.getState()
    const read = s.seen
    const prev = last.current
    last.current = {
      player: s.player,
      room: s.roomPos,
      vehicle: s.vehicle,
      phase: s.inside?.phase ?? null,
      read: Object.fromEntries(Object.entries(read).map(([k, v]) => [k, v.length])),
    }
    if (!engine || !prev) return
    const dt = Math.max(frameDt, 1e-3)
    const indoors = s.inside?.phase === 'inside'

    // Footsteps: on foot on the road, or walking round a room.
    const from = indoors ? prev.room : s.inside ? null : prev.player
    const to = indoors ? s.roomPos : s.inside ? null : s.player
    const moved = from && to ? flat(from, to) : 0
    if (s.vehicle === 'walk' && moved > 0 && moved < JUMP) {
      const [steps, left] = stepsFor(carried.current, moved, indoors)
      carried.current = left
      if (steps > 0) engine.step(indoors)
    }

    // The car: its hum while driving; a door as you get in or out.
    const driving = s.vehicle !== 'walk' && !s.inside
    engine.engine(driving ? (moved < JUMP ? moved / dt : 0) : null)
    if ((prev.vehicle === 'walk') !== (s.vehicle === 'walk') && flat(prev.player, s.player) < JUMP) engine.carDoor()

    // The construction site, when you're very close to its fence (on foot or driving).
    engine.construction(s.inside ? 0 : constructionLevel(Math.abs(worksX - s.player[0])))

    // A building's door: going in, and coming back out.
    const phase = s.inside?.phase ?? null
    if (phase !== prev.phase && (phase === 'entering' || phase === 'leaving')) engine.buildingDoor()

    // A chime at each new thing read; the room's last one gets a short arpeggio.
    if (s.inside) {
      const id = s.inside.segmentId
      const now = read[id]?.length ?? 0
      if (now > (prev.read[id] ?? 0)) engine.chime(now >= spotsIn(id))
    }
  })

  return null
}
