// SRD Skill Advancement and Wealth & Rewards. Crawl trains after a dungeon clear.
import { resolveRoll } from '../dice.ts'
import { lookup, type Binding } from './library.ts'
import { reduce, type Condition } from './conditions.ts'
function points(bp: number) {
  if (!Number.isSafeInteger(bp) || bp <= 0) throw Error('Invalid BP')
  return bp
}
export function training(bp: number) {
  return points(2 * 5 ** Math.max(0, Math.floor(points(bp) / 50) - 1))
}
export function improvementGain(total: number, die: number) {
  if (!Number.isSafeInteger(total) || !Number.isInteger(die) || die < 1 || die > 100)
    throw Error('Invalid Improvement')
  const { critical, degrees } = resolveRoll(die, total, 'ordinary')
  return (degrees >= 0 ? 2 : 4) + Number(critical)
}
export function clearFatigue(all: Condition[]) {
  reduce(all, 'Bane', 'Fatigue', Number.MAX_SAFE_INTEGER)
  for (const c of all) if (c.label === 'Fatigue' && !c.environment) c.static = 0
}
export type Reward = { id: string; owner: string; bindings: Binding[] }
export function transfer(
  rewards: Reward[],
  id: string,
  recipient: string,
  combat?: { zones: Record<string, number>; ap: Record<string, number>; payer: string }
) {
  const item = rewards.find((r) => r.id === id)
  if (
    !item ||
    item.owner === recipient ||
    !item.bindings.some((t) => t.id === 'reward-unique.transferable') ||
    !item.bindings.some((t) => lookup(t.id).label === 'No Improvement')
  )
    throw Error('Invalid transfer')
  const previous = item.owner
  const group = rewards.filter(
    (r) => r === item || r.bindings.some((b) => b.id === 'reward-unique.attached-to-x' && b.x === id)
  )
  if (group.some((r) => r.owner !== previous)) throw Error('Mismatched ownership')
  if (combat) {
    const { zones, ap, payer } = combat
    if (
      !zones[previous] ||
      zones[previous] !== zones[recipient] ||
      ![previous, recipient].includes(payer) ||
      !(ap[payer] >= 1)
    )
      throw Error('Invalid transfer in combat')
    ap[payer]--
  }
  for (const r of group) r.owner = recipient
}

// Damage & Defeat → Resting. Clear Fatigue before querying Health.
export function rest(
  all: Condition[],
  damage: number,
  threshold: number,
  rollHealth: () => ReturnType<typeof resolveRoll>
) {
  clearFatigue(all)
  if (!damage) return 0
  const r = rollHealth()
  if (r.degrees < 0) return r.critical ? Math.min(threshold, damage - r.degrees) : damage
  return r.critical ? 0 : Math.max(0, damage - r.degrees)
}
