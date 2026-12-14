import type { Unit } from './engine.ts'
import { creatures, type Footprint } from './creatures.ts'
import { roster } from './independent.ts'

// These dimensions reserve space in the 480 × 192 scene. Never use them for targeting.
export const feet = 153
export type Positions = Record<Unit, number>
type Slot = { x: number; y: number; width: number; height: number; pointerBelow: boolean }

// A second rank can also hold grounded figures. Keep allies and foes in caller order.
export function arrangeZone<T>(zone: number, figures: { id: T; size: Footprint }[]) {
  const slots = new Map<T, Slot>()
  const ground = figures.filter((f) => !f.size.airborne)
  const air = figures.filter((f) => f.size.airborne)
  const front = ground.slice(0, 3)
  const back = [...ground.slice(3), ...air]
  function rank(items: typeof figures, baseline: number, ceiling: number, below: boolean) {
    const spacing = 96 / items.length
    items.forEach(({ id, size }, i) => {
      const scale = Math.min(1, (spacing - 4) / size.width, (baseline - ceiling) / size.height)
      slots.set(id, {
        x: (zone - 1) * 96 + (i + 0.5) * spacing,
        y: baseline,
        width: Math.floor(size.width * scale),
        height: Math.floor(size.height * scale),
        pointerBelow: below,
      })
    })
  }
  if (front.length) rank(front, feet, !back.length ? 60 : back.length >= 3 ? 94 : 103, true)
  if (back.length) {
    const baseline = front.length
      ? Math.min(...front.map(({ id }) => feet - slots.get(id)!.height)) - 5
      : 133
    rank(back, baseline, 65, false)
  }
  return slots
}

const sizes: Record<Unit, Footprint> = {
  0: { width: 77, height: 71, airborne: false },
  1: creatures.frog.size,
  pip: creatures.pip.size,
  cog: creatures.cog.size,
  glim: creatures.glim.size,
}

export function formation(pos: Positions, footprints = sizes) {
  const slots: Partial<Record<Unit, Slot>> = {}
  for (const zone of new Set(Object.values(pos))) {
    if (!zone) continue
    const figures = ([0, ...roster, 1] as const)
      .filter((id) => pos[id] === zone)
      .map((id) => ({ id, size: footprints[id] }))
    for (const [id, slot] of arrangeZone(zone, figures)) slots[id] = slot
  }
  return slots
}
