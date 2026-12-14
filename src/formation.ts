import type { Unit } from './engine.ts'
import { castArt, figures, type ArtId, type Footprint } from './creatures.ts'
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
        pointerBelow: below && (back.length > 0 || size.height * scale > 77),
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

const standard = castArt()
export function formation(pos: Positions, cast: Record<Unit, ArtId> = standard) {
  const slots: Partial<Record<Unit, Slot>> = {}
  for (const zone of new Set(Object.values(pos))) {
    if (!zone) continue
    const occupants = ([0, ...roster, 1] as const)
      .filter((id) => pos[id] === zone)
      .map((id) => ({ id, size: figures[cast[id]].size }))
    for (const [id, slot] of arrangeZone(zone, occupants)) slots[id] = slot
  }
  return slots
}

// One logical unit has the same number of physical pixels on both axes.
// Round the whole surface once. Keep a 5:2 grid even at fractional device ratios.
export function battlePixels(cssWidth: number, density: number) {
  const blocks = Math.min(384, Math.max(1, Math.round((cssWidth * density) / 5)))
  return { width: blocks * 5, height: blocks * 2, zoom: blocks / 96 }
}
