import { describe, expect, it } from 'vitest'
import { journey, type RoomTheme, segmentTech } from '../../content.ts'
import { blocked, defaultTheme, ITEM_REACH, itemNear, outOfDoor, ROOM, type Room, roomFor, roomStep } from './rooms.ts'

const stops = journey.flatMap((leg) => leg.segments)
const rooms = stops.map((s) => ({ id: s.id, tech: segmentTech(s), room: roomFor(s.building.room ?? defaultTheme(s.building.kind), segmentTech(s)) }))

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

  it('has one item per technology, each one reachable on foot from the door', () => {
    for (const { id, tech, room } of rooms) {
      expect(room.items.map((i) => i.name), id).toEqual(tech.map((t) => t.name))
      const free = reachable(room)
      expect(blocked(room, ...room.entry), `${id} entry`).toBe(false)
      for (const item of room.items) {
        expect(blocked(room, ...item.spot), `${id} ${item.name}`).toBe(false)
        expect(free.has(...item.spot), `${id} ${item.name} reachable`).toBe(true)
        expect(itemNear(room, item.spot)?.name).toBe(item.name)
      }
    }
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
