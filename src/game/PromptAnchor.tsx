import { useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import { carHintPoint, type Level, promptAnchorPoint } from './levels/layout.ts'
import { promptElement } from './promptElement.ts'
import { gameStore } from './store.ts'

/** Space (px) kept between the floating pill and the edges of the game area. */
const MARGIN = 8

/**
 * Places the small pill (HTML) just above the parked car you are beside ("Enter / E"), or the building or kiosk you are at: projects that point to
 * the screen every frame and sets `--anchor-x`/`--anchor-y` and `data-anchored` on it. When the point is off screen,
 * the pill is hidden (the card in the corner still shows the stop).
 */
export function PromptAnchor({ level }: { level: Level }) {
  const camera = useThree((s) => s.camera)
  const canvas = useThree((s) => s.gl.domElement)
  const point = useMemo(() => new Vector3(), [])

  useFrame(() => {
    const el = promptElement()
    if (!el) return
    const { nearby, inside, nearItem, nearCar, parked } = gameStore.getState()
    // On the road: over the parked car you are beside (when the pill shows its keys hint; not on touch), else the
    // building or kiosk you are at. In a room: over the item you are at.
    const anchor =
      inside === null
        ? nearCar && el.classList.contains('play-pill-keys')
          ? carHintPoint(level, parked, nearCar)
          : promptAnchorPoint(level, nearby)
        : inside.phase === 'inside'
          ? (nearItem?.top ?? null)
          : null
    if (!anchor) {
      el.removeAttribute('data-anchored')
      return
    }
    point.set(...anchor).project(camera)
    const box = canvas.getBoundingClientRect()
    const parent = (el.offsetParent as HTMLElement | null)?.getBoundingClientRect() ?? box
    let x = box.left - parent.left + ((point.x + 1) / 2) * box.width
    let y = box.top - parent.top + ((1 - point.y) / 2) * box.height
    const [w, h] = [el.offsetWidth, el.offsetHeight]
    const visible = point.z < 1 && x > 0 && x < parent.width && y > 0 && y < parent.height
    if (!visible) {
      el.removeAttribute('data-anchored')
      return
    }
    // Keep the whole card inside the game area (it sits above the point, its bottom edge on it), and clear of what
    // floats over the top of the page: the site header and the intro card.
    let top = MARGIN
    for (const over of document.querySelectorAll('.site-header, .play-intro')) {
      top = Math.max(top, over.getBoundingClientRect().bottom - parent.top + MARGIN)
    }
    x = Math.min(Math.max(x, w / 2 + MARGIN), parent.width - w / 2 - MARGIN)
    y = Math.max(y, top + h + 10)
    el.style.setProperty('--anchor-x', `${Math.round(x)}px`)
    el.style.setProperty('--anchor-y', `${Math.round(y)}px`)
    el.setAttribute('data-anchored', '')
  })
  return null
}
