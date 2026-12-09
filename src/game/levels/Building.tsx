import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense, useMemo } from 'react'
import { Color, MeshStandardMaterial } from 'three'
import { windowGlow } from '../night.ts'
import { boardText, BUILDING_SCALE, GLASS_FACADE, WINDOW, BUILDING_SITE, buildingGeometry, frontShift, type SignSpot, signSpot } from './buildings.ts'
import { type BuildingSite, BUILDING_FRONT_Z, GRASS_TOP, stopAccent } from './layout.ts'

/** One material for every building: the colours are in the geometry. */
const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85 })
// At night the windows light up: faces in the window colour glow warm (a glass facade, more softly). The colours
// are compared in the shader, so it stays one material and one draw call per building.
material.onBeforeCompile = (shader) => {
  shader.uniforms.uGlow = windowGlow
  shader.uniforms.uWindow = { value: new Color(WINDOW) }
  shader.uniforms.uGlass = { value: new Color(GLASS_FACADE) }
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform float uGlow;\nuniform vec3 uWindow;\nuniform vec3 uGlass;\nvoid main() {')
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float isWindow = 1.0 - step(0.02, distance(vColor.rgb, uWindow));
      float isGlass = 1.0 - step(0.02, distance(vColor.rgb, uGlass));
      totalEmissiveRadiance += uGlow * (isWindow * 0.55 + isGlass * 0.18) * vec3(1.0, 0.72, 0.34);`,
    )
}

/**
 * The name on the building's board (the board itself is part of the building's geometry). The same name is in the
 * HTML around the game (stop prompt, timeline, inside card), so the canvas stays decorative.
 */
function NameText({ spot, text }: { spot: SignSpot; text: string }) {
  const { position, width, height } = spot
  const fitted = boardText(text, width, height)
  return (
    <Suspense fallback={null}>
      <Text
        font={interBold}
        position={[position[0], position[1], position[2] + 0.06]}
        fontSize={fitted.fontSize}
        textAlign="center"
        anchorX="center"
        anchorY="middle"
        color="#ffffff"
      >
        {fitted.text}
      </Text>
    </Suspense>
  )
}

/**
 * The building behind a bus stop, or behind neighbouring stops of one company (one wide building, with one entrance in
 * the middle and the name once): one mesh (one draw call) with its name board, and the name on it.
 */
export function Building({ site }: { site: BuildingSite }) {
  const { stops, x } = site
  const first = stops[0]
  const style = useMemo(() => ({ seed: first.company, flag: first.flag, emblem: first.flagEmblem, accent: stopAccent(first) }), [first])
  // A shared building takes the tallest of its stops' buildings, as wide as all their shelters, with one entrance.
  const building = useMemo(() => {
    if (stops.length === 1) return first.building
    const tallest = stops.reduce((a, b) => ((b.building.floors ?? 2) > (a.building.floors ?? 2) ? b : a))
    return { ...tallest.building, span: stops[stops.length - 1].x - first.x }
  }, [stops, first])
  const geometry = useMemo(() => buildingGeometry(building, style), [building, style])
  const shift = useMemo(() => frontShift(building, style), [building, style])
  const spot = signSpot(building)
  return (
    <group position={[x, GRASS_TOP, BUILDING_FRONT_Z - BUILDING_SITE.depth / 2]} scale={BUILDING_SCALE}>
      <mesh geometry={geometry} material={material} castShadow receiveShadow />
      <group position={[0, 0, shift]}>
        <NameText spot={spot} text={first.sign} />
      </group>
    </group>
  )
}
