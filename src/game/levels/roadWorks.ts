// The road works past the finish: parts around the end of the open road (x = 0 here is `level.ahead.fromX`, where
// the invisible end wall stands). Drawn by RoadWorks.tsx as one mesh, plus the sign's text.
import { BUILDING_FRONT_Z, SIDEWALK_OUTER, type Vec3 } from './layout.ts'
import type { Part } from './buildings.ts'

/** The "Unknown future" board: beside the far pavement, facing the camera, just past the fence. */
export const WORKS_SIGN = { position: [2.6, 2.6, -(SIDEWALK_OUTER + 0.7)] as Vec3, width: 4.8, height: 1.3 }

/** Along the closed road (from the fence), the stretch the works take up: the scenery keeps its trees out of it. */
export const WORKS_LENGTH = 40

const box = (size: Vec3, position: Vec3, colour: string): Part => ({ shape: 'box', size, position, colour })
const cone = (size: Vec3, position: Vec3, colour: string): Part => ({ shape: 'pyramid', size, position, colour })

function barrier(): Part[] {
  const parts: Part[] = []
  // Red and white boards across the road and both pavements, on A-frame legs.
  const span = SIDEWALK_OUTER * 2
  const boards = Math.round(span)
  for (let i = 0; i < boards; i++) {
    const z = -SIDEWALK_OUTER + (i + 0.5) * (span / boards)
    parts.push(box([0.08, 0.3, span / boards], [0.4, 0.9, z], i % 2 === 0 ? '#dc2626' : '#f8fafc'))
  }
  for (let z = -SIDEWALK_OUTER + 0.3; z <= SIDEWALK_OUTER; z += 2.2) {
    for (const dx of [0.25, 0.55]) parts.push(box([0.07, 1, 0.07], [dx, 0.5, z], '#e5e7eb'))
  }
  // Behind it, a site fence you can see through: posts on concrete feet and three thin rails.
  for (let z = -SIDEWALK_OUTER; z <= SIDEWALK_OUTER + 0.01; z += SIDEWALK_OUTER / 2) {
    parts.push(box([0.6, 0.15, 0.25], [1.3, 0.08, z], '#9ca3af'), box([0.06, 2, 0.06], [1.3, 1.05, z], '#94a3b8'))
  }
  for (const y of [0.25, 1.1, 2]) parts.push(box([0.04, 0.05, span], [1.3, y, 0], '#94a3b8'))
  return parts
}

function sign(): Part[] {
  const [x, y, z] = WORKS_SIGN.position
  const { width: w, height: h } = WORKS_SIGN
  return [
    box([w + 0.2, h + 0.2, 0.08], [x, y, z - 0.02], '#111827'),
    box([w, h, 0.1], [x, y, z], '#facc15'),
    ...[-1, 1].map((side) => box([0.12, y - h / 2, 0.12], [x + side * (w / 2 - 0.4), (y - h / 2) / 2, z - 0.1], '#475569')),
  ]
}

function cones(): Part[] {
  return [-2.1, -0.7, 0.7, 2.1].flatMap((z, i) => {
    const x = 2.4 + (i % 2) * 0.6
    return [
      box([0.5, 0.05, 0.5], [x, 0.025, z], '#1f2937'),
      cone([0.42, 0.75, 0.42], [x, 0.05, z], '#f97316'),
      box([0.3, 0.08, 0.3], [x, 0.42, z], '#f8fafc'),
    ]
  })
}

/** A small digger on the closed road, by a pile of sand. */
function digger(): Part[] {
  const [x, z] = [19, 1.2]
  return [
    cone([3, 1.2, 2.4], [14, 0, -1.4], '#d6b77a'),
    box([3, 0.5, 1.7], [x, 0.25, z], '#374151'),
    box([2.2, 1, 1.5], [x, 1, z], '#eab308'),
    box([1.1, 1.1, 1.3], [x - 0.4, 2.05, z], '#eab308'),
    box([0.06, 0.6, 1.0], [x + 0.17, 2.15, z], '#1e3a8a'),
    box([2, 0.3, 0.3], [x + 1.9, 1.9, z], '#ca8a04'),
    box([0.3, 1.4, 0.3], [x + 2.9, 1.3, z], '#ca8a04'),
    box([0.6, 0.5, 0.8], [x + 3, 0.45, z], '#4b5563'),
  ]
}

/** A building going up on the far side (columns and floor slabs), and a tower crane. */
function site(): Part[] {
  const [cx, cz] = [25, BUILDING_FRONT_Z - 3]
  const parts: Part[] = []
  for (const y of [0.1, 1.7, 3.3, 4.9]) parts.push(box([7, 0.2, 4.6], [cx, y, cz], '#a8a29e'))
  for (const dx of [-3.3, -1.1, 1.1, 3.3]) {
    for (const dz of [-2.1, 2.1]) parts.push(box([0.3, 4.8, 0.3], [cx + dx, 2.5, cz + dz], '#d6d3d1'))
  }
  const [mx, mz] = [35, BUILDING_FRONT_Z - 4]
  parts.push(
    box([0.5, 13, 0.5], [mx, 6.5, mz], '#facc15'),
    box([12, 0.4, 0.4], [mx - 3, 13.2, mz], '#facc15'),
    box([1.2, 0.8, 0.8], [mx + 2.6, 12.8, mz], '#4b5563'),
    box([0.04, 4, 0.04], [mx - 7, 11, mz], '#111827'),
    box([0.8, 0.8, 0.8], [mx, 12.2, mz + 0.6], '#1f2937'),
  )
  return parts
}

/** Everything at the road works, as parts around the end of the open road. */
/**
 * The roadblock before the start (x = 0 here is `level.behind.toX`, where the start wall stands): the same barrier
 * and cones as the road works, turned to face the start, with nothing to read.
 */
export function roadblockParts(): Part[] {
  return [...barrier(), ...cones()].map((part) => ({ ...part, position: [-part.position[0], part.position[1], part.position[2]] as Vec3 }))
}

export function roadWorksParts(): Part[] {
  return [...barrier(), ...sign(), ...cones(), ...digger(), ...site()]
}
