import { useMemo } from 'react'
import { AdditiveBlending, BoxGeometry, CircleGeometry, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { useTheme } from '../../lib/theme.ts'
import { partsGeometry } from './buildings.ts'
import { lampBulb, lampParts, streetLamps } from './lamps.ts'
import type { Level } from './layout.ts'

const posts = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.6 })
const bulbOff = new MeshStandardMaterial({ color: '#e7e5df', roughness: 0.4 })
const bulbOn = new MeshStandardMaterial({ color: '#fff4cf', emissive: '#ffd98a', emissiveIntensity: 2.2 })
/** The light on the ground under each lamp at night: a soft warm disc, added to what is under it. */
const pool = new MeshBasicMaterial({
  color: '#ffb04a',
  transparent: true,
  opacity: 0.2,
  fog: false,
  blending: AdditiveBlending,
  depthWrite: false,
})

/**
 * Street lamps along both pavements. By day they are just posts; in dark mode (night in the game) their bulbs glow and
 * each throws a pool of warm light on the road. Three meshes for all of them: posts, bulbs and pools.
 */
export function Lamps({ level }: { level: Level }) {
  const night = useTheme() === 'dark'
  const lamps = useMemo(() => streetLamps(level), [level])
  const postGeometry = useMemo(
    () => partsGeometry(`lamps:${level.road.fromX}:${level.road.toX}`, () => lamps.flatMap(lampParts)),
    [lamps, level],
  )
  const { bulbs, pools } = useMemo(() => {
    const b = lamps.map((lamp) => {
      const g = new BoxGeometry(0.26, 0.06, 0.38)
      g.translate(...lampBulb(lamp).bulb)
      return g
    })
    const p = lamps.map((lamp) => {
      const g = new CircleGeometry(2.6, 24)
      g.rotateX(-Math.PI / 2)
      const [x, z] = lampBulb(lamp).pool
      g.translate(x, 0.025, z)
      return g
    })
    return { bulbs: mergeGeometries(b), pools: mergeGeometries(p) }
  }, [lamps])
  return (
    <>
      <mesh geometry={postGeometry} material={posts} castShadow />
      <mesh geometry={bulbs} material={night ? bulbOn : bulbOff} />
      <mesh geometry={pools} material={pool} visible={night} renderOrder={1} />
    </>
  )
}
