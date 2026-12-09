// The room inside each building: its furniture (by the building's theme), what you can't walk through, and an item
// for each technology used there. Pure data (tested without WebGL); Interior.tsx draws it and walks you around it.
// Seen from above at the road camera's angle, so it has no ceiling and low walls.
import type { RoomTheme, Tech } from '../../content.ts'
import type { Part } from './buildings.ts'
import type { Vec3 } from './layout.ts'

/** The room's inside size: x across, z deep (its open front, with the door, faces +z, towards the camera). */
export const ROOM = { width: 10, depth: 8, wall: 1.1 }
/** How close to an item (its spot in front of it) you need to be for its name to show. */
export const ITEM_REACH = 1.3
/** The walker's radius, kept clear of walls and furniture. */
export const WALKER_RADIUS = 0.3
/** Walking speed in the room (m/s): a little slower than outside. */
export const ROOM_WALK_SPEED = 3.2

/** Ground rectangle you can't walk through: centre (x, z) and half sizes. */
export interface Obstacle {
  x: number
  z: number
  hx: number
  hz: number
}

/** A technology's item: where it stands, the spot in front of it where its name shows, and where the pill floats. */
export interface RoomItem extends Tech {
  /** Where you stand to look at it (room coordinates, on the floor). */
  spot: [number, number]
  /** Where its name floats (room coordinates). */
  top: Vec3
}

export interface Room {
  theme: RoomTheme
  parts: Part[]
  obstacles: Obstacle[]
  items: RoomItem[]
  /** Where you appear, just inside the door (room coordinates, on the floor). */
  entry: [number, number]
}

const W = ROOM.width / 2
const D = ROOM.depth / 2

const FLOOR: Record<RoomTheme, string> = {
  home: '#d9c7ae',
  classroom: '#cdbfa8',
  lecture: '#c9c3b8',
  agency: '#d6d0c6',
  'shop-dev': '#d3d6d0',
  'game-studio': '#c8c2cc',
  'it-class': '#d0cbc0',
  team: '#d2cdc4',
  'open-plan': '#e2e0da',
  kids: '#dfd6c2',
  meeting: '#d8d2c8',
}
const WALL = '#ece9e3'
const WOOD = '#b08a64'
const DARK = '#3a3834'
const SCREEN = '#9fb4c7'
const FABRIC = '#8d9aa6'

/** A pale colour for each technology's screen, picked from its name (stable, no logos). */
const TECH_COLOURS = ['#a9c4a0', '#c4b0d8', '#e0c38c', '#9fc0d8', '#d8a6a0', '#a6cfc6', '#cfc59a', '#b9b3e0']
export function techColour(name: string) {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return TECH_COLOURS[h % TECH_COLOURS.length]
}

const box = (size: Vec3, position: Vec3, colour: string): Part => ({ shape: 'box', size, position, colour })

/** A table (or desk) w × d, top at `h`, and the ground it blocks. */
function table(x: number, z: number, w: number, d: number, h = 0.75, colour = WOOD): { parts: Part[]; obstacle: Obstacle } {
  const legs = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => box([0.07, h, 0.07], [x + sx * (w / 2 - 0.08), h / 2, z + sz * (d / 2 - 0.08)], colour)))
  return { parts: [box([w, 0.06, d], [x, h, z], colour), ...legs], obstacle: { x, z, hx: w / 2, hz: d / 2 } }
}

/** A chair facing along `facing` (+1: towards +z). Small: walked round, not blocking. */
const chair = (x: number, z: number, facing = 1, colour = DARK): Part[] => [
  box([0.42, 0.06, 0.42], [x, 0.45, z], colour),
  box([0.42, 0.45, 0.06], [x, 0.7, z - facing * 0.2], colour),
]

/** A screen standing on something at height `h`, facing +z (or turned by `facing`: 'x+' / 'x-' face along x). */
function screen(x: number, z: number, h: number, colour: string, facing: 'z' | 'x+' | 'x-' = 'z', w = 0.8): Part[] {
  const along = facing === 'z'
  const frame = along ? ([w, 0.5, 0.05] as Vec3) : ([0.05, 0.5, w] as Vec3)
  const glass = along ? ([w - 0.08, 0.42, 0.02] as Vec3) : ([0.02, 0.42, w - 0.08] as Vec3)
  const dx = facing === 'x+' ? 0.03 : facing === 'x-' ? -0.03 : 0
  return [
    box([0.06, 0.25, 0.06], [x, h + 0.12, z], DARK),
    box(frame, [x, h + 0.5, z], DARK),
    box(glass, [x + dx, h + 0.5, z + (along ? 0.03 : 0)], colour),
  ]
}

/** A low wall section from (x1, z1) to (x2, z2), axis-aligned, and the ground it blocks. */
function wall(x1: number, z1: number, x2: number, z2: number, h = ROOM.wall): { parts: Part[]; obstacle: Obstacle } {
  const x = (x1 + x2) / 2
  const z = (z1 + z2) / 2
  const sx = Math.max(Math.abs(x2 - x1), 0.15)
  const sz = Math.max(Math.abs(z2 - z1), 0.15)
  return { parts: [box([sx, h, sz], [x, h / 2, z], WALL)], obstacle: { x, z, hx: sx / 2, hz: sz / 2 } }
}

/**
 * Where the technology items stand: along the back wall first, then down the side walls. Each slot is a desk against
 * the wall with the item on it; `spot` is where you stand, in front of it.
 */
const SLOTS: { x: number; z: number; facing: 'z' | 'x+' | 'x-' }[] = [
  { x: -3, z: -D + 0.45, facing: 'z' },
  { x: 3, z: -D + 0.45, facing: 'z' },
  { x: -1, z: -D + 0.45, facing: 'z' },
  { x: 1, z: -D + 0.45, facing: 'z' },
  { x: -W + 0.45, z: -1.2, facing: 'x+' },
  { x: W - 0.45, z: -1.2, facing: 'x-' },
  { x: -W + 0.45, z: 1.2, facing: 'x+' },
  { x: W - 0.45, z: 1.2, facing: 'x-' },
]

function itemAt(tech: Tech, slot: (typeof SLOTS)[number], theme: RoomTheme): { parts: Part[]; obstacle: Obstacle; item: RoomItem } {
  const along = slot.facing === 'z'
  // Kids' tables are low, everyone else's are desks.
  const h = theme === 'kids' ? 0.5 : 0.75
  const desk = along ? table(slot.x, slot.z, 1.4, 0.6, h) : table(slot.x, slot.z, 0.6, 1.4, h)
  const colour = techColour(tech.name)
  const out = along ? [0, 1.1] : [slot.facing === 'x+' ? 1.1 : -1.1, 0]
  const parts = [
    ...desk.parts,
    ...screen(slot.x, slot.z - (along ? 0.1 : 0), h, colour, slot.facing),
    // A small block in the technology's colour beside the screen (a book, a box: something to look at)
    box([0.22, 0.16, 0.22], [slot.x + (along ? 0.5 : 0), h + 0.11, slot.z + (along ? 0.05 : 0.5)], colour),
  ]
  return {
    parts,
    obstacle: desk.obstacle,
    item: { ...tech, spot: [slot.x + out[0], slot.z + out[1]], top: [slot.x, h + 1.25, slot.z] },
  }
}

/** The furniture that tells you where you are, in the middle of the room (clear of the walls, the items and the door). */
function themeFurniture(theme: RoomTheme): { parts: Part[]; obstacles: Obstacle[] } {
  const parts: Part[] = []
  const obstacles: Obstacle[] = []
  const add = (t: { parts: Part[]; obstacle: Obstacle }) => {
    parts.push(...t.parts)
    obstacles.push(t.obstacle)
  }
  const board = (x: number, w: number, colour = '#f7f6f2') => parts.push(box([w, 0.8, 0.04], [x, ROOM.wall + 0.2, -D + 0.08], colour))
  switch (theme) {
    case 'home': {
      // A living room: sofa, low table, rug, a bookshelf, and a cradle by the window.
      parts.push(box([3.2, 0.02, 2.2], [0, 0.01, 0.3], '#c9b8d0'))
      parts.push(box([2.4, 0.45, 0.8], [0, 0.225, -1.2], FABRIC), box([2.4, 0.5, 0.2], [0, 0.6, -1.55], FABRIC))
      obstacles.push({ x: 0, z: -1.25, hx: 1.2, hz: 0.45 })
      add(table(0, 0.4, 1.2, 0.6, 0.4))
      parts.push(box([1.6, 1.8, 0.4], [-3, 0.9, -D + 0.3], WOOD), box([1.4, 0.3, 0.3], [-3, 1.2, -D + 0.45], '#b98c7e'))
      obstacles.push({ x: -3, z: -D + 0.3, hx: 0.8, hz: 0.25 })
      parts.push(box([1.1, 0.55, 0.7], [3, 0.3, -D + 0.6], '#e6dccb'), box([1.1, 0.25, 0.05], [3, 0.7, -D + 0.25], WOOD))
      obstacles.push({ x: 3, z: -D + 0.6, hx: 0.55, hz: 0.35 })
      parts.push(box([0.5, 0.7, 0.04], [0, ROOM.wall + 0.3, -D + 0.08], '#d8c08c'))
      break
    }
    case 'classroom': {
      // Rows of school desks facing a blackboard, a teacher's desk with an old, beige computer.
      board(0, 3.4, '#3f4a44')
      for (const x of [-2.2, 0, 2.2]) for (const z of [-0.6, 1.2]) {
        add(table(x, z, 1.2, 0.5))
        parts.push(...chair(x, z + 0.55, -1))
      }
      add(table(-3.2, -2.4, 1.4, 0.6))
      parts.push(box([0.5, 0.4, 0.45], [-3.2, 0.98, -2.45], '#d9cfb8'), box([0.4, 0.3, 0.02], [-3.2, 1, -2.21], '#5d6b62'))
      break
    }
    case 'lecture': {
      // Tiered benches climbing towards the door, a projector screen and a diploma on the back wall.
      parts.push(box([4.2, 1.2, 0.04], [0, ROOM.wall + 0.4, -D + 0.08], '#fbfbf8'))
      parts.push(box([0.6, 0.45, 0.03], [3.4, ROOM.wall + 0.25, -D + 0.08], '#d8c08c'))
      ;[-0.4, 1, 2.4].forEach((z, row) => {
        const h = 0.15 + row * 0.15
        for (const x of [-2.1, 2.1]) {
          parts.push(box([3, h, 0.9], [x, h / 2, z], '#bdb4a6'), box([3, 0.06, 0.35], [x, h + 0.45, z - 0.3], WOOD))
          obstacles.push({ x, z, hx: 1.5, hz: 0.45 })
        }
      })
      add(table(0, -2.3, 1.2, 0.5, 1))
      break
    }
    case 'agency': {
      // A small web agency: two desks face to face, a plant and a coffee corner.
      add(table(0, 0, 2.4, 1.2))
      parts.push(...screen(-0.6, -0.3, 0.75, SCREEN), ...screen(0.6, 0.3, 0.75, SCREEN, 'z'))
      parts.push(...chair(-0.6, -0.9, 1), ...chair(0.6, 0.9, -1))
      parts.push(box([0.4, 0.4, 0.4], [-3.6, 0.2, 2.6], '#b98c7e'), { shape: 'ball', size: [0.8, 0.9, 0.8], position: [-3.6, 0.85, 2.6], colour: '#9fb393' })
      obstacles.push({ x: -3.6, z: 2.6, hx: 0.3, hz: 0.3 })
      add(table(3.6, 2.6, 0.9, 0.6, 0.95, '#cfc9bf'))
      parts.push(box([0.3, 0.4, 0.3], [3.6, 1.15, 2.6], DARK))
      break
    }
    case 'shop-dev': {
      // E-commerce work: a big screen on a stand showing a shop's product grid.
      parts.push(box([0.1, 1.2, 0.1], [0, 0.6, -0.2], DARK), box([2.4, 1.4, 0.08], [0, 1.9, -0.2], DARK))
      for (let i = 0; i < 6; i++) {
        parts.push(box([0.6, 0.45, 0.02], [-0.75 + (i % 3) * 0.75, 2.2 - Math.floor(i / 3) * 0.6, -0.15], ['#e0c38c', '#a9c4a0', '#d8a6a0'][i % 3]))
      }
      obstacles.push({ x: 0, z: -0.2, hx: 0.3, hz: 0.2 })
      add(table(0, 1.6, 2.2, 0.8))
      parts.push(...chair(-0.5, 2.25, -1), ...chair(0.5, 2.25, -1))
      break
    }
    case 'game-studio': {
      // Live casino games: a roulette table and a card table under soft light.
      parts.push({ shape: 'ball', size: [1.6, 0.2, 1.6], position: [-1.6, 0.85, 0.2], colour: '#6f8f74' })
      parts.push(box([0.4, 0.8, 0.4], [-1.6, 0.4, 0.2], DARK), { shape: 'ball', size: [0.7, 0.12, 0.7], position: [-1.6, 0.98, 0.2], colour: '#8a5a4a' })
      obstacles.push({ x: -1.6, z: 0.2, hx: 0.8, hz: 0.8 })
      add(table(1.8, 0.2, 1.8, 1, 0.8, '#6f8f74'))
      for (let i = 0; i < 4; i++) parts.push(box([0.18, 0.01, 0.26], [1.3 + i * 0.32, 0.84, 0.2], '#f7f6f2'))
      parts.push(...chair(1.8, 1, -1))
      break
    }
    case 'it-class': {
      // A web development class: projector screen, teacher's desk, students' desks with laptops.
      parts.push(box([3.6, 1.2, 0.04], [0, ROOM.wall + 0.4, -D + 0.08], '#fbfbf8'))
      add(table(0, -1.3, 1.6, 0.6))
      for (const x of [-2.2, 0, 2.2]) for (const z of [0.4, 2]) {
        add(table(x, z, 1.2, 0.55))
        parts.push(box([0.4, 0.02, 0.28], [x, 0.79, z], DARK), box([0.4, 0.26, 0.02], [x, 0.92, z - 0.14], '#9fb4c7'))
        parts.push(...chair(x, z + 0.6, -1))
      }
      break
    }
    case 'team': {
      // A team room: a stand-up board with sticky notes and a meeting table.
      board(0, 3.6)
      for (let i = 0; i < 12; i++) {
        parts.push(box([0.3, 0.22, 0.02], [-1.5 + (i % 6) * 0.6, ROOM.wall + 0.4 - Math.floor(i / 6) * 0.35, -D + 0.11], ['#e8d48a', '#a9c4a0', '#d8a6a0'][i % 3]))
      }
      add(table(0, 0.6, 3, 1.2))
      for (const x of [-1, 0, 1]) parts.push(...chair(x, -0.15, 1), ...chair(x, 1.35, -1))
      break
    }
    case 'open-plan': {
      // A bright open office: long bench desks and a wall of data charts.
      for (let i = 0; i < 7; i++) {
        const h = 0.2 + ((i * 37) % 7) * 0.1
        parts.push(box([0.32, h, 0.02], [-1.6 + i * 0.5, ROOM.wall - 0.1 + h / 2, -D + 0.1], ['#9fc0d8', '#a6cfc6'][i % 2]))
      }
      add(table(-1.6, 0.6, 2.6, 0.9))
      add(table(1.6, 0.6, 2.6, 0.9))
      parts.push(...screen(-2.2, 0.5, 0.75, SCREEN), ...screen(-1, 0.5, 0.75, SCREEN), ...screen(1, 0.5, 0.75, SCREEN), ...screen(2.2, 0.5, 0.75, SCREEN))
      for (const x of [-2.2, -1, 1, 2.2]) parts.push(...chair(x, 1.3, -1, '#c8c4bc'))
      break
    }
    case 'kids': {
      // A bright room for kids: small round tables with laptops, a whiteboard, and a small office desk to run the school.
      board(-1, 3)
      for (const [x, z] of [[-2, 0.2], [1, 0.2], [-0.5, 2]] as const) {
        parts.push({ shape: 'ball', size: [1.3, 0.12, 1.3], position: [x, 0.5, z], colour: ['#e0c38c', '#a9c4a0', '#9fc0d8'][Math.abs(x) % 3] })
        parts.push(box([0.2, 0.5, 0.2], [x, 0.25, z], DARK), box([0.36, 0.02, 0.24], [x, 0.57, z], DARK), box([0.36, 0.22, 0.02], [x, 0.68, z - 0.12], SCREEN))
        obstacles.push({ x, z, hx: 0.6, hz: 0.6 })
      }
      add(table(3.4, 2.8, 1.2, 0.6))
      parts.push(...screen(3.4, 2.7, 0.75, SCREEN), ...chair(3.4, 3.3, -1))
      break
    }
    case 'meeting': {
      // An open door and a table for two: let's talk.
      add(table(0, -0.4, 1.8, 1))
      parts.push(...chair(-0.5, -1.2, 1, FABRIC), ...chair(0.5, 0.4, -1, FABRIC))
      parts.push(box([0.3, 0.3, 0.3], [0, 0.93, -0.4], '#e6dccb'))
      parts.push({ shape: 'ball', size: [0.9, 1, 0.9], position: [3.6, 0.6, -D + 0.6], colour: '#9fb393' })
      obstacles.push({ x: 3.6, z: -D + 0.6, hx: 0.4, hz: 0.4 })
      break
    }
  }
  return { parts, obstacles }
}

/** The room behind a stop: its shell, its theme's furniture, and one item per technology (at most as many as there are slots). */
export function roomFor(theme: RoomTheme, tech: Tech[]): Room {
  const parts: Part[] = [box([ROOM.width, 0.05, ROOM.depth], [0, -0.025, 0], FLOOR[theme])]
  const obstacles: Obstacle[] = []
  // Back and side walls, and the front either side of a wide door (low, so the view from above sees in).
  const door = 1.6
  for (const w of [
    wall(-W, -D, W, -D),
    wall(-W, -D, -W, D),
    wall(W, -D, W, D),
    wall(-W, D, -door / 2, D, 0.35),
    wall(door / 2, D, W, D, 0.35),
  ]) {
    parts.push(...w.parts)
    obstacles.push(w.obstacle)
  }
  const furniture = themeFurniture(theme)
  parts.push(...furniture.parts)
  obstacles.push(...furniture.obstacles)
  const items = tech.slice(0, SLOTS.length).map((t, i) => {
    const placed = itemAt(t, SLOTS[i], theme)
    parts.push(...placed.parts)
    obstacles.push(placed.obstacle)
    return placed.item
  })
  return { theme, parts, obstacles, items, entry: [0, D - 0.7] }
}

/** Whether a walker at (x, z) would overlap an obstacle or leave the room (through anything but the door). */
export function blocked(room: Room, x: number, z: number): boolean {
  const r = WALKER_RADIUS
  if (Math.abs(x) > W - r) return true
  if (z < -D + r) return true
  return room.obstacles.some((o) => Math.abs(x - o.x) < o.hx + r && Math.abs(z - o.z) < o.hz + r)
}

/** One step of walking in the room: along x, then along z, each only if it is free (so you slide along walls). */
export function roomStep(room: Room, [x, z]: [number, number], dir: { x: number; z: number }, dt: number): [number, number] {
  const len = Math.hypot(dir.x, dir.z)
  if (len === 0) return [x, z]
  const k = (ROOM_WALK_SPEED * dt) / Math.max(len, 1)
  let nx = x + dir.x * k
  if (blocked(room, nx, z)) nx = x
  let nz = z + dir.z * k
  if (blocked(room, nx, nz)) nz = z
  return [nx, nz]
}

/** Out through the door: past the front wall. */
export const outOfDoor = ([, z]: [number, number]) => z > D + 0.2

/** The item whose spot you are at (nearest within ITEM_REACH), if any. */
export function itemNear(room: Room, [x, z]: [number, number]): RoomItem | null {
  let best: RoomItem | null = null
  let bestD = ITEM_REACH
  for (const item of room.items) {
    const d = Math.hypot(item.spot[0] - x, item.spot[1] - z)
    if (d <= bestD) {
      best = item
      bestD = d
    }
  }
  return best
}

/** The room theme for a building that doesn't name one. */
export function defaultTheme(kind: string): RoomTheme {
  const byKind: Record<string, RoomTheme> = {
    home: 'home',
    college: 'classroom',
    university: 'lecture',
    school: 'it-class',
    studio: 'game-studio',
    post: 'meeting',
  }
  return byKind[kind] ?? 'agency'
}
