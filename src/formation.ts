import type { Unit } from './engine.ts'
import { roster } from './independent.ts'

// Scene coordinates are presentation only. Each of the five zones owns a 96-unit span.
export const feet = 153
export type Positions = Record<Unit, number>
type Slot = { x: number; y: number; width: number; height: number; pointerBelow: boolean }

export function formation(pos: Positions) {
  const slots: Partial<Record<Unit, Slot>> = {}
  for (const zone of new Set(Object.values(pos))) {
    if (!zone) continue
    const center = (zone - 0.5) * 96
    const ground = ([0, 1] as const).filter((id) => pos[id] === zone)
    const air = roster.filter((id) => pos[id] === zone)
    for (const id of ground) {
      const paired = ground.length === 2
      const width = paired ? (id ? 46 : 43) : air.length ? 59 : id ? 93 : 77
      slots[id] = {
        x: center + (paired ? (id ? 24 : -25) : 0),
        y: feet,
        width,
        height: Math.round(width * (id ? 0.96 : 0.915)),
        pointerBelow: !!air.length || (!paired && id === 1),
      }
    }
    const width = air.length === 3 ? 27 : 30
    air.forEach((id, i) => {
      slots[id] = {
        x: center + (i - (air.length - 1) / 2) * (width + 4),
        y: ground.length === 0 ? 132 : ground.length === 2 ? 101 : 94,
        width,
        height: Math.round(width * 0.75),
        pointerBelow: false,
      }
    })
  }
  return slots
}
