import { useFrame } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef } from 'react'
import { Color, type Group, MeshStandardMaterial } from 'three'
import { avatar, type Outfit } from '../../content.ts'
import { damp } from '../camera.ts'
import { WALK_SPEED } from '../physics.ts'
import { gameStore } from '../store.ts'
import { prefersReducedMotion } from '../support.ts'
import { outfitLook } from './outfit.ts'
import { AIR_POSE, CYCLE_PER_METRE, emptyPose, mixPose, walkPose } from './walkCycle.ts'

/** Height of the hip joints above the soles (m). */
const HIP_Y = 0.82
const THIGH = 0.42
const SHIN = 0.4
/** Upper arm and forearm lengths (m). */
const UPPER = 0.3
const FORE = 0.27
/** Round-ness of the shapes: enough segments to read as smooth, within the scene's triangle budget. */
const RADIAL = 14
const CAP = 5

type Joint = RefObject<Group | null>

/** A slightly darker (or, above 1, lighter) shade, for seams, cuffs, collars and pockets. */
const shade = (hex: string, by = 0.82) => `#${new Color(hex).multiplyScalar(by).getHexString()}`

function useMaterials(outfit: Outfit, skin: string, hair: string) {
  const m = useMemo(() => {
    const look = outfitLook(outfit)
    const make = (color: string, roughness = 0.7) => new MeshStandardMaterial({ color, roughness })
    return {
      skin: make(skin, 0.6),
      hair: make(hair, 0.85),
      eyes: make(avatar.eyes, 0.4),
      teeth: make(avatar.teeth, 0.4),
      top: make(outfit.topColour, outfit.top === 'hoodie' ? 0.95 : 0.75),
      trim: make(shade(outfit.topColour), 0.85),
      buttons: make(shade(outfit.topColour, 0.6), 0.5),
      bottom: make(outfit.bottomColour, 0.85),
      bottomTrim: make(shade(outfit.bottomColour, outfit.bottom === 'jeans' ? 1.25 : 0.85), 0.85),
      belt: make('#3a2618', 0.5),
      shoes: make(outfit.shoesColour, outfit.shoes === 'shoes' ? 0.35 : 0.7),
      soles: make(look.soleColour, 0.8),
      backpack: make(outfit.backpack ?? '#000000', 0.8),
      backpackTrim: make(shade(outfit.backpack ?? '#000000', 0.7), 0.85),
    }
  }, [outfit, skin, hair])
  useEffect(() => () => Object.values(m).forEach((mat) => mat.dispose()), [m])
  return m
}

type Materials = ReturnType<typeof useMaterials>

/**
 * The player on foot: a smooth low-poly man modelled on the profile photo (short dark hair, a smile), wearing the
 * outfit of the current journey step: a T-shirt, a hoodie with its hood, a polo or a buttoned shirt; jeans or chinos
 * with a belt; trainers or shoes. A walk cycle is driven by how fast he actually moves, with an in-the-air pose while
 * falling (as at the start). The feet stand at y = 0 of this group; he faces +z.
 */
export function Person({ speed, outfit, skin = avatar.skin, hair = avatar.hair }: { speed: RefObject<number>; outfit: Outfit; skin?: string; hair?: string }) {
  const m = useMaterials(outfit, skin, hair)
  const look = useMemo(() => outfitLook(outfit), [outfit])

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
    <group ref={hip} position={[0.11 * side, HIP_Y, 0]}>
      <mesh castShadow material={m.bottom} position={[0, -THIGH / 2, 0]}>
        <capsuleGeometry args={[0.095, THIGH - 0.1, CAP, RADIAL]} />
      </mesh>
      <group ref={knee} position={[0, -THIGH, 0]}>
        <mesh castShadow material={m.bottom} position={[0, -SHIN / 2 + 0.03, 0]}>
          <capsuleGeometry args={[0.083, SHIN - 0.14, CAP, RADIAL]} />
        </mesh>
        {/* Jeans: a lighter turned-up hem; chinos: a plain one */}
        <mesh material={m.bottomTrim} position={[0, -SHIN + 0.13, 0]}>
          <cylinderGeometry args={[0.087, 0.087, outfit.bottom === 'jeans' ? 0.045 : 0.02, RADIAL]} />
        </mesh>
        <Shoe m={m} trainers={outfit.shoes === 'trainers'} />
      </group>
    </group>
  )

  const long = look.sleeves === 'long'
  const arm = (side: 1 | -1, shoulder: Joint, elbow: Joint) => (
    <group ref={shoulder} position={[0.29 * side, 1.37, 0]} rotation={[0, 0, 0.08 * side]}>
      {/* Shoulder and sleeve */}
      <mesh castShadow material={m.top} position={[0, -0.02, 0]}>
        <sphereGeometry args={[0.1, RADIAL, 10]} />
      </mesh>
      {long ? (
        <mesh castShadow material={m.top} position={[0, -UPPER / 2, 0]}>
          <capsuleGeometry args={[0.078, UPPER - 0.12, CAP, RADIAL]} />
        </mesh>
      ) : (
        <>
          <mesh castShadow material={m.top} position={[0, -0.09, 0]}>
            <cylinderGeometry args={[0.092, 0.088, 0.16, RADIAL]} />
          </mesh>
          {outfit.top === 'polo' && (
            <mesh material={m.trim} position={[0, -0.17, 0]}>
              <cylinderGeometry args={[0.09, 0.09, 0.02, RADIAL]} />
            </mesh>
          )}
          <mesh castShadow material={m.skin} position={[0, -0.21, 0]}>
            <capsuleGeometry args={[0.058, 0.12, CAP, RADIAL]} />
          </mesh>
        </>
      )}
      <group ref={elbow} position={[0, -UPPER, 0]}>
        <mesh castShadow material={long ? m.top : m.skin} position={[0, -FORE / 2 + 0.02, 0]}>
          <capsuleGeometry args={[long ? 0.07 : 0.055, FORE - 0.1, CAP, RADIAL]} />
        </mesh>
        {long && (
          // Cuff (a shirt's) or ribbed band (a hoodie's)
          <mesh material={m.trim} position={[0, -FORE + 0.04, 0]}>
            <cylinderGeometry args={[0.062, 0.062, 0.05, RADIAL]} />
          </mesh>
        )}
        {/* Hand */}
        <mesh castShadow material={m.skin} position={[0, -FORE - 0.04, 0.01]} scale={[0.75, 1.1, 0.95]}>
          <sphereGeometry args={[0.065, 12, 10]} />
        </mesh>
      </group>
    </group>
  )

  return (
    <group ref={root}>
      {leg(1, hipL, kneeL)}
      {leg(-1, hipR, kneeR)}
      {/* Hips */}
      <mesh castShadow material={m.bottom} position={[0, HIP_Y + 0.05, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.75]}>
        <capsuleGeometry args={[0.13, 0.13, CAP, RADIAL]} />
      </mesh>
      {look.belt && (
        <mesh material={m.belt} position={[0, HIP_Y + 0.14, 0]} scale={[1, 1, 0.72]}>
          <cylinderGeometry args={[0.215, 0.215, 0.045, 28]} />
        </mesh>
      )}
      <group ref={torso}>
        <Top m={m} outfit={outfit} />
        {outfit.backpack && <Backpack m={m} />}
        {/* Neck */}
        <mesh material={m.skin} position={[0, 1.47, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 0.14, RADIAL]} />
        </mesh>
        {arm(1, shoulderL, elbowL)}
        {arm(-1, shoulderR, elbowR)}
        <Head m={m} />
      </group>
    </group>
  )
}

/** A backpack on his back (the school years): the bag, a front pocket, and the straps over the shoulders. */
function Backpack({ m }: { m: Materials }) {
  return (
    <>
      <mesh castShadow material={m.backpack} position={[0, 1.16, -0.28]}>
        <boxGeometry args={[0.34, 0.42, 0.16]} />
      </mesh>
      <mesh material={m.backpackTrim} position={[0, 1.06, -0.37]}>
        <boxGeometry args={[0.26, 0.16, 0.04]} />
      </mesh>
      {[1, -1].map((side) => (
        <group key={side}>
          {/* Over the shoulder, then down the chest */}
          <mesh material={m.backpackTrim} position={[0.11 * side, 1.49, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
            <boxGeometry args={[0.05, 0.36, 0.02]} />
          </mesh>
          <mesh material={m.backpackTrim} position={[0.11 * side, 1.3, 0.19]} rotation={[0.12, 0, 0]}>
            <boxGeometry args={[0.05, 0.3, 0.02]} />
          </mesh>
        </group>
      ))}
    </>
  )
}

/** The torso garment, with the parts that make each top what it is. */
function Top({ m, outfit }: { m: Materials; outfit: Outfit }) {
  const look = outfitLook(outfit)
  const bulk = look.hood ? 1.06 : 1
  return (
    <>
      <mesh castShadow material={m.top} position={[0, 1.15, 0]} scale={[1.33 * bulk, 1, 0.78 * bulk]}>
        <capsuleGeometry args={[0.215, 0.3, 6, 28]} />
      </mesh>
      {/* Hem: a ribbed band on a hoodie, an untucked edge otherwise; a shirt is tucked in (the belt shows) */}
      {outfit.top !== 'shirt' && (
        <mesh material={m.trim} position={[0, 0.94, 0]} scale={[1.33 * bulk, 1, 0.78 * bulk]}>
          <cylinderGeometry args={[0.2, 0.2, look.hood ? 0.06 : 0.025, 28]} />
        </mesh>
      )}
      {/* Neckline: crew neck on a T-shirt, a turned-down collar on a polo or shirt */}
      {!look.collar && !look.hood && (
        <mesh material={m.trim} position={[0, 1.41, 0.01]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.85, 1]}>
          <torusGeometry args={[0.085, 0.018, 8, 28]} />
        </mesh>
      )}
      {look.collar && (
        <>
          <mesh material={m.top} position={[0, 1.43, -0.005]} rotation={[Math.PI / 2 + 0.25, 0, 0]} scale={[1, 0.9, 1]}>
            <torusGeometry args={[0.09, 0.03, 8, 28]} />
          </mesh>
          {[1, -1].map((side) => (
            <mesh key={side} material={m.top} position={[0.055 * side, 1.37, 0.135]} rotation={[-0.35, 0, -0.5 * side]}>
              <boxGeometry args={[0.07, 0.09, 0.015]} />
            </mesh>
          ))}
        </>
      )}
      {look.placket !== 'none' && (
        <>
          <mesh material={m.trim} position={[0, look.placket === 'full' ? 1.12 : 1.3, 0.172]} rotation={[0.08, 0, 0]}>
            <boxGeometry args={[0.035, look.placket === 'full' ? 0.42 : 0.1, 0.01]} />
          </mesh>
          {(look.placket === 'full' ? [1.3, 1.2, 1.1, 1.0] : [1.32, 1.27]).map((y) => (
            <mesh key={y} material={m.buttons} position={[0, y, 0.18]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.009, 0.009, 0.006, 8]} />
            </mesh>
          ))}
        </>
      )}
      {look.hood && (
        <>
          {/* The hood lies on the back of the shoulders, with a thick rim around the neck */}
          <mesh castShadow material={m.top} position={[0, 1.43, -0.12]} rotation={[0.5, 0, 0]} scale={[1, 0.7, 0.75]}>
            <sphereGeometry args={[0.16, RADIAL, 10]} />
          </mesh>
          <mesh material={m.trim} position={[0, 1.43, 0]} rotation={[Math.PI / 2 + 0.15, 0, 0]}>
            <torusGeometry args={[0.105, 0.035, 8, 28]} />
          </mesh>
          {/* Drawstrings */}
          {[1, -1].map((side) => (
            <mesh key={side} material={m.trim} position={[0.04 * side, 1.3, 0.17]}>
              <cylinderGeometry args={[0.008, 0.008, 0.14, 6]} />
            </mesh>
          ))}
          {/* Front pocket */}
          <mesh material={m.trim} position={[0, 1.03, 0.165]} rotation={[-0.1, 0, 0]}>
            <boxGeometry args={[0.26, 0.12, 0.012]} />
          </mesh>
        </>
      )}
    </>
  )
}

/** A trainer (chunky, light sole) or a leather shoe (slim, dark sole), rounded at the toe. */
function Shoe({ m, trainers }: { m: Materials; trainers: boolean }) {
  const soleH = trainers ? 0.04 : 0.022
  return (
    <group position={[0, -SHIN + 0.015, 0.05]}>
      <mesh castShadow material={m.shoes} position={[0, 0.035 + soleH / 2, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, trainers ? 0.85 : 0.7]}>
        <capsuleGeometry args={[0.07, 0.15, CAP, RADIAL]} />
      </mesh>
      <mesh material={m.soles} position={[0, soleH / 2 - 0.02, 0.005]} scale={[1, 1, 3.1]}>
        <cylinderGeometry args={[0.072, 0.072, soleH, RADIAL]} />
      </mesh>
    </group>
  )
}

function Head({ m }: { m: Materials }) {
  return (
    <group position={[0, 1.67, 0]}>
      <mesh castShadow material={m.skin} scale={[0.92, 1.05, 0.98]}>
        <sphereGeometry args={[0.22, 24, 18]} />
      </mesh>
      {/* Short hair: a cap over the crown (the faded sides stay close to the head)… */}
      <mesh castShadow material={m.hair} position={[0, 0.02, -0.005]} scale={[0.96, 1.06, 1.02]}>
        <sphereGeometry args={[0.226, 24, 10, 0, Math.PI * 2, 0, Math.PI * 0.4]} />
      </mesh>
      {/* …and a little more volume on top, swept up at the front. */}
      <mesh castShadow material={m.hair} position={[0, 0.19, 0.02]} rotation={[-0.15, 0, 0]} scale={[1, 0.42, 1.12]}>
        <sphereGeometry args={[0.16, 18, 10]} />
      </mesh>
      {/* Ears */}
      {[1, -1].map((side) => (
        <mesh key={side} material={m.skin} position={[0.205 * side, 0, -0.01]} scale={[0.45, 1, 0.75]}>
          <sphereGeometry args={[0.055, 10, 8]} />
        </mesh>
      ))}
      {/* Eyes and brows */}
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh material={m.eyes} position={[0.075 * side, 0.025, 0.2]} scale={[1, 0.8, 0.5]}>
            <sphereGeometry args={[0.024, 10, 8]} />
          </mesh>
          <mesh material={m.hair} position={[0.078 * side, 0.08, 0.2]} rotation={[0, 0, Math.PI / 2 - 0.12 * side]}>
            <capsuleGeometry args={[0.011, 0.065, 3, 6]} />
          </mesh>
        </group>
      ))}
      {/* Nose */}
      <mesh material={m.skin} position={[0, -0.025, 0.215]} scale={[0.7, 1.1, 0.9]}>
        <sphereGeometry args={[0.035, 10, 8]} />
      </mesh>
      {/* Big smile: the lower half of a disc, showing teeth */}
      <mesh material={m.teeth} position={[0, -0.085, 0.205]}>
        <circleGeometry args={[0.065, 16, Math.PI, Math.PI]} />
      </mesh>
    </group>
  )
}
