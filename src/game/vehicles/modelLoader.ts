// The detailed car models (.glb) load lazily: the world starts with the simple box-and-cylinder cars, and once
// it is playable and the browser is idle, the detailed ones download one at a time (the current car first) and
// replace them.
import type { Group } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { createStore } from 'zustand/vanilla'
import { checkpoints, type VehicleId } from '../../content.ts'
import { gameStore } from '../store.ts'
import type { CarId } from './shapes.ts'

/** The car's .glb, made by `npm run models` (scripts/build-car-models.ts). */
export const carModelUrl = (id: CarId) => `${import.meta.env.BASE_URL}models/${id}.glb`

/** Detailed models that have arrived, by car. Cars not in here are shown as the simple model. */
export const modelStore = createStore<{ scenes: Partial<Record<CarId, Group>> }>(() => ({ scenes: {} }))

/** Which model to show for a car right now. */
export const carVariant = (id: CarId, scenes: Partial<Record<CarId, Group>>) => (scenes[id] ? 'detailed' : 'simple')

/** The cars in download order: the one you are in first, then the rest in journey order. */
export function carLoadOrder(current: VehicleId): CarId[] {
  const journeyCars = checkpoints.map((c) => c.vehicle).filter((v): v is CarId => v !== 'walk')
  const order = current === 'walk' ? journeyCars : [current, ...journeyCars]
  return [...new Set(order)]
}

type Load = (url: string) => Promise<{ scene: Group }>
const gltf = new GLTFLoader()
const loadGltf: Load = (url) => gltf.loadAsync(url)

/** Downloads the models one by one. A model that fails keeps its simple car (and the rest still load). */
export async function loadModels(order: CarId[], load: Load = loadGltf) {
  for (const id of order) {
    if (modelStore.getState().scenes[id]) continue
    try {
      const { scene } = await load(carModelUrl(id))
      modelStore.setState((s) => ({ scenes: { ...s.scenes, [id]: scene } }))
    } catch (error) {
      console.warn(`Car model ${id} failed to load, keeping the simple one.`, error)
    }
  }
}

const whenIdle = (fn: () => void) =>
  typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200)

let started = false

/**
 * Starts the downloads once the world is playable (the player has landed) and the browser is idle. Only once per
 * page: the models stay cached when you leave Home and come back.
 */
export function startLoadingModels(load: Load = loadGltf): () => void {
  if (started) return () => {}
  let cancelled = false
  const begin = () => {
    if (started || cancelled) return
    started = true
    whenIdle(() => void loadModels(carLoadOrder(gameStore.getState().vehicle), load))
  }
  if (gameStore.getState().grounded) {
    begin()
    return () => {
      cancelled = true
    }
  }
  const unsubscribe = gameStore.subscribe((s) => {
    if (!s.grounded) return
    unsubscribe()
    begin()
  })
  return () => {
    cancelled = true
    unsubscribe()
  }
}

/** For tests: forget what was loaded and started. */
export function resetModels() {
  started = false
  modelStore.setState({ scenes: {} }, true)
}

if (typeof window !== 'undefined' && window.__aboutMeGame) {
  window.__aboutMeGame.modelsReady = () => Object.keys(modelStore.getState().scenes)
}
