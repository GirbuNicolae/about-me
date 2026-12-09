import { KeyboardControls, PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { useEffect, useMemo, useState } from 'react'
import { keyMap } from './controls.ts'
import { BuildingEntry } from './BuildingEntry.tsx'
import { FollowCamera } from './FollowCamera.tsx'
import { PromptAnchor } from './PromptAnchor.tsx'
import { JourneyLevel } from './levels/JourneyLevel.tsx'
import { playableLegs } from './levels/built.ts'
import { buildWorld } from './levels/layout.ts'
import { GRAVITY } from './physics.ts'
import { gameStore, resetGame } from './store.ts'
import { type Quality, qualitySettings } from './quality.ts'
import { RenderStats } from './RenderStats.tsx'
import { prefersReducedMotion } from './support.ts'
import { Sun } from './Sun.tsx'
import { startLoadingModels } from './vehicles/modelLoader.ts'
import { Walker } from './player/Walker.tsx'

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
  // The whole journey: Moldova → Romania → Belgium, joined by border bridges.
  const level = useMemo(() => buildWorld(playableLegs), [])
  const visible = useTabVisible()
  const [quality, setQuality] = useState<Quality>('high')
  const [calm] = useState(prefersReducedMotion)
  const settings = qualitySettings(quality)
  const changeQuality = (q: Quality) => {
    setQuality(q)
    gameStore.setState({ quality: q })
  }
  // Leaving Home ends the game: the next visit starts fresh at the start of the road.
  useEffect(() => resetGame, [])
  // The detailed car models download after the world is playable; until then the simple cars stand in.
  useEffect(() => startLoadingModels(), [])

  return (
    <KeyboardControls map={keyMap} domElement={keyTarget}>
      <Canvas
        aria-hidden="true"
        dpr={settings.dpr}
        shadows
        frameloop={visible ? 'always' : 'never'}
        // Nothing past the fog's end (140 m) can be seen, so nothing past 160 m is drawn.
        camera={{ fov: 50, near: 0.1, far: 160, position: [-5, 7, 12] }}
        // The canvas itself is decorative for assistive tech: everything in it is also real HTML.
        onCreated={({ gl }) => gl.domElement.setAttribute('aria-hidden', 'true')}
      >
        <color attach="background" args={['#bfe3ff']} />
        <fog attach="fog" args={['#bfe3ff', 40, 140]} />
        <hemisphereLight args={['#ffffff', '#6b8f5a', 0.9]} />
        {/* Lowers the resolution and turns shadows off when frames are slow; back up when they recover. */}
        <PerformanceMonitor
          onDecline={() => changeQuality('low')}
          onIncline={() => changeQuality('high')}
          flipflops={3}
          onFallback={() => changeQuality('low')}
        />
        <Sun shadows={settings.shadows} />
        {/* Water far below the road */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(level.road.fromX + level.road.toX) / 2, -7, 0]}>
          <planeGeometry args={[level.road.toX - level.road.fromX + 200, 200]} />
          <meshStandardMaterial color="#5aa9d6" />
        </mesh>
        <Physics gravity={[0, -GRAVITY, 0]}>
          <JourneyLevel level={level} />
          <Walker level={level} />
        </Physics>
        <BuildingEntry level={level} calm={calm} />
        <FollowCamera level={level} calm={calm} />
        <PromptAnchor level={level} />
        <RenderStats />
      </Canvas>
    </KeyboardControls>
  )
}
