import { defeatThreshold } from '../dice.ts'
// Crawl's offer policy. Keep pricing, removal, and final legality in the
// purchase compiler. Do not change the full tabletop construction library.
import { earnedOffers, type Choice as Option, type Validate } from './earned.ts'
import { favorInnate } from './innate.ts'
import { allowedInCrawl, domains, labelOf, type Context } from './bindings.ts'
import { bind, stream, type Purchase } from './construction.ts'
import { additionCost, lookup, quote, tags, type Binding } from './library.ts'
import type { Party } from './party.ts'
import { liveAddition, type Reference } from './progression.ts'

// Legacy menus for saves created before 0.8.14.
// An Upgrade can exchange one Tag. A funded Reward can only add one.
// Never sell a broader Tag on top of narrower Tags it entirely replaces.
function superseded(p: Purchase, id: string) {
  if (id === 'unique.innate') return p.bindings.flatMap((b, i) => (b.id === 'unique.n-free' ? [i] : []))
  if (id === 'range.any')
    return p.bindings.flatMap((b, i) =>
      b.id === 'range.same-zone' || b.id.startsWith('range.distance-') ? [i] : []
    )
  return []
}

function legal(validate: Validate, tag: Binding, remove?: number) {
  try {
    validate(tag, remove)
    return true
  } catch (e) {
    if (!(e instanceof Error) || e instanceof TypeError || e instanceof RangeError) throw e
    return false
  }
}

export function growthOffers(
  s: Party,
  ref: Reference,
  p: Purchase,
  seed: number,
  gain: number | 'funded',
  validate: Validate,
  {
    alternative = false,
    scope = {},
    exclude,
  }: { alternative?: boolean; scope?: Context; exclude?: Binding } = {}
) {
  if (s.expandedTags) return earnedOffers(s, ref, p, seed, gain, validate, alternative, exclude)
  // Older Journeys replay the original menu by index.
  const r = stream(seed)
  const actor = s.field.find((u) => u.body?.name === ref.independent)!
  const kit = actor.catalog
    .map((i) => i.purchase)
    .filter((q) => q.fn !== 'Flaw' && !q.labels.includes('No Improvement'))
  const has = (l: string) => p.labels.includes(l)
  const body = p.fn === 'Independent',
    passive = p.fn === 'Passive',
    funded = gain === 'funded'
  let candidates: Option[] = []
  const relevant = new Set<string>()
  const raw = p.total ?? p.points - p.cost
  const balance = (tag: Binding, remove?: number) =>
    raw +
    (funded
      ? 0
      : gain - additionCost(p.bindings, tag) + (remove === undefined ? 0 : quote(p.bindings[remove])))
  // Rank recommendations only. A legal but costly Tag can still fill a slot.
  function preferred(value: number) {
    if (passive)
      return Math.floor(value / 5) >= Math.max(1, p.magnitude! - 2, Math.ceil(p.magnitude! * 0.8))
    // Changing how an Independent deploys can trade some durability for
    // persistence. Prefer options that preserve most of its Health.
    if (body)
      return (
        value >= Math.max(25, Math.ceil((raw * 2) / 3)) &&
        defeatThreshold(value) > s.field.find((u) => u.body?.name === p.name)!.damage
      )
    return value >= Math.max(Math.min(raw, 40), Math.ceil(raw * 0.75))
  }
  function offer(b: Binding | string, weight = 2) {
    const tag = typeof b === 'string' ? { id: b } : b
    const t = lookup(tag.id)
    if (
      !liveAddition(p, tag) ||
      has(labelOf(tag)) ||
      !t.contexts.includes('Skill') ||
      (t.functions && !t.functions.includes(p.fn))
    )
      return
    if (candidates.some((c) => labelOf(c.tag) === labelOf(tag))) return
    relevant.add(labelOf(tag))
    const replaced = superseded(p, tag.id)
    if (replaced.length > 1 || (funded && replaced.length)) return
    let remove: number | undefined = replaced[0]
    if (remove === undefined && !funded && !preferred(balance(tag))) {
      // Prefer exchanges within the same role. Every removal requires confirmation.
      const possible = p.bindings.flatMap((old, i) => {
        const sameRole =
          (t.category === 'Bane' && lookup(old.id).category === 'Bane') ||
          ((t.category === 'Unique' || t.category === 'Bane') &&
            ['unique.unerring', 'unique.unreducable', 'unique.lucky'].includes(old.id)) ||
          (body &&
            old.id === 'independent.detached' &&
            ['independent.reset', 'independent.summon'].includes(tag.id))
        return sameRole && preferred(balance(tag, i)) ? [i] : []
      })
      if (!possible.length) return
      remove = r.pick(possible)
    }
    const delta = balance(tag, remove) - raw
    candidates.push({ tag, remove, weight: weight * (delta >= 0 ? 3 : 1) })
  }
  const linked = kit.filter((q) => q.fn === 'Action' || q.fn === 'Reaction' || q.fn === 'Universal')
  const actions = new Set(linked.flatMap((q) => q.labels))
  const elements = (q: Purchase) =>
    q.bindings.filter((b) => lookup(b.id).category === 'Damage').map((b) => labelOf(b))
  if (body) {
    if (!has('Anchored')) offer('independent.detached')
    offer('independent.reset')
    offer('independent.summon')
    if (has('Reset') && has('Summon')) offer('independent.revive')
    const c = s.field.find((u) => u.body?.name === p.name)!
    const spends = c.catalog.some(
      ({ purchase: q }) => q.fn === 'Action' || (q.fn === 'Reaction' && !q.labels.includes('Innate'))
    )
    if (spends && !p.labels.some((l) => l.startsWith('Autonomous ')))
      offer({ id: 'independent.autonomous-n', n: funded ? 1 + r.draw(2) : 1 }, 4)
  } else {
    if (!ref.independent && s.build.independent.length && !has('Shared Only')) {
      const useful =
        !passive ||
        p.labels.some(
          (l) =>
            [
              'Regenerate',
              'Reduce Bane',
              'Hidden',
              'Fortune',
              'Boost Health',
              'Fortune Health',
              'Boost',
              'Amplify Recover',
            ].includes(l) ||
            p.bindings.some(
              (b) =>
                typeof b.x === 'string' &&
                labelOf(b) === l &&
                s.field
                  .slice(1)
                  .some((u) => u.catalog.some((i) => i.purchase.labels.includes(String(b.x))))
            )
        )
      if (useful) offer('unique.shared', 4)
    }
    if (has('Attack')) {
      for (const id of ['blind', 'immobile', 'reduce-recover', 'hinder', 'misfortune'])
        offer('bane.' + id)
      offer(bind(r, 'bane.compel-x', {}))
      for (const type of elements(p)) offer({ id: 'bane.recurring-x', x: type }, 3)
      for (const id of ['hinder', 'misfortune'])
        offer({ id: 'bane.' + id + '-x-function', x: r.pick(['Action', 'Reaction']) })
      offer('unique.undefendable')
    }
    if (passive || has('Bolster')) {
      const covered = (label: string) => kit.some((q) => q.fn === 'Passive' && q.labels.includes(label))
      for (const base of ['boost', 'fortune']) {
        const targeted = (id: string, name: string) => {
          const b = { id: 'boon.' + base + '-x-' + id, x: name }
          if (!covered(labelOf(b)) && !covered(base === 'boost' ? 'Boost' : 'Fortune')) offer(b, 3)
        }
        for (const type of new Set(linked.flatMap(elements))) targeted('damage-bane-boon', type)
        for (const l of [
          'Health',
          'Stamina',
          'Defend',
          'Attack',
          'Recover',
          'Move',
          'Support',
          'Bolster',
          'Remove Bane',
          'Oppose',
        ])
          if (actions.has(l) || l === 'Health') targeted('universal-or-category', l)
        for (const fn of ['Reaction', 'Action', 'Universal'])
          if (actions.has(fn)) targeted('function', fn)
      }
      for (const id of [
        'regenerate',
        'reduce-bane',
        'amplify-recover',
        ...(passive && !ref.independent ? ['boost-initiative'] : []),
      ])
        if (!covered(lookup('boon.' + id).label)) offer('boon.' + id, 3)
    }
    if (!passive) {
      if (!has('Any') && !has('Self') && !has('Self Only')) {
        const ranges = [0, 1, 2, 3, 4].filter((n) => has(String(n)))
        for (const d of [0, 1, 2, 3, 4])
          if (ranges.some((n) => Math.abs(n - d) === 1))
            offer(d ? 'range.distance-' + d : 'range.same-zone', 4)
        if (ranges.length < 4) offer('range.any')
      }
      if (
        !has('Unlucky') &&
        !kit.some(
          (q) =>
            q.fn === 'Passive' &&
            q.labels.some((l) => l === 'Fortune' || (l.startsWith('Fortune ') && has(l.slice(8))))
        )
      )
        offer('unique.lucky', 4)
      if (p.fn === 'Action' && (has('Recover') || has('Bolster')) && !has('Attack'))
        offer('unique.delay')
      offer('unique.unerring')
      offer('unique.unreducable')
      offer('unique.unreactable')
      offer('unique.unopposable', 1)
      if (
        has('Recover') &&
        !has('If Target Wounded') &&
        !has('Self') &&
        !has('Self Only') &&
        (ref.independent || s.build.independent.length)
      )
        offer('unique.resuscitate')
      if (
        p.fn === 'Action' &&
        (has('Bolster') || has('Move') || has('Recover')) &&
        !has('If Wounded') &&
        !has('If Target Wounded') &&
        !has('Attack')
      )
        offer('unique.deployment', 4)
      if (p.fn === 'Reaction' && funded) offer('unique.innate', 4)
    }
  }
  // Give one of the three slots to a change of tactics when possible.
  // Keep the same viability, cost, dependency and exchange checks.
  const linkedOptions = candidates
  candidates = []
  const variety = stream((seed ^ 0xdab5c215) >>> 0)
  const types = tags.filter((t) => t.category === 'Damage' && t.contexts.includes('Skill'))
  if (has('Attack')) {
    const unused = types.filter((t) => !has(t.label))
    if (unused.length) offer(variety.pick(unused).id, 3)
    offer('effect.remove-boon', 2)
  } else if (passive || has('Bolster')) {
    if (!kit.some((q) => q.fn === 'Passive' && q.labels.includes('Hidden'))) offer('boon.hidden')
    const unguarded = types.filter((t) => !kit.some((q) => q.labels.includes('Reduce ' + t.label)))
    if (unguarded.length) offer({ id: 'boon.reduce-x', x: variety.pick(unguarded).label })
    if (!passive) offer('effect.remove-bane')
  } else if (has('Defend') || has('Recover') || has('Move')) offer('effect.remove-bane')
  const open = funded && !alternative ? [] : candidates
  candidates = linkedOptions
  const result: Option[] = []
  if (alternative) candidates = []
  // Reserve one optional slot more often as BP rises. Keep Innate in
  // fillSlots at every BP, even if this preference roll misses.
  if (!funded && p.fn === 'Reaction' && !has('Innate') && favorInnate(seed, p.points)) {
    const tag = { id: 'unique.innate' }
    const replaced = superseded(p, tag.id)
    const remove = replaced[0]
    if (replaced.length <= 1 && legal(validate, tag, remove)) result.push({ tag, remove, weight: 1 })
  }
  while ((candidates.length || open.length) && result.length < 3) {
    const useOpen = open.length && (alternative || result.length === 2 || !candidates.length)
    const pool = useOpen ? open : candidates
    // Prefer different benefits where available. The player sees the same
    // alternatives even after inspecting previews or reloading the save.
    let ticket = r.draw(pool.reduce((n, c) => n + c.weight, 0))
    const i = pool.findIndex((c) => (ticket -= c.weight) < 0)
    const [c] = pool.splice(i, 1)
    if (result.some((v) => v.tag.id === c.tag.id)) continue
    if (!legal(validate, c.tag, c.remove)) continue
    result.push(c)
    if (alternative || useOpen) break
    for (const other of candidates)
      if (lookup(other.tag.id).category === lookup(c.tag.id).category)
        other.weight = Math.max(1, Math.floor(other.weight / 3))
  }
  // Keep the original choice indices and the separate funded Reward draws.
  // Only fill empty Upgrade slots, using the same local RNG as the shortlist.
  if (!funded && result.length < 3 && p.fn !== 'Universal')
    fillSlots(p, scope, result, relevant, r, validate)
  return result
}

// Search the supported solo Tag library, including concrete X bindings that
// weren't rolled in the shortlist. Only the real confirmation checks decide
// affordability, conflicts and dependencies. Never pad with cosmetic variants.
function fillSlots(
  p: Purchase,
  scope: Context,
  choices: Option[],
  relevant: Set<string>,
  r: ReturnType<typeof stream>,
  validate: Validate
) {
  const pool: Binding[] = []
  const has = (label: string) => p.labels.includes(label)
  for (const t of tags) {
    const { id, category } = t
    if (
      !allowedInCrawl(id) ||
      !t.contexts.includes('Skill') ||
      (t.functions && !t.functions.includes(p.fn))
    )
      continue
    if ((p.fn === 'Independent') !== (category === 'Independent')) continue
    if (p.fn === 'Passive' && category !== 'Boon' && id !== 'unique.shared') continue
    if (category === 'Boon' && p.fn !== 'Passive' && !has('Bolster')) continue
    if (category === 'Bane' && !has('Attack')) continue
    if (category === 'Range' && (has('Any') || has('Self Only') || id === 'range.self-only')) continue
    const base: Binding = id === 'independent.autonomous-n' ? { id, n: 1 } : { id }
    if (!liveAddition(p, base)) continue
    const variants =
      id === 'independent.autonomous-n'
        ? [base, { id, n: 2 }]
        : id === 'bane.compel-x'
          ? [bind(r, id, scope)]
          : t.parameters.some((v) => v.name === 'X')
            ? domains(id, scope).map((x) => ({ id, x }))
            : [base]
    for (const tag of variants) if (!has(labelOf(tag))) pool.push(tag)
  }
  // Try direct additions first. Prefer different Tag families, then distinct
  // effects such as [Reduce Fire] and [Reduce Acid] within the same family.
  for (let i = pool.length - 1; i > 0; i--) {
    const j = r.draw(i + 1)
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  // A strength cutoff must never remove a legal choice. Among the extra
  // options, prefer the same tactical links considered in the first draw.
  pool.sort((a, b) => Number(relevant.has(labelOf(b))) - Number(relevant.has(labelOf(a))))
  const used = new Set(choices.map((c) => labelOf(c.tag)))
  const families = new Set(choices.map((c) => c.tag.id))
  const removals = p.bindings.flatMap((b, i) => (lookup(b.id).category === 'Function' ? [] : [i]))
  for (const exchange of [false, true]) {
    for (const repeat of [false, true]) {
      for (const tag of pool) {
        const name = labelOf(tag)
        if (used.has(name) || repeat !== families.has(tag.id)) continue
        const replaced = superseded(p, tag.id)
        if (replaced.length > 1 || (!exchange && replaced.length)) continue
        const remove = exchange
          ? (replaced.length ? replaced : removals).find((i) => legal(validate, tag, i))
          : undefined
        if (exchange ? remove === undefined : !legal(validate, tag)) continue
        choices.push({ tag, remove, weight: 1 })
        if (choices.length === 3) return
        used.add(name)
        families.add(tag.id)
      }
    }
  }
}
