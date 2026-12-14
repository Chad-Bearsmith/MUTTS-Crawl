// Basics & Dice Rules, Expertise, Skill Advancement, Scenes & Downtime,
// Objectives & Obstacles, Resting, Wealth & Rewards. No campaign pacing policy.
import { resolveRoll } from '../dice.ts'
import { checkStructure, lookup, priceTags, type Binding } from './library.ts'
import { apply, reduce, type Condition } from './conditions.ts'

type Roll = ReturnType<typeof resolveRoll>
export function assisting(totals: (number | null)[]) {
  return Math.ceil(totals.reduce<number>((a, v) => a + (v ?? 25), 0) / 5)
}
export function group(totals: (number | null)[], lead: number, difficulty = 0) {
  const values = totals.map((v) => v ?? 25)
  if (values[lead] !== Math.min(...values)) throw Error('Choose a lowest total')
  return values[lead] + assisting(values.filter((_, i) => i !== lead)) + difficulty
}
export function opposedExpertise<T extends { degrees: number; total: number }>(rolls: T[]) {
  const degrees = Math.max(...rolls.map((r) => r.degrees))
  const best = rolls.filter((r) => r.degrees === degrees)
  const total = Math.max(...best.map((r) => r.total))
  return best.filter((r) => r.total === total)
}
function points(bp: number) {
  if (!Number.isSafeInteger(bp) || bp <= 0) throw Error('Invalid BP')
  return bp
}
export function training(bp: number) {
  return points(2 * 5 ** Math.max(0, Math.floor(points(bp) / 50) - 1))
}
export function learning(bp: number, highest: number) {
  if (points(bp) > points(highest)) throw Error('Exceeds highest BP')
  let wealth = Math.min(100, bp)
  for (let rest = bp - 100, rate = 5; rest > 0; rest -= 50, rate *= 5)
    wealth = points(wealth + rate * Math.min(50, rest))
  return { wealth, activities: Math.ceil(wealth / 5) }
}
export function improvementGain(total: number, die: number) {
  if (!Number.isSafeInteger(total) || !Number.isInteger(die) || die < 1 || die > 100)
    throw Error('Invalid Improvement')
  const { critical, degrees } = resolveRoll(die, total, 'ordinary')
  return (degrees >= 0 ? 2 : 4) + Number(critical)
}
export function improve(
  bp: number,
  bindings: Binding[],
  die: number,
  upgrade: { add?: Binding; remove?: Binding } = {}
) {
  if (
    !Number.isInteger(die) ||
    die < 1 ||
    die > 100 ||
    bindings.some((b) => lookup(b.id).label === 'No Improvement')
  )
    throw Error('Invalid Improvement')
  const gain = improvementGain(bp - priceTags(bindings), die)
  if (upgrade.remove && !bindings.includes(upgrade.remove)) throw Error('Unknown Tag')
  const next = bindings.filter((b) => b !== upgrade.remove)
  if (upgrade.add) next.push(upgrade.add)
  checkStructure(next, true)
  const cost = priceTags(next)
  const total = points(bp + gain - cost)
  if (cost < 0) throw Error('Negative cost requires approval')
  if (next.some((t) => t.id === 'function.passive')) {
    return {
      bp: bp + gain,
      bindings: next,
      magnitude: points(Math.floor(total / 5)),
      remainder: total % 5,
    }
  }
  return { bp: bp + gain, bindings: next, total }
}
export function downtime(roll: Roll, activity: 'Objective' | 'Endeavor') {
  const gain = Math.max(0, roll.degrees) * (roll.critical ? 2 : 1)
  return {
    activities: activity === 'Endeavor' ? 10 : 1,
    gain,
    choice:
      roll.critical && roll.degrees < 0
        ? ['Narrative complication', 'Disadvantage on next attempt']
        : [],
  }
}
export function intervalWithoutRest(all: Condition[]) {
  const before = all.find((c) => c.label === 'Fatigue' && c.static !== undefined && !c.environment)
  const temp: Condition[] = [...all]
  const added: Condition = { kind: 'Bane', label: 'Fatigue', magnitude: 10, static: 10 }
  apply(temp, added)
  if (temp.length === all.length) return
  const m = temp.at(-1)!.magnitude
  if (before) {
    before.magnitude += m
    before.static! += m
  } else all.push({ ...added, static: m, magnitude: m })
}
export function clearFatigue(all: Condition[]) {
  reduce(all, 'Bane', 'Fatigue', Number.MAX_SAFE_INTEGER)
  for (const c of all) if (c.label === 'Fatigue' && !c.environment) c.static = 0
}
export function rest(all: Condition[], damage: number, threshold: number, rollHealth: () => Roll) {
  clearFatigue(all)
  if (!damage) return 0
  const r = rollHealth()
  if (r.degrees < 0) return r.critical ? Math.min(threshold, damage - r.degrees) : damage
  return r.critical ? 0 : Math.max(0, damage - r.degrees)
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
