import { useMemo } from 'react'
import { ExtrudeGeometry, MeshStandardMaterial, Shape } from 'three'
import { countryOutline } from './countryShapes.ts'
import { GRASS_TOP, type Verge } from './layout.ts'

/** Thickness of the land: grass on top, earth down the sides, to below the water line. */
const THICKNESS = 2.6

const grass = new MeshStandardMaterial({ color: '#6fae4f', flatShading: true })
const earth = new MeshStandardMaterial({ color: '#8a7a66', flatShading: true })
const materials = [grass, earth]

/**
 * The country's land in the shape of the country on the map, just under the strip the road runs on, so from above
 * each island reads as Moldova, Romania or Belgium.
 */
export function CountryLand({ verge }: { verge: Verge }) {
  const geometry = useMemo(() => {
    const points = countryOutline(verge)
    // The shape is drawn in x / -z, then laid flat: after rotating -90° about x, the shape's y becomes -z.
    const shape = new Shape()
    points.forEach(([x, z], i) => (i === 0 ? shape.moveTo(x, -z) : shape.lineTo(x, -z)))
    shape.closePath()
    const g = new ExtrudeGeometry(shape, { depth: THICKNESS, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    // Its top a little under the strip's grass, so the two never fight where they overlap.
    g.translate(0, GRASS_TOP - 0.03 - THICKNESS, 0)
    return g
  }, [verge])
  return <mesh geometry={geometry} material={materials} receiveShadow />
}
