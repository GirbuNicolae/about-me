import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useMemo, useRef } from 'react'
import {
  AdditiveBlending,
  DataTexture,
  type Group,
  type Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useStore } from 'zustand'
import { useTheme } from '../../lib/theme.ts'
import { BEAM_U, BEAM_V, beamPixels } from './beam.ts'
import { carVariant, modelStore } from './modelLoader.ts'
import { vehicles } from '../../content.ts'
import { type CarId, carShapes, wheelSpin } from './shapes.ts'

const GLASS = '#1f2937'
const TYRE = '#111111'
const SPOKE = '#9ca3af'

/**
 * A low-poly car standing on y = 0, facing +z. It starts as the simple box-and-cylinder car and becomes the
 * detailed .glb model once that has downloaded (see modelLoader.ts). No text on or above it, and never a
 * manufacturer logo.
 */
export function CarModel({ id, speed, lights = true }: { id: CarId; speed?: RefObject<number>; lights?: boolean }) {
  const scenes = useStore(modelStore, (s) => s.scenes)
  const night = useTheme() === 'dark'
  return (
    <>
      {carVariant(id, scenes) === 'detailed' ? <DetailedCar id={id} scene={scenes[id]!} speed={speed} /> : <PrimitiveCar id={id} speed={speed} />}
      {night && lights && <CarLights id={id} />}
    </>
  )
}

const headlamp = new MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff1c2', emissiveIntensity: 3 })
const taillamp = new MeshStandardMaterial({ color: '#ff3b30', emissive: '#ff1a1a', emissiveIntensity: 2 })
/** A soft beam on the road (fading with distance and to the sides), added to what is under it. */
const beamTexture = new DataTexture(beamPixels(), BEAM_U, BEAM_V)
beamTexture.needsUpdate = true
const beamMaterial = (color: string, opacity: number) =>
  new MeshBasicMaterial({ color, map: beamTexture, transparent: true, opacity, blending: AdditiveBlending, depthWrite: false, fog: false })
const headBeam = beamMaterial('#fff0c4', 0.45)
const tailBeam = beamMaterial('#ff2a1a', 0.3)
/** How far the beams reach on the road (m), and how wide they get. */
const HEAD_BEAM = { length: 9, width: 5 }
const TAIL_BEAM = { length: 1.6, width: 1.8 }

/**
 * At night (dark mode) the car's lights are on: glowing head- and tail-lights over the model's, a soft beam fading
 * out on the road ahead (and a spotlight that lights what is in front), and a faint red glow behind. Facing +z.
 */
function CarLights({ id }: { id: CarId }) {
  const { length, width, bodyHeight, clearance } = carShapes[id]
  const y = clearance + bodyHeight * 0.65
  const target = useMemo(() => {
    const o = new Object3D()
    o.position.set(0, 0, length / 2 + 9)
    return o
  }, [length])
  return (
    <group>
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh material={headlamp} position={[side * (width / 2 - 0.25), y, length / 2 + 0.03]}>
            <boxGeometry args={[0.3, 0.1, 0.04]} />
          </mesh>
          <mesh material={taillamp} position={[side * (width / 2 - 0.22), y, -length / 2 - 0.03]}>
            <boxGeometry args={[0.26, 0.09, 0.04]} />
          </mesh>
        </group>
      ))}
      {/* The beam texture is brightest at its top edge (the lamp end); flat on the road, that edge faces the car. */}
      <mesh material={headBeam} position={[0, 0.03, length / 2 + HEAD_BEAM.length / 2]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
        <planeGeometry args={[HEAD_BEAM.width, HEAD_BEAM.length]} />
      </mesh>
      <group rotation={[0, Math.PI, 0]}>
        <mesh material={tailBeam} position={[0, 0.03, length / 2 + TAIL_BEAM.length / 2]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
          <planeGeometry args={[TAIL_BEAM.width, TAIL_BEAM.length]} />
        </mesh>
      </group>
      <primitive object={target} />
      <spotLight position={[0, y, length / 2]} target={target} color="#fff1c2" intensity={30} distance={22} angle={0.55} penumbra={0.6} decay={1.6} />
    </group>
  )
}

/** Turns the wheels (objects centred on their axles) as far as the car rolled this frame: distance ÷ radius. */
function useWheelSpin(id: CarId, speed: RefObject<number> | undefined, wheels: () => Object3D[]) {
  const angle = useRef(0)
  useFrame((_, dt) => {
    if (!speed) return
    angle.current = wheelSpin(angle.current, speed.current, carShapes[id].wheelRadius, dt)
    for (const w of wheels()) w.rotation.x = angle.current
  })
}

const reflections = new WeakMap<WebGLRenderer, Texture>()

/**
 * A soft studio environment for the cars' paint, glass and metal to reflect (the world has none, so glossy dark
 * paint would read as a flat silhouette). Generated, not downloaded; made once per renderer and used only by cars.
 */
function carReflections(gl: WebGLRenderer) {
  let texture = reflections.get(gl)
  if (!texture) {
    const pmrem = new PMREMGenerator(gl)
    const room = new RoomEnvironment()
    texture = pmrem.fromScene(room, 0.04).texture
    // Baked into the texture: the scene and the generator are no longer needed.
    room.dispose()
    pmrem.dispose()
    reflections.set(gl, texture)
  }
  return texture
}

function DetailedCar({ id, scene, speed }: { id: CarId; scene: Group; speed?: RefObject<number> }) {
  const gl = useThree((s) => s.gl)
  const { object, wheels } = useMemo(() => {
    const copy = scene.clone(true)
    const found: Object3D[] = []
    const env = carReflections(gl)
    copy.traverse((o) => {
      if ((o as Mesh).isMesh) {
        o.castShadow = true
        // Shared with the other copies of this car, so this is the same every time.
        const material = (o as Mesh).material as MeshStandardMaterial
        material.envMap = env
        // Smooth surfaces reflect it; matte ones (tyres, plastic trim) only a little, so they stay dark.
        material.envMapIntensity = material.roughness > 0.6 ? 0.15 : 0.8
      }
      if (o.name.startsWith('wheel-')) found.push(o)
    })
    return { object: copy, wheels: found }
  }, [scene, gl])
  useWheelSpin(id, speed, () => wheels)
  return <primitive object={object} />
}

/** The same car built from boxes and cylinders: no download needed. */
function PrimitiveCar({ id, speed }: { id: CarId; speed?: RefObject<number> }) {
  const wheels = useRef<(Group | null)[]>([])
  useWheelSpin(id, speed, () => wheels.current.filter((w): w is Group => w !== null))
  const shape = carShapes[id]
  const vehicle = vehicles[id]
  const { length, width, bodyHeight, clearance, wheelRadius, cabin } = shape
  const bodyY = clearance + bodyHeight / 2
  const cabinY = clearance + bodyHeight + cabin.height / 2
  const wheelX = width / 2 - 0.12
  const wheelZ = length / 2 - wheelRadius - 0.25

  return (
    <group>
      {/* Lower body */}
      <mesh position={[0, bodyY, 0]} castShadow>
        <boxGeometry args={[width, bodyHeight, length]} />
        <meshStandardMaterial color={vehicle.colourHex} flatShading metalness={0.3} roughness={0.5} />
      </mesh>
      {/* Cabin: glass, with a roof in the body colour */}
      <mesh position={[0, cabinY - 0.04, cabin.offset]} castShadow>
        <boxGeometry args={[width - 0.12, cabin.height - 0.08, cabin.length]} />
        <meshStandardMaterial color={GLASS} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0, cabinY + cabin.height / 2 - 0.04, cabin.offset]} castShadow>
        <boxGeometry args={[width - 0.08, 0.08, cabin.length + 0.04]} />
        <meshStandardMaterial color={vehicle.colourHex} flatShading metalness={0.3} roughness={0.5} />
      </mesh>
      {/* Wheels */}
      {/* Wheels, each turning on its axle, with a spoke so the turning shows */}
      {[-1, 1].flatMap((side, i) =>
        [-1, 1].map((end, j) => (
          <group
            key={`${side}${end}`}
            ref={(g) => {
              wheels.current[i * 2 + j] = g
            }}
            position={[side * wheelX, wheelRadius, end * wheelZ]}
          >
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[wheelRadius, wheelRadius, 0.26, 10]} />
              <meshStandardMaterial color={TYRE} />
            </mesh>
            <mesh position={[side * 0.135, 0, 0]}>
              <boxGeometry args={[0.02, wheelRadius * 1.3, wheelRadius * 0.28]} />
              <meshStandardMaterial color={SPOKE} />
            </mesh>
          </group>
        )),
      )}
      {/* Head- and tail-lights */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh position={[side * (width / 2 - 0.25), bodyY + 0.08, length / 2 + 0.01]}>
            <boxGeometry args={[0.3, 0.12, 0.04]} />
            <meshStandardMaterial color="#fff7d6" emissive="#fff3b0" emissiveIntensity={0.4} />
          </mesh>
          <mesh position={[side * (width / 2 - 0.22), bodyY + 0.08, -length / 2 - 0.01]}>
            <boxGeometry args={[0.26, 0.1, 0.04]} />
            <meshStandardMaterial color="#b91c1c" />
          </mesh>
        </group>
      ))}
    </group>
  )
}
