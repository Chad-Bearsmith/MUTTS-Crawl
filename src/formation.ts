import type { Unit } from './engine.ts'
import { castArt, figures, type ArtId, type Footprint } from './creatures.ts'
import { roster } from './independent.ts'

import { zoneWidth, density } from './pixels.ts'
// One 68-unit column per Combat Zone. Poses use two source pixels per unit.
// Layer crowded groups without changing anyone’s scale or legal position.
export const feet = 195
export type Positions = Record<Unit, number>
type Slot = { x: number; y: number; width: number; height: number; pointerBelow: boolean }
export function arrangeZone<T>(zone: number, figures: { id: T; size: Footprint }[]) {
  const slots = new Map<T, Slot>()
  const count = figures.length
  const step = count > 1 ? Math.min(62, 132 / (count - 1)) : 0
  figures.forEach(({ id, size }, i) => {
    const width = size.width / density,
      height = size.height / density
    const drift = count > 1 ? (i % 2 ? 1 : -1) * Math.min(7, zoneWidth / 2 - width / 2) : 0
    const base = count === 1 ? feet : Math.round(178 + step * (i - (count - 1) / 2))
    slots.set(id, {
      x: (zone - 0.5) * zoneWidth + drift,
      y: base - (size.airborne && count <= 2 ? 15 : 0),
      width,
      height,
      pointerBelow: false,
    })
  })
  return slots
}

type Fighter = { id: string; allied: boolean; defeated: boolean }

// The source poses look right. In a crowd, face the selected opponent first,
// otherwise the nearest standing opponent. Use the actual staggered anchors.
export function facesLeft(
  unit: Fighter,
  field: readonly Fighter[],
  slots: ReadonlyMap<string, { x: number }>,
  source: string,
  targets: readonly string[]
) {
  const x = slots.get(unit.id)!.x
  let direction = !unit.allied
  let best = Infinity
  let engaged = false
  for (const other of field) {
    const pos = slots.get(other.id)
    if (!pos || other.allied === unit.allied || other.defeated) continue
    const pair =
      unit.id === source ? targets.includes(other.id) : other.id === source && targets.includes(unit.id)
    const distance = Math.abs(pos.x - x)
    if ((pair && !engaged) || (pair === engaged && distance < best)) {
      engaged = pair
      best = distance
      direction = pos.x === x ? !unit.allied : pos.x < x
    }
  }
  return direction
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
