import type { Unit } from './engine.ts'
import { castArt, figures, type ArtId, type Footprint } from './creatures.ts'
import { roster } from './independent.ts'

// One 74-unit column per Combat Zone. Poses use two source pixels per unit.
// Layer crowded groups without changing anyone’s scale or legal position.
export const feet = 208
export type Positions = Record<Unit, number>
type Slot = { x: number; y: number; width: number; height: number; pointerBelow: boolean }
export function arrangeZone<T>(zone: number, figures: { id: T; size: Footprint }[]) {
  const slots = new Map<T, Slot>()
  const count = figures.length
  const step = count > 1 ? Math.min(62, 144 / (count - 1)) : 0
  figures.forEach(({ id, size }, i) => {
    const width = size.width / 2,
      height = size.height / 2
    const drift = count > 1 ? (i % 2 ? 1 : -1) * Math.min(7, 37 - width / 2) : 0
    const base = count === 1 ? feet : Math.round(185 + step * (i - (count - 1) / 2))
    slots.set(id, {
      x: (zone - 0.5) * 74 + drift,
      y: base - (size.airborne && count <= 2 ? 15 : 0),
      width,
      height,
      pointerBelow: false,
    })
  })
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

// Integer density for the Phaser canvas, independent of CSS letterboxing.
export function battlePixels(cssWidth: number, density: number) {
  const zoom = Math.max(1, Math.min(6, Math.round((cssWidth * density) / 370)))
  return { width: 370 * zoom, height: 288 * zoom, zoom }
}
