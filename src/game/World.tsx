import { KeyboardControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { useEffect, useMemo, useState } from 'react'
import { keyMap } from './controls.ts'
import { FollowCamera } from './FollowCamera.tsx'
import { CountryLevel, type LevelTheme } from './levels/CountryLevel.tsx'
import { playableLegs } from './levels/built.ts'
import { buildLevel } from './levels/layout.ts'
import { GRAVITY } from './physics.ts'
import { resetGame } from './store.ts'
import { Walker } from './player/Walker.tsx'

// Moldova's flag colours for the island markers.
const moldovaTheme: LevelTheme = { grass: '#6fae4f', rock: '#8a7a66', step: '#a8a29e', accents: ['#0046ae', '#ffd200', '#cc092f'] }

function useTabVisible() {
  const [visible, setVisible] = useState(() => document.visibilityState !== 'hidden')
  useEffect(() => {
    const onChange = () => setVisible(document.visibilityState !== 'hidden')
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [])
  return visible
}

/**
 * The 3D world. Lazy-loaded (React.lazy) so three.js and Rapier never weigh on the first page load.
 * `keyTarget` is the focusable game area: keys only drive the game while it has focus.
 */
export default function World({ keyTarget }: { keyTarget: HTMLElement }) {
  // Step 7 adds Romania and Belgium; for now the first built leg is the whole world.
  const level = useMemo(() => buildLevel(playableLegs[0]), [])
  const visible = useTabVisible()
  // Leaving Home ends the game: the next visit starts fresh at the start island.
  useEffect(() => resetGame, [])

  return (
    <KeyboardControls map={keyMap} domElement={keyTarget}>
      <Canvas
        aria-hidden="true"
        dpr={[1, 1.5]}
        shadows
        frameloop={visible ? 'always' : 'never'}
        camera={{ fov: 50, near: 0.1, far: 400, position: [-5, 7, 12] }}
        // The canvas itself is decorative for assistive tech: everything in it is also real HTML.
        onCreated={({ gl }) => gl.domElement.setAttribute('aria-hidden', 'true')}
      >
        <color attach="background" args={['#bfe3ff']} />
        <fog attach="fog" args={['#bfe3ff', 40, 140]} />
        <hemisphereLight args={['#ffffff', '#6b8f5a', 0.9]} />
        <directionalLight
          castShadow
          position={[20, 30, 15]}
          intensity={1.6}
          shadow-mapSize={[1024, 1024]}
          shadow-camera-left={-60}
          shadow-camera-right={60}
          shadow-camera-top={30}
          shadow-camera-bottom={-30}
        />
        {/* Water far below the islands */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[level.endX / 2, -7, 0]}>
          <planeGeometry args={[level.endX + 200, 200]} />
          <meshStandardMaterial color="#5aa9d6" />
        </mesh>
        <Physics gravity={[0, -GRAVITY, 0]}>
          <CountryLevel level={level} theme={moldovaTheme} />
          <Walker level={level} />
        </Physics>
        <FollowCamera />
      </Canvas>
    </KeyboardControls>
  )
}
