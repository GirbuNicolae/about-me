// The room inside each building: its furniture (by the building's theme), what you can't walk through, the people
// working there, and a spot for each thing to read: a highlight of the job (or a sentence about me at home) and each
// technology used there. Pure data (tested without WebGL); Interior.tsx draws it, animates it and walks you around it.
// Seen from above at the road camera's angle, so it has no ceiling and low walls.
import type { Outfit, RoomTheme, SegmentNote, Tech } from '../../content.ts'
import type { Part } from './buildings.ts'
import type { Vec3 } from './layout.ts'

/** The room's inside size: x across, z deep (its open front, with the door, faces +z, towards the camera). */
export const ROOM = { width: 12, depth: 9, wall: 1.1 }
/** How close to an item (its spot in front of it) you need to be for its text to show. */
export const ITEM_REACH = 1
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

/**
 * Something to read in the room: a highlight (a framed picture over a cabinet, or a plinth) or a technology (a desk with
 * a screen). Where it stands, the spot in front of it where its text shows, and where its marker and pill float.
 */
export interface RoomItem {
  /** Stable within the room: 'note:0', 'tech:React'. */
  id: string
  kind: 'note' | 'tech'
  /** The heading of its card: the technology, or the role the highlight is from. */
  name: string
  /** The text: the technology's line, or the highlight itself. */
  note: string
  /** The short label floating over it: the technology's name, or "2 of 9". */
  label: string
  /** Where you stand to look at it (room coordinates, on the floor). */
  spot: [number, number]
  /** Where its marker and pill float (room coordinates). */
  top: Vec3
}

/** Someone working in the room (decoration: no name, no text). Stands at (x, z), turned by `turn` about y. */
export interface RoomPerson {
  x: number
  z: number
  turn: number
  /** 1 for a grown-up, smaller for a child. */
  scale: number
  outfit: Outfit
  skin: string
  hair: string
}

export interface Room {
  theme: RoomTheme
  parts: Part[]
  /** Screens and lamps that glow (and flicker a little), drawn with their own material. */
  glows: Part[]
  obstacles: Obstacle[]
  items: RoomItem[]
  people: RoomPerson[]
  /** The clock on the back wall (its face's centre). */
  clock: Vec3
  /** The cat asleep at home. */
  cat: [number, number] | null
  /** Where you appear, just inside the door (room coordinates, on the floor). */
  entry: [number, number]
}

const W = ROOM.width / 2
const D = ROOM.depth / 2

/** Each room's colours: floor, walls, the band along the bottom of the walls, a rug, and an accent for its pictures. */
export const PALETTE: Record<RoomTheme, { floor: string; wall: string; band: string; rug: string; accent: string }> = {
  home: { floor: '#d9c7ae', wall: '#f1e6d6', band: '#c9a98a', rug: '#c9b8d0', accent: '#c98f6e' },
  classroom: { floor: '#cdbfa8', wall: '#e5ecdf', band: '#8fa88f', rug: '#b9c9b0', accent: '#7f9d86' },
  lecture: { floor: '#c9c3b8', wall: '#e4e2dc', band: '#9a8a74', rug: '#b7aa98', accent: '#8a6f52' },
  agency: { floor: '#d6d0c6', wall: '#f2ece2', band: '#e0a66e', rug: '#e8c9a0', accent: '#d9864e' },
  'shop-dev': { floor: '#d3d6d0', wall: '#e8eef2', band: '#7fa3bf', rug: '#b9cddb', accent: '#5f8fb4' },
  'game-studio': { floor: '#c8c2cc', wall: '#e4dde8', band: '#7c5f86', rug: '#a98fb2', accent: '#9b5f73' },
  'it-class': { floor: '#d0cbc0', wall: '#e8eee6', band: '#6f9c8c', rug: '#a9cfc1', accent: '#4f8f7a' },
  team: { floor: '#d2cdc4', wall: '#eeeae2', band: '#c9a54f', rug: '#e3cf98', accent: '#b98a2e' },
  'open-plan': { floor: '#e2e0da', wall: '#f4f5f3', band: '#6ba6c4', rug: '#bcd9e6', accent: '#3f8fb8' },
  kids: { floor: '#dfd6c2', wall: '#fbf3df', band: '#e58f6f', rug: '#f2c46b', accent: '#5fa8d3' },
  meeting: { floor: '#d8d2c8', wall: '#efebe4', band: '#8c9f7a', rug: '#cbd6b8', accent: '#6f8f5a' },
}
const WOOD = '#b08a64'
const DARK = '#3a3834'
const SCREEN = '#9fb4c7'
const FABRIC = '#8d9aa6'
const LEAF = '#8fae84'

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

/**
 * A screen standing on something at height `h`, facing +z (or turned by `facing`: 'x+' / 'x-' face along x). Its
 * stand and frame are furniture; its glass glows (drawn apart, see Room.glows).
 */
function screen(x: number, z: number, h: number, colour: string, facing: 'z' | 'x+' | 'x-' = 'z', w = 0.8): { parts: Part[]; glow: Part } {
  const along = facing === 'z'
  const frame = along ? ([w, 0.5, 0.05] as Vec3) : ([0.05, 0.5, w] as Vec3)
  const glass = along ? ([w - 0.08, 0.42, 0.02] as Vec3) : ([0.02, 0.42, w - 0.08] as Vec3)
  const dx = facing === 'x+' ? 0.03 : facing === 'x-' ? -0.03 : 0
  return {
    parts: [box([0.06, 0.25, 0.06], [x, h + 0.12, z], DARK), box(frame, [x, h + 0.5, z], DARK)],
    glow: box(glass, [x + dx, h + 0.5, z + (along ? 0.03 : 0)], colour),
  }
}

/** A low wall section from (x1, z1) to (x2, z2), axis-aligned, with a coloured band along its bottom; and the ground it blocks. */
function wall(x1: number, z1: number, x2: number, z2: number, colours: { wall: string; band: string }, h = ROOM.wall): { parts: Part[]; obstacle: Obstacle } {
  const x = (x1 + x2) / 2
  const z = (z1 + z2) / 2
  const sx = Math.max(Math.abs(x2 - x1), 0.15)
  const sz = Math.max(Math.abs(z2 - z1), 0.15)
  const band = Math.min(0.35, h * 0.45)
  return {
    parts: [box([sx, h - band, sz], [x, band + (h - band) / 2, z], colours.wall), box([sx + 0.02, band, sz + 0.02], [x, band / 2, z], colours.band)],
    obstacle: { x, z, hx: sx / 2, hz: sz / 2 },
  }
}

/** A plant in a pot, and the ground it blocks. */
function plant(x: number, z: number, size = 1): { parts: Part[]; obstacle: Obstacle } {
  return {
    parts: [
      box([0.4 * size, 0.4 * size, 0.4 * size], [x, 0.2 * size, z], '#b98c7e'),
      { shape: 'ball', size: [0.8 * size, 1 * size, 0.8 * size], position: [x, 0.85 * size, z], colour: LEAF },
    ],
    obstacle: { x, z, hx: 0.25 * size, hz: 0.25 * size },
  }
}

/** Which way a slot's item faces: into the room from the back wall (+z), a side wall (x+ / x-), or the front (-z). */
type Facing = 'z' | 'x+' | 'x-' | 'front'

/**
 * The places along the walls where things to read stand, in walking order: clockwise from the left of the door, round
 * the left wall, the back wall and the right wall, back to the right of the door. `spot` is where you stand to read.
 */
export const SLOTS: { x: number; z: number; facing: Facing }[] = [
  { x: -2.2, z: D - 0.4, facing: 'front' },
  { x: -4.4, z: D - 0.4, facing: 'front' },
  { x: -W + 0.4, z: 2, facing: 'x+' },
  { x: -W + 0.4, z: 0.05, facing: 'x+' },
  { x: -W + 0.4, z: -1.9, facing: 'x+' },
  { x: -4.4, z: -D + 0.4, facing: 'z' },
  { x: -2.2, z: -D + 0.4, facing: 'z' },
  { x: 0, z: -D + 0.4, facing: 'z' },
  { x: 2.2, z: -D + 0.4, facing: 'z' },
  { x: 4.4, z: -D + 0.4, facing: 'z' },
  { x: W - 0.4, z: -1.9, facing: 'x-' },
  { x: W - 0.4, z: 0.05, facing: 'x-' },
  { x: W - 0.4, z: 2, facing: 'x-' },
  { x: 4.4, z: D - 0.4, facing: 'front' },
  { x: 2.2, z: D - 0.4, facing: 'front' },
]

/** How far in front of its slot you stand to read it. */
const READ_DISTANCE = 0.85

interface Placed {
  parts: Part[]
  glows: Part[]
  obstacle: Obstacle
}

/** A technology: a desk with a screen in its colour (or, by the door, a plinth with a small screen). */
function techAt(slot: (typeof SLOTS)[number], colour: string, theme: RoomTheme): Placed {
  if (slot.facing === 'front') {
    const s = screen(slot.x, slot.z, 0.8, colour, 'z', 0.6)
    return { parts: [box([0.6, 0.8, 0.5], [slot.x, 0.4, slot.z], '#cfc9bf'), ...s.parts], glows: [s.glow], obstacle: { x: slot.x, z: slot.z, hx: 0.3, hz: 0.25 } }
  }
  const along = slot.facing === 'z'
  // Kids' tables are low, everyone else's are desks.
  const h = theme === 'kids' ? 0.5 : 0.75
  const desk = along ? table(slot.x, slot.z, 1.4, 0.6, h) : table(slot.x, slot.z, 0.6, 1.4, h)
  const s = screen(slot.x, slot.z - (along ? 0.1 : 0), h, colour, slot.facing)
  return {
    // A small block in the technology's colour beside the screen (a book, a box: something to look at)
    parts: [...desk.parts, ...s.parts, box([0.22, 0.16, 0.22], [slot.x + (along ? 0.5 : 0), h + 0.11, slot.z + (along ? 0.05 : 0.5)], colour)],
    glows: [s.glow],
    obstacle: desk.obstacle,
  }
}

/** A highlight: a framed picture on the wall over a low cabinet with a book on it (or, by the door, a plinth). */
function noteAt(slot: (typeof SLOTS)[number], colour: string): Placed {
  if (slot.facing === 'front') {
    return {
      parts: [box([0.5, 0.7, 0.5], [slot.x, 0.35, slot.z], '#e9e4da'), box([0.3, 0.3, 0.3], [slot.x, 0.85, slot.z], colour)],
      glows: [],
      obstacle: { x: slot.x, z: slot.z, hx: 0.25, hz: 0.25 },
    }
  }
  const along = slot.facing === 'z'
  const inward = slot.facing === 'x+' ? 1 : slot.facing === 'x-' ? -1 : 0
  // The cabinet stands against the wall; the picture hangs on the wall above it.
  const wallX = along ? slot.x : slot.x - inward * 0.32
  const wallZ = along ? -D + 0.1 : slot.z
  const cab: Vec3 = along ? [1, 0.5, 0.4] : [0.4, 0.5, 1]
  const frame: Vec3 = along ? [0.9, 0.55, 0.04] : [0.04, 0.55, 0.9]
  const canvas: Vec3 = along ? [0.76, 0.42, 0.02] : [0.02, 0.42, 0.76]
  const cx = along ? slot.x : slot.x - inward * 0.1
  const cz = along ? -D + 0.3 : slot.z
  return {
    parts: [
      box(cab, [cx, 0.25, cz], WOOD),
      box([0.28, 0.08, 0.2], [cx, 0.54, cz], colour),
      box(frame, [wallX, 0.8, wallZ], DARK),
      box(canvas, [wallX + inward * 0.03, 0.8, wallZ + (along ? 0.03 : 0)], colour),
    ],
    glows: [],
    obstacle: { x: cx, z: cz, hx: cab[0] / 2, hz: cab[2] / 2 },
  }
}

function placeItem(
  what: { id: string; kind: RoomItem['kind']; name: string; note: string; label: string; colour: string },
  slot: (typeof SLOTS)[number],
  theme: RoomTheme,
): Placed & { item: RoomItem } {
  const placed = what.kind === 'tech' ? techAt(slot, what.colour, theme) : noteAt(slot, what.colour)
  const out: [number, number] =
    slot.facing === 'z' ? [0, 1] : slot.facing === 'front' ? [0, -1] : slot.facing === 'x+' ? [1, 0] : [-1, 0]
  const reach = slot.facing === 'front' ? READ_DISTANCE : READ_DISTANCE + 0.1
  const { id, kind, name, note, label } = what
  return {
    ...placed,
    item: { id, kind, name, note, label, spot: [slot.x + out[0] * reach, slot.z + out[1] * reach], top: [slot.x, 1.75, slot.z] },
  }
}

/** Which slots `n` things take: spread evenly round the room, so a few don't huddle by the door. */
export function slotsFor(n: number): number[] {
  const count = Math.min(n, SLOTS.length)
  return Array.from({ length: count }, (_, i) => Math.floor((i * SLOTS.length) / count + (SLOTS.length / count - 1) / 2))
}

/** Shirts and skin for the people in the rooms (decoration). */
const PEOPLE_LOOKS: Pick<RoomPerson, 'skin' | 'hair'>[] = [
  { skin: '#e8b896', hair: '#5a3d2b' },
  { skin: '#c68e6a', hair: '#1f1a17' },
  { skin: '#f0c9a8', hair: '#c49a5a' },
  { skin: '#8d5a3f', hair: '#14110f' },
  { skin: '#e2a980', hair: '#7a4a2a' },
]
const SHIRTS = ['#6f8fb4', '#c97b5f', '#7fa37a', '#d8c26a', '#8e6fa8', '#e2e0da', '#4f6f8f']

function person(x: number, z: number, turn: number, i: number, kid = false): RoomPerson {
  const look = PEOPLE_LOOKS[i % PEOPLE_LOOKS.length]
  const outfit: Outfit = {
    top: kid ? 'hoodie' : (['tshirt', 'shirt', 'polo'] as const)[i % 3],
    topColour: SHIRTS[(i * 3) % SHIRTS.length],
    bottom: i % 2 ? 'chinos' : 'jeans',
    bottomColour: i % 2 ? '#4b4a44' : '#33435f',
    shoes: i % 2 ? 'shoes' : 'trainers',
    shoesColour: i % 2 ? '#3a2619' : '#f0f0ea',
  }
  return { x, z, turn, scale: kid ? 0.62 : 1, outfit, ...look }
}

/** Facing: 0 looks at +z (the camera), PI at the back wall, ±PI/2 along x. */
const AT_CAMERA = 0
const AT_BACK = Math.PI
const TO_RIGHT = Math.PI / 2
const TO_LEFT = -Math.PI / 2

/**
 * The furniture and people that tell you where you are, in the middle of the room (within |x| ≤ 3.8, |z| ≤ 2.6: clear
 * of the things to read along the walls, and of the door).
 */
function themeFurniture(theme: RoomTheme): { parts: Part[]; glows: Part[]; obstacles: Obstacle[]; people: RoomPerson[]; cat: [number, number] | null } {
  const parts: Part[] = []
  const glows: Part[] = []
  const obstacles: Obstacle[] = []
  const people: RoomPerson[] = []
  let cat: [number, number] | null = null
  const add = (t: { parts: Part[]; obstacle: Obstacle }) => {
    parts.push(...t.parts)
    obstacles.push(t.obstacle)
  }
  const addScreen = (s: { parts: Part[]; glow: Part }) => {
    parts.push(...s.parts)
    glows.push(s.glow)
  }
  const addPerson = (p: RoomPerson) => {
    people.push(p)
    obstacles.push({ x: p.x, z: p.z, hx: 0.25 * p.scale + 0.05, hz: 0.25 * p.scale + 0.05 })
  }
  const board = (x: number, w: number, colour = '#f7f6f2') => parts.push(box([w, 0.8, 0.04], [x, ROOM.wall + 0.2, -D + 0.08], colour))
  switch (theme) {
    case 'home': {
      // A living room: sofa, low table, a bookshelf, a cradle, a lamp, and a cat asleep on the rug.
      parts.push(box([2.4, 0.45, 0.8], [0, 0.225, -1.2], FABRIC), box([2.4, 0.5, 0.2], [0, 0.6, -1.55], FABRIC))
      parts.push(box([0.35, 0.3, 0.7], [-1.35, 0.5, -1.2], FABRIC), box([0.35, 0.3, 0.7], [1.35, 0.5, -1.2], FABRIC))
      obstacles.push({ x: 0, z: -1.25, hx: 1.5, hz: 0.45 })
      add(table(0, 0.4, 1.2, 0.6, 0.4))
      parts.push(box([0.3, 0.06, 0.2], [0.2, 0.46, 0.4], '#c98f6e'), box([0.12, 0.12, 0.12], [-0.3, 0.49, 0.3], '#f2f2ee'))
      parts.push(box([1.4, 1.6, 0.4], [-3.2, 0.8, -1.6], WOOD))
      for (let i = 0; i < 3; i++) parts.push(box([1.2, 0.3, 0.3], [-3.2, 0.45 + i * 0.45, -1.4], ['#b98c7e', '#7f9d86', '#5f8fb4'][i]))
      obstacles.push({ x: -3.2, z: -1.55, hx: 0.7, hz: 0.25 })
      parts.push(box([1, 0.5, 0.65], [3.2, 0.3, -1.6], '#e6dccb'), box([1, 0.25, 0.05], [3.2, 0.7, -1.9], WOOD))
      obstacles.push({ x: 3.2, z: -1.6, hx: 0.5, hz: 0.33 })
      // A standing lamp by the sofa, its shade lit.
      parts.push(box([0.06, 1.3, 0.06], [2, 0.65, -1.7], DARK))
      glows.push({ shape: 'ball', size: [0.4, 0.3, 0.4], position: [2, 1.35, -1.7], colour: '#ffe2a8' })
      parts.push(box([0.5, 0.7, 0.04], [0, ROOM.wall + 0.3, -D + 0.08], '#d8c08c'))
      cat = [1.3, 0.9]
      obstacles.push({ x: 1.3, z: 0.9, hx: 0.3, hz: 0.2 })
      break
    }
    case 'classroom': {
      // Rows of school desks facing a blackboard, a teacher's desk with an old, beige computer.
      board(0, 3.4, '#3f4a44')
      for (const x of [-2.2, 0, 2.2]) for (const z of [-0.6, 1.2]) {
        add(table(x, z, 1.2, 0.5))
        parts.push(...chair(x, z + 0.55, -1))
      }
      add(table(-3, -2, 1.4, 0.6))
      parts.push(box([0.5, 0.4, 0.45], [-3, 0.98, -2.05], '#d9cfb8'))
      glows.push(box([0.4, 0.3, 0.02], [-3, 1, -1.81], '#8fb0a0'))
      addPerson(person(-1.8, -2.1, AT_CAMERA, 0))
      addPerson(person(2.2, 1.8, AT_BACK, 1, true))
      break
    }
    case 'lecture': {
      // Tiered benches climbing towards the door, a projector screen and a diploma on the back wall.
      glows.push(box([4.2, 1.2, 0.04], [0, ROOM.wall + 0.4, -D + 0.08], '#f4f6fb'))
      parts.push(box([0.6, 0.45, 0.03], [-3.4, ROOM.wall + 0.25, -D + 0.08], '#d8c08c'))
      ;[-0.4, 1, 2.2].forEach((z, row) => {
        const h = 0.15 + row * 0.15
        for (const x of [-2.1, 2.1]) {
          parts.push(box([3, h, 0.8], [x, h / 2, z], '#bdb4a6'), box([3, 0.06, 0.35], [x, h + 0.45, z - 0.3], WOOD))
          obstacles.push({ x, z, hx: 1.5, hz: 0.4 })
        }
      })
      add(table(0, -2.2, 1.2, 0.5, 1))
      addPerson(person(1.1, -2.2, AT_CAMERA, 2))
      break
    }
    case 'agency': {
      // A small web agency: two desks face to face, a plant and a coffee corner.
      add(table(0, 0, 2.4, 1.2))
      addScreen(screen(-0.6, -0.3, 0.75, SCREEN))
      addScreen(screen(0.6, 0.3, 0.75, SCREEN, 'z'))
      parts.push(...chair(-0.6, -0.9, 1), ...chair(0.6, 0.9, -1))
      add(plant(-3.3, 1.9))
      add(table(3.3, 1.9, 0.9, 0.6, 0.95, '#cfc9bf'))
      parts.push(box([0.3, 0.4, 0.3], [3.3, 1.15, 1.9], DARK))
      addPerson(person(-0.6, -1.05, AT_CAMERA, 3))
      addPerson(person(2.6, 1.9, TO_RIGHT, 4))
      break
    }
    case 'shop-dev': {
      // E-commerce work: a big screen on a stand showing a shop's product grid.
      parts.push(box([0.1, 1.2, 0.1], [0, 0.6, -0.2], DARK), box([2.4, 1.4, 0.08], [0, 1.9, -0.2], DARK))
      for (let i = 0; i < 6; i++) {
        glows.push(box([0.6, 0.45, 0.02], [-0.75 + (i % 3) * 0.75, 2.2 - Math.floor(i / 3) * 0.6, -0.15], ['#e0c38c', '#a9c4a0', '#d8a6a0'][i % 3]))
      }
      obstacles.push({ x: 0, z: -0.2, hx: 0.3, hz: 0.2 })
      add(table(0, 1.6, 2.2, 0.8))
      parts.push(...chair(-0.5, 2.25, -1), ...chair(0.5, 2.25, -1))
      add(plant(-3.2, -1.8))
      addPerson(person(1.6, 0.4, AT_BACK, 5))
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
      // A camera on a tripod pointing at the tables: the games are streamed live.
      parts.push(box([0.05, 1.3, 0.05], [0, 0.65, -1.9], DARK), box([0.3, 0.22, 0.4], [0, 1.4, -1.85], DARK))
      glows.push({ shape: 'ball', size: [0.1, 0.1, 0.1], position: [0, 1.4, -1.63], colour: '#ff5a4a' })
      obstacles.push({ x: 0, z: -1.9, hx: 0.15, hz: 0.15 })
      addPerson(person(-1.6, -0.95, AT_CAMERA, 6))
      addPerson(person(1.8, -0.65, AT_CAMERA, 7))
      break
    }
    case 'it-class': {
      // A web development class: projector screen, teacher's desk, students' desks with laptops.
      glows.push(box([3.6, 1.2, 0.04], [0, ROOM.wall + 0.4, -D + 0.08], '#f4f6fb'))
      add(table(0, -1.5, 1.6, 0.6))
      for (const x of [-2.2, 0, 2.2]) for (const z of [0.2, 1.8]) {
        add(table(x, z, 1.2, 0.55))
        parts.push(box([0.4, 0.02, 0.28], [x, 0.79, z], DARK))
        glows.push(box([0.4, 0.26, 0.02], [x, 0.92, z - 0.14], '#9fb4c7'))
        parts.push(...chair(x, z + 0.6, -1))
      }
      addPerson(person(1.3, -1.6, AT_CAMERA, 8))
      addPerson(person(-2.2, 0.8, AT_BACK, 9))
      break
    }
    case 'team': {
      // A team room: a stand-up board with sticky notes, a meeting table, and the team at the board.
      board(0, 3.6)
      for (let i = 0; i < 12; i++) {
        parts.push(box([0.3, 0.22, 0.02], [-1.5 + (i % 6) * 0.6, ROOM.wall + 0.4 - Math.floor(i / 6) * 0.35, -D + 0.11], ['#e8d48a', '#a9c4a0', '#d8a6a0'][i % 3]))
      }
      add(table(0, 0.8, 3, 1.2))
      for (const x of [-1, 0, 1]) parts.push(...chair(x, 0.05, 1), ...chair(x, 1.55, -1))
      addPerson(person(-1.4, -1.5, AT_BACK, 10))
      addPerson(person(0.3, -1.6, AT_BACK, 11))
      addPerson(person(2.2, -1.2, TO_LEFT, 12))
      break
    }
    case 'open-plan': {
      // A bright open office: long bench desks and a wall of data charts.
      for (let i = 0; i < 7; i++) {
        const h = 0.2 + ((i * 37) % 7) * 0.1
        parts.push(box([0.32, h, 0.02], [-1.6 + i * 0.5, ROOM.wall - 0.1 + h / 2, -D + 0.1], ['#9fc0d8', '#a6cfc6'][i % 2]))
      }
      add(table(-1.7, 0.4, 2.6, 0.9))
      add(table(1.7, 0.4, 2.6, 0.9))
      for (const x of [-2.3, -1.1, 1.1, 2.3]) addScreen(screen(x, 0.3, 0.75, SCREEN))
      for (const x of [-2.3, 1.1]) parts.push(...chair(x, 1.15, -1, '#c8c4bc'))
      addPerson(person(-1.1, 1.2, AT_BACK, 13))
      addPerson(person(2.3, 1.2, AT_BACK, 14))
      add(plant(-3.3, -1.9))
      add(plant(3.3, -1.9))
      break
    }
    case 'kids': {
      // A bright room for kids: small round tables with laptops, a whiteboard, and a small office desk to run the school.
      board(-1, 3)
      for (const [x, z] of [[-2, 0], [1, 0], [-0.5, 1.9]] as const) {
        parts.push({ shape: 'ball', size: [1.3, 0.12, 1.3], position: [x, 0.5, z], colour: ['#e0c38c', '#a9c4a0', '#9fc0d8'][Math.abs(x) % 3] })
        parts.push(box([0.2, 0.5, 0.2], [x, 0.25, z], DARK), box([0.36, 0.02, 0.24], [x, 0.57, z], DARK))
        glows.push(box([0.36, 0.22, 0.02], [x, 0.68, z - 0.12], SCREEN))
        obstacles.push({ x, z, hx: 0.6, hz: 0.6 })
      }
      add(table(3, -1.8, 1.2, 0.6))
      addScreen(screen(3, -1.9, 0.75, SCREEN))
      parts.push(...chair(3, -1.3, -1))
      addPerson(person(-2, 0.85, AT_BACK, 15, true))
      addPerson(person(1, 0.85, AT_BACK, 16, true))
      addPerson(person(-1.4, 1.9, TO_RIGHT, 17, true))
      addPerson(person(-1, -1.6, AT_CAMERA, 18))
      break
    }
    case 'meeting': {
      // A table for two with a coffee waiting: let's talk.
      add(table(0, -0.4, 1.8, 1))
      parts.push(...chair(-0.5, -1.2, 1, FABRIC), ...chair(0.5, 0.4, -1, FABRIC))
      parts.push(box([0.14, 0.14, 0.14], [-0.4, 0.83, -0.6], '#f2f2ee'), box([0.14, 0.14, 0.14], [0.4, 0.83, -0.2], '#f2f2ee'))
      add(plant(3.2, -1.8, 1.2))
      add(plant(-3.2, -1.8, 1.2))
      addPerson(person(-0.5, -1.35, AT_CAMERA, 19))
      break
    }
  }
  return { parts, glows, obstacles, people, cat }
}

/**
 * The room behind a stop: its shell, its theme's furniture and people, and the things to read round the walls: the
 * notes (highlights, or the about text) first, then the technologies, spread round the room (at most one per slot).
 */
export function roomFor(theme: RoomTheme, tech: Tech[], notes: SegmentNote[] = []): Room {
  const colours = PALETTE[theme]
  const parts: Part[] = [
    box([ROOM.width, 0.05, ROOM.depth], [0, -0.025, 0], colours.floor),
    // A rug under the middle of the room.
    box([7.4, 0.02, 4.6], [0, 0.01, 0.1], colours.rug),
  ]
  const glows: Part[] = []
  const obstacles: Obstacle[] = []
  // Back and side walls, and the front either side of a wide door (low, so the view from above sees in).
  const door = 1.6
  for (const w of [
    wall(-W, -D, W, -D, colours),
    wall(-W, -D, -W, D, colours),
    wall(W, -D, W, D, colours),
    wall(-W, D, -door / 2, D, colours, 0.35),
    wall(door / 2, D, W, D, colours, 0.35),
  ]) {
    parts.push(...w.parts)
    obstacles.push(w.obstacle)
  }
  // Plants in the corners.
  for (const [x, z] of [[-W + 0.45, -D + 0.45], [W - 0.45, -D + 0.45], [-W + 0.45, D - 0.45], [W - 0.45, D - 0.45]] as const) {
    const p = plant(x, z, 0.8)
    parts.push(...p.parts)
    obstacles.push(p.obstacle)
  }
  const furniture = themeFurniture(theme)
  parts.push(...furniture.parts)
  glows.push(...furniture.glows)
  obstacles.push(...furniture.obstacles)
  const things = [
    ...notes.map((n, i) => ({ id: `note:${i}`, kind: 'note' as const, name: n.title, note: n.text, label: `${i + 1} of ${notes.length}`, colour: i % 2 ? colours.accent : colours.band })),
    ...tech.map((t) => ({ id: `tech:${t.name}`, kind: 'tech' as const, name: t.name, note: t.note, label: t.name, colour: techColour(t.name) })),
  ].slice(0, SLOTS.length)
  const slots = slotsFor(things.length)
  const items = things.map((thing, i) => {
    const placed = placeItem(thing, SLOTS[slots[i]], theme)
    parts.push(...placed.parts)
    glows.push(...placed.glows)
    obstacles.push(placed.obstacle)
    return placed.item
  })
  return {
    theme,
    parts,
    glows,
    obstacles,
    items,
    people: furniture.people,
    clock: [3.3, ROOM.wall + 0.35, -D + 0.1],
    cat: furniture.cat,
    entry: [0, D - 0.7],
  }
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
