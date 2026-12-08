import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense, useRef } from 'react'
import { Person } from '../player/Person.tsx'
import { fitFontSize } from './buildings.ts'
import { interiorOrigin, ROOM, ROOM_SPOT } from './interior.ts'
import { type BusStop, type Level, stopAccent } from './layout.ts'

type Size = [number, number, number]
type Pos = [number, number, number]

function Block({ size, position, colour, emissive }: { size: Size; position: Pos; colour: string; emissive?: string }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={colour} emissive={emissive ?? '#000000'} emissiveIntensity={emissive ? 0.6 : 0} flatShading />
    </mesh>
  )
}

const BOOKS = ['#b91c1c', '#1d4ed8', '#15803d', '#a16207', '#7c3aed', '#0f766e']

/**
 * The room you are in after walking into a building: the same office for every stop (desk, screen, shelves, a
 * whiteboard, windows), with the stop's accent colour and the building's name on the back wall. Shown only while
 * inside; the stop's details are in the HTML card beside it.
 */
export function Interior({ level, stop }: { level: Level; stop: BusStop }) {
  const { width: w, height: h, depth: d } = ROOM
  const accent = stopAccent(stop)
  const still = useRef(0)
  const back = -d / 2
  return (
    <group position={interiorOrigin(level)}>
      {/* A warm ceiling light; the room is closed, so the sun doesn't reach in. */}
      <pointLight position={[0, h - 0.4, 0]} intensity={18} distance={14} color="#fff4e0" />
      {/* Floor, ceiling and four walls (the camera stands inside, by the front wall) */}
      <Block size={[w, 0.1, d]} position={[0, -0.05, 0]} colour="#b98b5e" />
      {/* Lit from within: the world's sky light would tint a downward-facing ceiling with its ground colour. */}
      <Block size={[w, 0.1, d]} position={[0, h + 0.05, 0]} colour="#f8fafc" emissive="#e2e8f0" />
      <Block size={[w, h, 0.1]} position={[0, h / 2, back - 0.05]} colour="#eef2f7" />
      <Block size={[w, h, 0.1]} position={[0, h / 2, d / 2 + 0.05]} colour="#eef2f7" />
      {[-1, 1].map((side) => (
        <Block key={side} size={[0.1, h, d]} position={[side * (w / 2 + 0.05), h / 2, 0]} colour="#e2e8f0" />
      ))}
      {/* A stripe in the stop's colour along the walls, and a rug */}
      <Block size={[w, 0.18, 0.02]} position={[0, 1, back + 0.01]} colour={accent} />
      {[-1, 1].map((side) => (
        <Block key={side} size={[0.02, 0.18, d]} position={[side * (w / 2 - 0.01), 1, 0]} colour={accent} />
      ))}
      <Block size={[3.6, 0.02, 2.4]} position={[-0.2, 0.01, -2.2]} colour={accent} />
      {/* Windows on the side walls, bright with daylight */}
      {[-1, 1].map((side) =>
        [-2.6, 0.6].map((z) => (
          <group key={`${side}${z}`}>
            <Block size={[0.04, 1.3, 1.8]} position={[side * (w / 2 - 0.03), 1.9, z]} colour="#bfe3ff" emissive="#bfe3ff" />
            <Block size={[0.06, 0.08, 1.9]} position={[side * (w / 2 - 0.04), 1.9, z]} colour="#f8fafc" />
          </group>
        )),
      )}
      {/* The building's name on the back wall */}
      <group position={[0.4, 2.6, back + 0.04]}>
        <Block size={[5.2, 0.7, 0.04]} position={[0, 0, 0]} colour="#111827" />
        <Suspense fallback={null}>
          <Text font={interBold} position={[0, 0, 0.03]} fontSize={fitFontSize(stop.sign, 4.8, 0.4)} anchorX="center" anchorY="middle" color="#ffffff">
            {stop.sign}
          </Text>
        </Suspense>
      </group>
      {/* Whiteboard with a few marker lines */}
      <group position={[-3.2, 1.5, back + 0.05]}>
        <Block size={[2.4, 1.3, 0.05]} position={[0, 0, 0]} colour="#ffffff" />
        <Block size={[1.4, 0.06, 0.01]} position={[-0.3, 0.35, 0.03]} colour="#1d4ed8" />
        <Block size={[1.8, 0.06, 0.01]} position={[-0.1, 0.1, 0.03]} colour="#16a34a" />
        <Block size={[1.1, 0.06, 0.01]} position={[-0.45, -0.15, 0.03]} colour={accent} />
        <Block size={[0.6, 0.45, 0.01]} position={[0.75, -0.3, 0.03]} colour="#fde68a" />
      </group>
      {/* Desk with a screen, keyboard and chair */}
      <group position={[0.2, 0, -3.8]}>
        <Block size={[2.4, 0.08, 1]} position={[0, 0.76, 0]} colour="#8b5e3c" />
        {[-1, 1].map((side) => (
          <Block key={side} size={[0.08, 0.76, 0.9]} position={[side * 1.12, 0.38, 0]} colour="#6b4428" />
        ))}
        <Block size={[1, 0.6, 0.05]} position={[0, 1.22, -0.25]} colour="#111827" />
        <Block size={[0.92, 0.52, 0.02]} position={[0, 1.22, -0.22]} colour="#1e3a8a" emissive="#3b82f6" />
        <Block size={[0.08, 0.3, 0.08]} position={[0, 0.92, -0.28]} colour="#111827" />
        <Block size={[0.7, 0.03, 0.22]} position={[0, 0.81, 0.15]} colour="#334155" />
        <Block size={[0.55, 0.08, 0.55]} position={[0, 0.5, 0.75]} colour="#1f2937" />
        <Block size={[0.55, 0.6, 0.08]} position={[0, 0.82, 1.02]} colour="#1f2937" />
      </group>
      {/* Bookshelf */}
      <group position={[-4.3, 0, -2.4]}>
        <Block size={[0.5, 2.2, 1.6]} position={[0, 1.1, 0]} colour="#a16207" />
        {[0.5, 1.1, 1.7].map((y) =>
          BOOKS.map((colour, i) => (
            <Block key={`${y}${i}`} size={[0.3, 0.4, 0.14]} position={[0.12, y + 0.22, -0.6 + i * 0.22 + (y % 0.5) * 0.1]} colour={colour} />
          )),
        )}
      </group>
      {/* A plant in the corner */}
      <group position={[4.2, 0, -4.2]}>
        <Block size={[0.5, 0.5, 0.5]} position={[0, 0.25, 0]} colour="#c2410c" />
        <mesh position={[0, 1, 0]}>
          <icosahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#15803d" flatShading />
        </mesh>
      </group>
      {/* You, standing by the desk */}
      <group position={ROOM_SPOT} rotation={[0, 0.35, 0]}>
        <Person speed={still} />
      </group>
    </group>
  )
}
