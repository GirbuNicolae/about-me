import { describe, expect, it } from 'vitest'
import { journey, type RoomTheme, segmentNotes, segmentTech } from '../../content.ts'
import { blocked, defaultTheme, ITEM_REACH, itemNear, outOfDoor, ROOM, type Room, roomFor, roomStep, SLOTS, slotsFor } from './rooms.ts'

const stops = journey.flatMap((leg) => leg.segments)
const rooms = stops.map((s) => ({
  id: s.id,
  tech: segmentTech(s),
  notes: segmentNotes(s),
  room: roomFor(s.building.room ?? defaultTheme(s.building.kind), segmentTech(s), segmentNotes(s)),
}))

/** Every free cell reachable on foot from the entry (a 0.1 m grid). */
function reachable(room: Room) {
  const step = 0.1
  const key = (x: number, z: number) => `${Math.round(x / step)},${Math.round(z / step)}`
  const seen = new Set<string>([key(...room.entry)])
  const queue: [number, number][] = [room.entry]
  while (queue.length) {
    const [x, z] = queue.pop()!
    for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
      const nx = x + dx
      const nz = z + dz
      if (Math.abs(nz) > ROOM.depth / 2 || blocked(room, nx, nz) || seen.has(key(nx, nz))) continue
      seen.add(key(nx, nz))
      queue.push([nx, nz])
    }
  }
  return { has: (x: number, z: number) => seen.has(key(x, z)) }
}

describe('the rooms', () => {
  it('every building has its own theme', () => {
    const themes = rooms.map((r) => r.room.theme)
    expect(new Set<RoomTheme>(themes).size).toBe(themes.length)
  })

  it('has a spot for each highlight (or line about me) and each technology, each one reachable on foot from the door', () => {
    for (const { id, tech, notes, room } of rooms) {
      expect(room.items.map((i) => i.note), id).toEqual([...notes.map((n) => n.text), ...tech.map((t) => t.note)].slice(0, SLOTS.length))
      expect(new Set(room.items.map((i) => i.id)).size, `${id} ids`).toBe(room.items.length)
      const free = reachable(room)
      expect(blocked(room, ...room.entry), `${id} entry`).toBe(false)
      for (const item of room.items) {
        expect(blocked(room, ...item.spot), `${id} ${item.name}`).toBe(false)
        expect(free.has(...item.spot), `${id} ${item.name} reachable`).toBe(true)
        expect(itemNear(room, item.spot)?.id).toBe(item.id)
      }
      // The people stand clear of the door.
      for (const p of room.people) expect(Math.hypot(p.x - room.entry[0], p.z - room.entry[1]), `${id} person`).toBeGreaterThan(1.5)
    }
  })

  it('fits every stop: no more than a room has places for', () => {
    for (const { id, tech, notes } of rooms) expect(notes.length + tech.length, id).toBeLessThanOrEqual(SLOTS.length)
  })

  it('spreads a few things round the room, in walking order, each in its own place', () => {
    for (let n = 1; n <= SLOTS.length; n++) {
      const slots = slotsFor(n)
      expect(slots).toHaveLength(n)
      expect(new Set(slots).size).toBe(n)
      expect([...slots].sort((a, b) => a - b)).toEqual(slots)
      expect(Math.max(...slots)).toBeLessThan(SLOTS.length)
    }
    expect(slotsFor(1)).toEqual([7])
  })

  it('labels the highlights by number and the technologies by name', () => {
    const { room, notes } = rooms.find((r) => r.notes.length > 1 && r.tech.length > 0)!
    const first = room.items[0]
    expect(first.kind).toBe('note')
    expect(first.label).toBe(`1 of ${notes.length}`)
    expect(first.name).toBe(notes[0].title)
    const tech = room.items.find((i) => i.kind === 'tech')!
    expect(tech.label).toBe(tech.name)
  })

  it('shows nothing away from the items', () => {
    const { room } = rooms.find((r) => r.tech.length > 0)!
    expect(itemNear(room, room.entry)).toBeNull()
    expect(ITEM_REACH).toBeLessThan(2)
  })

  it('walking slides along walls and leaves through the door', () => {
    const { room } = rooms[0]
    // Into the back wall: stays inside.
    let p = room.entry
    for (let i = 0; i < 400; i++) p = roomStep(room, p, { x: 0, z: -1 }, 1 / 30)
    expect(p[1]).toBeGreaterThan(-ROOM.depth / 2)
    // Out of the door (straight ahead from the entry, +z).
    p = room.entry
    for (let i = 0; i < 60 && !outOfDoor(p); i++) p = roomStep(room, p, { x: 0, z: 1 }, 1 / 30)
    expect(outOfDoor(p)).toBe(true)
  })
})
