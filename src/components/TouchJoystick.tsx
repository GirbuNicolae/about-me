import { type PointerEvent, useRef, useState } from 'react'
import { stickVector } from '../game/controls.ts'
import { gameStore } from '../game/store.ts'

const REST = { x: 0, y: 0 }

/**
 * On-screen joystick for touch screens: drag the knob to walk or drive. A pointer-only add-on, hidden from
 * screen readers like the 3D world itself (Fast travel, the Open button and the timeline reach everything).
 */
export function TouchJoystick() {
  const base = useRef<HTMLDivElement>(null)
  const pointer = useRef<number | null>(null)
  const [knob, setKnob] = useState(REST)

  function move(e: PointerEvent<HTMLDivElement>) {
    const el = base.current
    if (!el || pointer.current !== e.pointerId) return
    const box = el.getBoundingClientRect()
    const radius = box.width / 2
    const dx = e.clientX - (box.left + radius)
    const dy = e.clientY - (box.top + radius)
    const length = Math.hypot(dx, dy)
    // The knob stays inside the ring.
    const k = length > radius ? radius / length : 1
    setKnob({ x: dx * k, y: dy * k })
    gameStore.setState({ stick: stickVector(dx, dy, radius) })
  }

  function release(e: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== e.pointerId) return
    pointer.current = null
    setKnob(REST)
    gameStore.setState({ stick: { x: 0, z: 0 } })
  }

  return (
    <div
      ref={base}
      className="joystick"
      aria-hidden="true"
      data-testid="joystick"
      onPointerDown={(e) => {
        if (pointer.current !== null) return
        pointer.current = e.pointerId
        // Keep getting moves when the thumb slides off the ring. (Not every pointer can be captured.)
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          /* keep going without capture */
        }
        move(e)
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
    >
      <div className="joystick-knob" style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }} />
    </div>
  )
}
