import interBold from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import { Text } from '@react-three/drei'
import { Suspense } from 'react'
import { type Border, ROAD } from './layout.ts'

/** How far (m) each country's name is painted from the border line, either side. */
export const BORDER_NAME_OFFSET = 1.1
const PAINT = '#f8fafc'
/** Lies flat on the road, its letters along the line (across the road), their tops pointing the way you drive. */
const FLAT_ALONG_LINE: [number, number, number] = [-Math.PI / 2, 0, -Math.PI / 2]

/**
 * A border painted on the road: a solid line right across it, with the country you leave written along the line on
 * its side and the one you enter on the other (e.g. MOLDOVA | ROMANIA). The country is also in the HTML status bar.
 */
export function BorderLine({ border }: { border: Border }) {
  const names: [string, number][] = [
    [border.previous, -BORDER_NAME_OFFSET],
    [border.country, BORDER_NAME_OFFSET],
  ]
  return (
    <group position={[border.x, 0, 0]}>
      <mesh position={[0, 0.012, 0]} receiveShadow>
        <boxGeometry args={[0.3, 0.02, ROAD.width - 0.4]} />
        <meshStandardMaterial color={PAINT} />
      </mesh>
      <Suspense fallback={null}>
        {names.map(([name, dx]) => (
          <Text
            key={name}
            font={interBold}
            position={[dx, 0.03, 0]}
            rotation={FLAT_ALONG_LINE}
            fontSize={0.75}
            letterSpacing={0.08}
            anchorX="center"
            anchorY="middle"
            color={PAINT}
          >
            {name.toUpperCase()}
          </Text>
        ))}
      </Suspense>
    </group>
  )
}
