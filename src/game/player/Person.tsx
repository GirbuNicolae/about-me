import { useFrame } from '@react-three/fiber'
import { type RefObject, useMemo, useRef } from 'react'
import { type Group, MeshStandardMaterial } from 'three'
import { avatar } from '../../content.ts'
import { damp } from '../camera.ts'
import { WALK_SPEED } from '../physics.ts'
import { gameStore } from '../store.ts'
import { prefersReducedMotion } from '../support.ts'
import { AIR_POSE, CYCLE_PER_METRE, emptyPose, mixPose, walkPose } from './walkCycle.ts'

/** Height of the hip joints above the soles (m). */
const HIP_Y = 0.82
const THIGH = 0.42
const SHIN = 0.4

type Joint = RefObject<Group | null>

/**
 * The player on foot: a low-poly man modelled on the profile photo (short dark hair with faded sides, a smile,
 * black T-shirt), with a walk cycle driven by how fast he actually moves and an in-the-air pose while falling (as at the start).
 * The feet stand at y = 0 of this group; he faces +z.
 */
export function Person({ speed }: { speed: RefObject<number> }) {
  const m = useMemo(() => {
    const make = (color: string) => new MeshStandardMaterial({ color, flatShading: true, roughness: 0.8 })
    return {
      skin: make(avatar.skin),
      hair: make(avatar.hair),
      eyes: make(avatar.eyes),
      shirt: make(avatar.shirt),
      trousers: make(avatar.trousers),
      shoes: make(avatar.shoes),
      teeth: make(avatar.teeth),
    }
  }, [])

  const root = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const hipL = useRef<Group>(null)
  const hipR = useRef<Group>(null)
  const kneeL = useRef<Group>(null)
  const kneeR = useRef<Group>(null)
  const shoulderL = useRef<Group>(null)
  const shoulderR = useRef<Group>(null)
  const elbowL = useRef<Group>(null)
  const elbowR = useRef<Group>(null)
  const phase = useRef(0)
  const stride = useRef(0)
  const air = useRef(0)
  /** Reused every frame. */
  const scratch = useMemo(() => emptyPose(), [])
  const reduced = useMemo(() => prefersReducedMotion(), [])

  useFrame((_, dt) => {
    const v = speed.current ?? 0
    const grounded = gameStore.getState().grounded
    phase.current = (phase.current + v * dt * CYCLE_PER_METRE) % 1
    stride.current = damp(stride.current, grounded ? Math.min(v / WALK_SPEED, 1) : 0, 12, dt)
    air.current = damp(air.current, grounded ? 0 : 1, 10, dt)
    const pose = mixPose(walkPose(phase.current, stride.current, scratch), AIR_POSE, air.current, scratch)

    // Positive pose angles mean "forward"; rotating about +x swings a hanging limb backwards, hence the signs.
    const set = (j: Joint, x: number) => {
      if (j.current) j.current.rotation.x = x
    }
    set(hipL, -pose.hipL)
    set(hipR, -pose.hipR)
    set(kneeL, pose.kneeL)
    set(kneeR, pose.kneeR)
    set(shoulderL, -pose.shoulderL)
    set(shoulderR, -pose.shoulderR)
    set(elbowL, -pose.elbowL)
    set(elbowR, -pose.elbowR)
    if (!reduced && root.current) root.current.position.y = pose.bob
    if (!reduced && torso.current) torso.current.rotation.y = pose.twist
  })

  const leg = (side: 1 | -1, hip: Joint, knee: Joint) => (
    <group ref={hip} position={[0.12 * side, HIP_Y, 0]}>
      <mesh castShadow material={m.trousers} position={[0, -THIGH / 2, 0]}>
        <cylinderGeometry args={[0.1, 0.085, THIGH, 7]} />
      </mesh>
      <group ref={knee} position={[0, -THIGH, 0]}>
        <mesh castShadow material={m.trousers} position={[0, -SHIN / 2 + 0.03, 0]}>
          <cylinderGeometry args={[0.085, 0.075, SHIN - 0.06, 7]} />
        </mesh>
        {/* Trainer */}
        <mesh castShadow material={m.shoes} position={[0, -SHIN + 0.05, 0.05]}>
          <boxGeometry args={[0.15, 0.1, 0.29]} />
        </mesh>
      </group>
    </group>
  )

  const arm = (side: 1 | -1, shoulder: Joint, elbow: Joint) => (
    <group ref={shoulder} position={[0.3 * side, 1.38, 0]} rotation={[0, 0, 0.08 * side]}>
      {/* T-shirt sleeve */}
      <mesh castShadow material={m.shirt} position={[0, -0.09, 0]}>
        <cylinderGeometry args={[0.095, 0.088, 0.2, 7]} />
      </mesh>
      <mesh castShadow material={m.skin} position={[0, -0.24, 0]}>
        <cylinderGeometry args={[0.065, 0.06, 0.14, 7]} />
      </mesh>
      <group ref={elbow} position={[0, -0.3, 0]}>
        <mesh castShadow material={m.skin} position={[0, -0.12, 0]}>
          <cylinderGeometry args={[0.06, 0.05, 0.26, 7]} />
        </mesh>
        <mesh castShadow material={m.skin} position={[0, -0.29, 0.01]} scale={[0.8, 1, 0.9]}>
          <icosahedronGeometry args={[0.075, 0]} />
        </mesh>
      </group>
    </group>
  )

  return (
    <group ref={root}>
      {leg(1, hipL, kneeL)}
      {leg(-1, hipR, kneeR)}
      {/* Hips */}
      <mesh castShadow material={m.trousers} position={[0, HIP_Y + 0.05, 0]}>
        <boxGeometry args={[0.36, 0.16, 0.22]} />
      </mesh>
      <group ref={torso}>
        {/* Black T-shirt */}
        <mesh castShadow material={m.shirt} position={[0, 1.15, 0]} scale={[1, 1, 0.62]}>
          <cylinderGeometry args={[0.3, 0.23, 0.58, 12]} />
        </mesh>
        {/* Neck */}
        <mesh material={m.skin} position={[0, 1.47, 0]}>
          <cylinderGeometry args={[0.075, 0.085, 0.12, 7]} />
        </mesh>
        {arm(1, shoulderL, elbowL)}
        {arm(-1, shoulderR, elbowR)}
        <Head m={m} />
      </group>
    </group>
  )
}

function Head({ m }: { m: Record<'skin' | 'hair' | 'eyes' | 'teeth', MeshStandardMaterial> }) {
  return (
    <group position={[0, 1.67, 0]}>
      <mesh castShadow material={m.skin} scale={[0.92, 1.05, 0.98]}>
        <icosahedronGeometry args={[0.22, 2]} />
      </mesh>
      {/* Short hair: a cap over the crown (the faded sides stay close to the head)… */}
      <mesh castShadow material={m.hair} position={[0, 0.02, -0.005]} scale={[0.96, 1.06, 1.02]}>
        <sphereGeometry args={[0.226, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
      </mesh>
      {/* …and a little more volume on top, swept up at the front. */}
      <mesh castShadow material={m.hair} position={[0, 0.19, 0.02]} rotation={[-0.15, 0, 0]} scale={[1, 0.42, 1.12]}>
        <icosahedronGeometry args={[0.16, 1]} />
      </mesh>
      {/* Ears */}
      {[1, -1].map((side) => (
        <mesh key={side} material={m.skin} position={[0.205 * side, 0, -0.01]} scale={[0.45, 1, 0.75]}>
          <icosahedronGeometry args={[0.055, 0]} />
        </mesh>
      ))}
      {/* Eyes and brows */}
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh material={m.eyes} position={[0.075 * side, 0.025, 0.205]}>
            <boxGeometry args={[0.045, 0.035, 0.02]} />
          </mesh>
          <mesh material={m.hair} position={[0.078 * side, 0.08, 0.203]} rotation={[0, 0, -0.12 * side]}>
            <boxGeometry args={[0.085, 0.022, 0.02]} />
          </mesh>
        </group>
      ))}
      {/* Nose */}
      <mesh material={m.skin} position={[0, -0.025, 0.222]}>
        <boxGeometry args={[0.045, 0.07, 0.05]} />
      </mesh>
      {/* Big smile: the lower half of a disc, showing teeth */}
      <mesh material={m.teeth} position={[0, -0.085, 0.205]}>
        <circleGeometry args={[0.065, 10, Math.PI, Math.PI]} />
      </mesh>
    </group>
  )
}
