// Crawl designer rulings. Fusion consumes a purchase, not a copy granted
// through Shared. The Training price always uses the old primary BP.
import { attachments, durable, price } from './equipment.ts'
import { training } from './advancement.ts'
import { bind, stream, type Purchase } from './construction.ts'
import { labelOf, type Context } from './bindings.ts'
import { lookup, tags, type Binding, type Definition } from './library.ts'
import type { Build } from './build.ts'

export type Reference = { name: string; independent?: string }

export function ownedSkills(b: Build, ref: Reference) {
  if (ref.independent === undefined) return b.skills
  const body = b.independent.find((i) => i.ownerSkill === ref.independent)
  if (!body) throw Error('Unknown Independent')
  return body.skills
}
export function rewardTagged(p: Purchase) {
  return p.bindings.some((b) => lookup(b.id).contexts.includes('Reward'))
}
export function fusionKind(b: Build, ref: Reference, p: Purchase) {
  if (p.fn === 'Universal' || p.fn === 'Flaw') return
  if (rewardTagged(p)) return durable(ownedSkills(b, ref), p) ? 'Equipment' : undefined
  return p.fn === 'Independent' ? 'Independent' : 'Skill'
}
function ingredient(b: Build, ref: Reference, allowGear = false) {
  const p = ownedSkills(b, ref).find((q) => q.name === ref.name)
  if (!p || !fusionKind(b, ref, p) || (!allowGear && rewardTagged(p)))
    throw Error('Ineligible fusion Skill')
  return p
}
// A fee based only on the primary's Training band can turn an immediate
// resale into profit at a price step. Keep normal fees and list prices,
// and cover only any additional resale gain for durable Equipment.
export function equipmentFusionFee(
  a: number,
  b: number,
  result: number,
  lost: Purchase[] = [],
  kept: Purchase[] = []
) {
  // Resale rounds once per set, including its attached parts.
  const sale = (bp: number, parts: Purchase[]) =>
    Math.ceil(parts.reduce((sum, p) => sum + price(p.points), price(bp)) / 4)
  return Math.max(5 * training(a), sale(result, kept) - sale(a, kept) - sale(b, lost))
}
function fusionCost(a: Purchase, other: Purchase) {
  const sum = a.points + other.points
  const points = Math.ceil(sum / 2) + 25
  if (!Number.isSafeInteger(sum) || points <= a.points) throw Error('Fusion must increase primary BP')
  return { points, cost: 5 * training(a.points), gain: points - a.points }
}
export type Pair = { primary: string; secondary: string }
// Only the player selects inner pairs. Return every cost and loss before
// charging for the operation. Even matching names do not imply a pair.
export function fusionQuote(b: Build, primary: Reference, secondary: Reference, pairs?: Pair[]) {
  if (primary.independent !== secondary.independent || primary.name === secondary.name)
    throw Error('Choose two different Skills of the same owner')
  const a = ingredient(b, primary, true),
    other = ingredient(b, secondary, true)
  if (rewardTagged(a) !== rewardTagged(other)) throw Error('Equipment fusion requires two durable items')
  if ((a.fn === 'Independent') !== (other.fn === 'Independent'))
    throw Error('Independent Skills must fuse together')
  const main = fusionCost(a, other)
  if (a.fn !== 'Independent' && pairs !== undefined) throw Error('Pairs require two Independent Skills')
  const removed =
    other.fn === 'Independent' ? b.independent.find((i) => i.ownerSkill === other.name) : undefined
  const equipment =
    removed?.skills.filter((p) => p.labels.includes('Transferable')).map((p) => p.name) ?? []
  const attached =
    removed?.skills
      .filter((p) => p.bindings.some((b) => b.id === 'reward-unique.attached-to-x'))
      .map((p) => p.name) ?? []
  const ordinary =
    removed?.skills.filter((p) => !equipment.includes(p.name) && !attached.includes(p.name)) ?? []
  if (ordinary.length && pairs === undefined)
    throw Error('Choose Independent Skill pairs or explicitly leave them unpaired')
  if (pairs !== undefined && !Array.isArray(pairs)) throw Error('Expected a pairing list')
  const chosen = new Set<string>(),
    consumed = new Set<string>()
  const inner = (pairs ?? []).map((pair) => {
    if (chosen.has(pair.primary) || consumed.has(pair.secondary)) throw Error('Pair Skills one to one')
    chosen.add(pair.primary)
    consumed.add(pair.secondary)
    const skill = { name: pair.primary, independent: a.name }
    const x = ingredient(b, skill)
    const y = ingredient(b, { name: pair.secondary, independent: other.name })
    return { skill, secondary: y.name, ...fusionCost(x, y) }
  })
  const lost = ordinary.filter((p) => !consumed.has(p.name)).map((p) => p.name)
  if (rewardTagged(a)) {
    const kit = ownedSkills(b, primary)
    const consumedParts = attachments(kit, other)
    const retained = attachments(kit, a)
    main.cost = equipmentFusionFee(a.points, other.points, main.points, consumedParts, retained)
    lost.push(...consumedParts.map((p) => p.name))
    attached.push(...retained.map((p) => p.name))
  }
  const flaws = removed?.flaws.map((p) => p.name) ?? []
  const cost = inner.reduce((total, pair) => total + pair.cost, main.cost)
  if (!Number.isSafeInteger(cost)) throw Error('Invalid fusion cost')
  return { main, cost, inner, lost, flaws, equipment, attached }
}

// Candidate policy only. The same compiler, dependency checks and prices
// used on confirmation decide whether a candidate can actually be offered.
function candidate(p: Purchase, t: Definition) {
  if (!t.contexts.includes('Skill') || p.bindings.some((b) => b.id === t.id)) return false
  if (p.fn === 'Independent') return t.category === 'Independent' && t.id !== 'independent.x-summon'
  if (p.fn === 'Passive')
    return (
      t.category === 'Boon' ||
      ['unique.activated', 'unique.permanent', 'unique.stackable', 'unique.shared'].includes(t.id)
    )
  const has = (label: string) => p.labels.includes(label)
  switch (t.category) {
    case 'Bane':
    case 'Damage':
      return has('Attack')
    case 'Boon':
      return has('Bolster')
    case 'Effect':
      return ['effect.recover', 'effect.move'].includes(t.id) && !has('Attack')
    case 'Range':
      return (
        !has('Any') &&
        !has('Self Only') &&
        t.id !== 'range.self-only' &&
        !(has('Attack') && t.id === 'range.self')
      )
    case 'Trigger':
      return p.fn === 'Reaction' && !has('Defend')
    case 'Unique':
      if (t.id === 'unique.versatile')
        return (
          p.bindings.filter((b) => ['Effect', 'Damage', 'Bane', 'Boon'].includes(lookup(b.id).category))
            .length > 2
        )
      if (t.id === 'unique.ignore')
        return p.bindings.some((b) => lookup(b.id).category === 'Restriction')
      if (t.id === 'unique.n-free' && has('Innate')) return false
      if (
        has('Self Only') &&
        ['unique.n-targets', 'unique.multitarget-n', 'unique.explosive-n', 'unique.interpose'].includes(
          t.id
        )
      )
        return false
      return ![
        'unique.shared-only',
        'unique.activated',
        'unique.permanent',
        'unique.stackable',
        'unique.target-self',
      ].includes(t.id)
    default:
      return false
  }
}
export function offers(p: Purchase, seed: number, scope: Context, validate: (b: Binding) => void) {
  const r = stream(seed)
  const hasCompel = p.bindings.some((b) => b.id === 'bane.compel' || b.id === 'bane.compel-x')
  const pool = tags.filter((t) => {
    if (t.id === 'bane.compel' || (hasCompel && t.id === 'bane.compel-x')) return false
    return candidate(p, t)
  })
  const choices: Binding[] = []
  while (pool.length && choices.length < 3) {
    const [tag] = pool.splice(r.draw(pool.length), 1)
    try {
      // Draw and reject to keep unrelated seeded choices stable.
      if (tag.id === 'boon.reduce-fatigue') continue
      const b = bind(r, tag.id, scope)
      if (p.labels.includes(labelOf(b)) || b.z || (typeof b.x === 'object' && b.x.z)) continue
      validate(b)
      choices.push(b)
    } catch (error) {
      if (!(error instanceof Error) || error instanceof TypeError || error instanceof RangeError)
        throw error
    }
  }
  return choices
}

// Live solo encounters expose these choices. Leave options needing a
// second target, extra command parameters or a GM to the full compiler.
export function liveAddition(p: Purchase, b: Binding) {
  if (
    [
      'boon.boost-x-universal-or-category',
      'boon.fortune-x-universal-or-category',
      'boon.boost-x-damage-bane-boon',
      'boon.fortune-x-damage-bane-boon',
    ].includes(b.id)
  )
    return p.fn === 'Passive' || p.labels.includes('Bolster')
  if (b.id.startsWith('damage.') || b.id === 'effect.remove-boon') return p.labels.includes('Attack')
  if (b.id === 'effect.remove-bane') return !p.labels.includes('Attack')
  if (b.id === 'boon.hidden' || b.id === 'boon.reduce-x')
    return p.fn === 'Passive' || p.labels.includes('Bolster')
  if (b.id === 'bane.hinder' || b.id === 'bane.misfortune')
    return p.labels.includes('Attack') && !p.bindings.some((t) => t.id === b.id)
  if (b.id === 'bane.compel' || b.id === 'bane.compel-x')
    return (
      b.id === 'bane.compel-x' &&
      !p.bindings.some((t) => t.id === 'bane.compel' || t.id === 'bane.compel-x')
    )
  // Attack is already outside the Oppose window, even on a Reaction.
  if (b.id === 'unique.unopposable') return !p.labels.includes('Attack')
  if (b.id.startsWith('range.'))
    return !p.labels.some((l) => ['Self', 'Self Only', 'Any'].includes(l)) && b.id !== 'range.self'
  if (b.id === 'independent.autonomous-n') return b.n! <= 2
  if (b.id === 'independent.self-directed') return p.labels.some((l) => l.startsWith('Autonomous '))
  return [
    'independent.detached',
    'independent.reset',
    'independent.summon',
    'independent.revive',
    'bane.blind',
    'bane.immobile',
    'bane.recurring-x',
    'bane.hinder-x-function',
    'bane.misfortune-x-function',
    'bane.reduce-recover',
    'boon.boost-x-function',
    'boon.fortune-x-function',
    'boon.regenerate',
    'boon.reduce-bane',
    'boon.boost-initiative',
    'boon.amplify-recover',
    'unique.shared',
    'unique.lucky',
    'unique.unerring',
    'unique.undefendable',
    'unique.unreactable',
    'unique.unreducable',
    'unique.innate',
    'unique.deployment',
    'unique.resuscitate',
    'unique.delay',
  ].includes(b.id)
}
