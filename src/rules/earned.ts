// Reviews 25–26. SRD 35 Wealth & Rewards, SRD 38 Upgrading a Skill.
// Offer policy only. The caller tries the actual purchase on a copy of the
// party, including sync, dependency checks, pricing, and one optional removal.
import { durable } from './equipment.ts'
import { ownedSkills, type Reference } from './progression.ts'
import { concrete, labelOf, reference } from './bindings.ts'
import { stream, type Purchase } from './construction.ts'
import { definitions, kitContext, variants, type Kit } from './earnedBindings.ts'
import { favorInnate } from './innate.ts'
import { lookup, missingRequirement, quote, type Binding, type Definition } from './library.ts'
import { useful } from './opportunities.ts'
import type { Party } from './party.ts'

export type Choice = { tag: Binding; companion?: Binding; remove?: number; weight: number }
export type Validate = (tag: Binding, remove?: number, companion?: Binding) => void
type Draw = ReturnType<typeof stream>
const passiveRestrictions = [
  'If X',
  'If Wounded',
  'If Not Wounded',
  'If Defeated',
  'If Not Defeated',
  'Under (N×10)% Wounded',
  'Over (N×10)% Wounded',
  'X Activation',
]
const passiveUnique = ['Activated', 'Permanent', 'Stackable', 'Shared', 'Shared Only']

function fits(p: Purchase, t: Definition) {
  if (t.functions && !t.functions.includes(p.fn)) return false
  if (t.category === 'Independent' || p.fn === 'Independent')
    return t.category === 'Independent' && p.fn === 'Independent'
  if (p.fn === 'Passive')
    return (
      t.category === 'Boon' || passiveUnique.includes(t.label) || passiveRestrictions.includes(t.label)
    )
  if (t.category === 'Boon') return p.labels.includes('Bolster')
  if (t.category === 'Bane' || t.category === 'Damage') return p.labels.includes('Attack')
  return true
}

function priority(k: Kit, p: Purchase, b: Binding) {
  const t = lookup(b.id)
  const x = reference(b)
  const linked = x && (k.labels.has(x) || k.elements.includes(x))
  if (x && t.category === 'Boon' && (t.label === 'Boost X' || t.label === 'Fortune X')) {
    if (k.staticBoons.has(labelOf(b))) return 1
    return linked ? 35 : 1
  }
  if (t.category === 'Bane' && x && ['Defend', 'Health', 'Stamina', 'Action', 'Reaction'].includes(x))
    return 15
  if (t.category === 'Bane' && x && k.elements.includes(x)) return 25
  if (t.id === 'effect.remove-specific' || t.id === 'trigger.on-remove-x') {
    const easy = [
      'Blind',
      'Hidden',
      'Immobile',
      'Regenerate',
      'Hinder',
      'Misfortune',
      'Boost',
      'Fortune',
    ]
    return x && easy.includes(x) ? 9 : 1
  }
  if (t.category === 'Boon' && t.label === 'Amplify X' && linked) return 24
  if (t.category === 'Boon' && t.label === 'Reduce X' && typeof b.x === 'string') return 7
  if (t.category === 'Restriction') return linked ? 4 : 1
  if (t.category === 'Damage')
    return k.labels.has('Boost ' + t.label) || k.labels.has('Fortune ' + t.label) ? 8 : 1
  if (t.category === 'Range') {
    if (t.label === 'Any' || (t.label === '0' && p.labels.includes('Self'))) return 5
    return p.labels.some((l) => Math.abs(Number(l) - Number(t.label)) === 1) ? 4 : 1
  }
  if (t.category === 'Trigger') return k.labels.has(labelOf(b).slice(3)) ? 6 : 2
  if (t.category === 'Independent') return t.label === 'Autonomous N' && b.n === 1 ? 6 : 3
  if (linked) return 7
  if (
    ['N Free', 'Innate', 'Interpose', 'Multiremoval', 'Shared', 'Remove', 'Regenerate'].includes(t.label)
  )
    return 5
  if (['N Targets', 'Explosive N', 'Multitarget N'].includes(t.label)) return 4
  return 2
}

function replace(p: Purchase, tag: Binding) {
  const ranges = p.bindings.flatMap((b, i) => (lookup(b.id).category === 'Range' ? [i] : []))
  if (tag.id === 'range.self-only') return ranges
  // An Upgrade can refund one superseded range. A funded grant retains
  // existing purchases. Self Only always requires an explicit exchange.
  if (tag.id.startsWith('range.') && (p.labels.includes('Self Only') || p.labels.includes('Any')))
    return ranges
  if (tag.id === 'unique.innate')
    return p.bindings.flatMap((b, i) => (b.id === 'unique.n-free' ? [i] : []))
  return []
}

// A required companion shares its primary Tag's menu slot. Give each
// definition one entry regardless of how many X values it can bind.
export function companions(k: Kit, before: Binding[], needs: string[], r: Draw, p: Purchase) {
  const options: { tag: Binding; weight: number }[] = []
  const rolls = new Set([
    ...k.others
      .filter((q) => ['Universal', 'Action', 'Reaction'].includes(q.fn))
      .flatMap((q) => [q.name, ...q.labels]),
    ...before.map((b) => labelOf(b)),
  ])
  const labels = before.map((b) => labelOf(b))
  const self =
    labels.includes('Self Only') ||
    (labels.includes('Self') && !labels.some((l) => /^(Any|[0-4])$/.test(l)))
  for (const t of definitions) {
    if (!needs.includes(t.id) && !needs.includes(t.category)) continue
    if (t.functions && !t.functions.includes(p.fn)) continue
    // A mandatory Remove should have a useful target on the same cast.
    if (
      t.id === 'effect.remove-boon' &&
      (self || labels.some((l) => ['Recover', 'Bolster'].includes(l)))
    )
      continue
    if (t.id === 'effect.remove-bane' && labels.includes('Attack')) continue
    const matches = variants(t.id, k, r).filter((b) => {
      // A targeted Boost or Fortune needs a Skill the holder can use.
      if (t.category === 'Boon') {
        const effect =
          typeof b.x === 'object' && ['Cumulative X', 'Delayed N X'].includes(t.label) ? b.x : b
        if (['Boost X', 'Fortune X', 'Amplify X'].includes(lookup(effect.id).label)) {
          const target = reference(effect)
          if (target && !rolls.has(target)) return false
        }
      }
      return useful(k, before, b) && !missingRequirement([...before, b].map((x) => lookup(x.id)))
    })
    if (!matches.length) continue
    const tag = draw(r, matches, (b) => priority(k, p, b))
    const support =
      t.category === 'Damage'
        ? Number(k.labels.has('Boost ' + t.label)) + Number(k.labels.has('Fortune ' + t.label))
        : 0
    options.push({ tag, weight: support ? support * 35 : priority(k, p, tag) })
  }
  return options
}

function candidates(
  k: Kit,
  p: Purchase,
  r: Draw,
  gain: number | 'funded',
  paired: boolean,
  exclude?: Binding
) {
  const pool: Choice[][] = []
  const seen = new Set(p.bindings.map((b) => labelOf(concrete(b))))
  if (exclude) seen.add(labelOf(concrete(exclude)))
  const has = (name: string) => p.labels.includes(name)
  for (const t of definitions) {
    if (!fits(p, t)) continue
    if (
      p.bindings.some((b) => b.id === t.id) &&
      !t.parameters.some((v) => v.name === 'X' || v.name === 'Z')
    )
      continue
    if ((t.id === 'range.self-only' && has('Self')) || (t.id === 'range.self' && has('Self Only')))
      continue
    if (t.category === 'Range' && has('Any') && t.id !== 'range.self-only') continue
    if (t.category === 'Range' && t.id === 'range.any' && ['0', '1', '2', '3', '4'].every(has)) continue
    const group: Choice[] = []
    for (const tag of variants(t.id, k, r)) {
      const key = labelOf(concrete(tag))
      if (seen.has(key)) continue
      seen.add(key)
      const replaced = replace(p, tag)
      if (gain !== 'funded' && tag.id === 'range.any' && !replaced.length) {
        const old = p.bindings.findIndex((b) => lookup(b.id).category === 'Range')
        if (old >= 0) replaced.push(old)
      }
      if (replaced.length > 1 || (replaced.length && gain === 'funded')) continue
      const remove = replaced[0]
      const retained = remove === undefined ? p.bindings : p.bindings.filter((_, i) => i !== remove)
      const needs = paired && missingRequirement([...retained, tag].map((b) => lookup(b.id)))
      if (needs) {
        for (const { tag: companion, weight } of companions(k, [...retained, tag], needs, r, p)) {
          if (!useful(k, [...retained, companion], tag)) continue
          const costly =
            gain !== 'funded' && quote(tag) + quote(companion) > gain + (p.points - p.cost) * 0.3
          group.push({
            tag,
            companion,
            remove,
            weight: costly ? Math.max(1, Math.floor(weight / 2)) : weight,
          })
        }
        continue
      }
      if (!useful(k, retained, tag)) continue
      let weight = priority(k, p, tag)
      // Preserve some high-cost tradeoffs. Preview and confirmation decide
      // the exact resulting Total, including the shared Trigger cap.
      if (gain !== 'funded' && quote(tag) > gain + (p.points - p.cost) * 0.3)
        weight = Math.max(1, Math.floor(weight / 2))
      group.push({ tag, remove, weight })
    }
    if (group.length) pool.push(group)
  }
  return pool
}
function draw<T>(r: Draw, pool: T[], weight: (entry: T) => number) {
  const weights = pool.map(weight)
  let ticket = r.draw(weights.reduce((a, b) => a + b, 0))
  return pool.splice(
    weights.findIndex((w) => (ticket -= w) < 0),
    1
  )[0]
}
function allowed(validate: Validate, o: Choice) {
  try {
    validate(o.tag, o.remove, o.companion)
    return true
  } catch (e) {
    if (!(e instanceof Error) || e instanceof TypeError || e instanceof RangeError) throw e
    return false
  }
}

export function earnedOffers(
  s: Party,
  ref: Reference,
  p: Purchase,
  seed: number,
  gain: number | 'funded',
  validate: Validate,
  alternative = false,
  exclude?: Binding
) {
  if (['Universal', 'Flaw'].includes(p.fn)) return []
  if (
    p.labels.includes('No Improvement') &&
    (gain === 'funded' || !durable(ownedSkills(s.build, ref), p))
  )
    return []
  // Two purchases advanced from identical dice states still get different menus.
  const salt = [ref.independent ?? '', p.name]
    .join('/')
    .split('')
    .reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
  const r = stream((seed ^ salt) >>> 0),
    k = kitContext(s, ref, p)
  const funded = gain === 'funded'
  const groups = candidates(k, p, r, gain, !!s.mandatoryTags, exclude)
  const out: Choice[] = []
  const max = funded && alternative ? 1 : 3
  const preferred = !funded && p.fn === 'Reaction' && favorInnate(seed, p.points)
  const waiting: Choice[] = []
  const repeats: Choice[] = []
  while (groups.length && out.length < max) {
    const innate =
      preferred && !out.length ? groups.findIndex((g) => g[0].tag.id === 'unique.innate') : -1
    const open = alternative || out.length === 2
    const family =
      innate >= 0
        ? groups.splice(innate, 1)[0]
        : draw(r, groups, (g) => {
            const category = lookup(g[0].tag.id).category
            const matched = out.some((v) => lookup(v.tag.id).category === category)
            const fit = Math.min(7, Math.max(...g.map((v) => v.weight)))
            return (matched ? 1 : 4) * (open ? 2 : fit)
          })
    while (family.length) {
      const option = draw(r, family, (o) => (open ? Math.min(o.weight, 3) : o.weight))
      if (!allowed(validate, option)) {
        if (!funded && option.remove === undefined) waiting.push(option)
        continue
      }
      out.push(option)
      repeats.push(...family)
      break
    }
  }
  if (funded || out.length === max) return out
  // Distinct bindings can fill scarce slots. Try one confirmed exchange if a
  // direct addition couldn't fit. Never remove a Function or pad the list.
  for (const o of repeats) {
    if (allowed(validate, o)) out.push(o)
    else if (o.remove === undefined) waiting.push(o)
    if (out.length === max) return out
  }
  for (const o of waiting) {
    for (let i = 1; i < p.bindings.length; i++) {
      const kept = p.bindings.filter((_, j) => j !== i)
      const choice = { ...o, remove: i }
      if (!useful(k, o.companion ? [...kept, o.companion] : kept, o.tag) || !allowed(validate, choice))
        continue
      out.push(choice)
      break
    }
    if (out.length === max) break
  }
  return out
}
