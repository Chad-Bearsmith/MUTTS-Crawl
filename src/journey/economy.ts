import { budget, type EnemyPackage } from '../rules/creation.ts'
import { stream } from '../rules/construction.ts'

import { price } from '../rules/equipment.ts'
export { price } from '../rules/equipment.ts'

// One unit is a fresh solo victory. Tie the slope to the existing price
// schedule and keep the Basic Foe's ten coins even at the bottom of the curve.
export function unitPay(bp: number) {
  return 10 + Math.round((price(bp) - price(100)) / 40)
}

// A patrol settles once. Include every original member, even if defeated
// earlier. Additional units or summons in the combat are never paid again.
export function combatPay(streak: number, tiers: EnemyPackage[]) {
  const base = tiers.reduce((n, tier) => n + unitPay(budget(tier).limit), 0)
  return Math.round(base * (1 + Math.min(2, streak) / 2))
}
export const clearPay = (bp = 100) => unitPay(bp) * 3
export const treasurePay = (roll: number, bp = 100) => Math.round((unitPay(bp) * (5 + (roll % 11))) / 10)

export function validLimit(bp: number) {
  return Number.isInteger(bp) && bp >= 100 && bp <= 300 && bp % 25 === 0
}

// Draw the original shelf first. Leave at least one inexpensive slot in
// stores. Finds have a separate, lower chance of rolling at full power.
export function equipmentBands(r: ReturnType<typeof stream>, limit: number, find: boolean) {
  const bands = [r.pick([50, 75, 100]), r.pick([10, 25, 50]), r.pick([100, 125, 150])]
  if (limit <= 150) return bands
  const draw = () => Math.max(100, limit - r.pick(find ? [0, 1, 1, 2, 2, 3] : [0, 0, 1, 2]) * 25)
  if (find) {
    for (let k = 0; k < 3; k++) if (r.draw(100) < [40, 20, 60][k]) bands[k] = draw()
  } else {
    if (r.draw(100) < 85) bands[2] = draw()
    const kind = r.draw(5)
    if (kind < 3) bands[kind === 2 ? 1 : 0] = draw()
  }
  return bands
}
