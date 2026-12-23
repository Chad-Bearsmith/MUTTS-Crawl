import { attachments, durable, fixedPersonalSkill, independentGear } from './equipment.ts'
import { acceptConsequence } from './consequences.ts'
import { companions } from './earned.ts'
import { kitContext } from './earnedBindings.ts'
import { useful } from './opportunities.ts'
import { growthOffers } from './growth.ts'
// SRD 35 Skill Advancement, Damage & Defeat and Scenes & Downtime.
// Town recovery, scene cleanup and dungeon-clear advancement are separate.
import { handover, reconcileRewards, retainLosses } from './rewards.ts'
import { random } from '../random.ts'
import { improvementGain, training } from './advancement.ts'
import { boonCosts, extend, type Build } from './build.ts'
import { aliases, type Context, labelOf, accepts } from './bindings.ts'
import {
  members,
  afterCombat,
  finished,
  type Combat,
  type Setup,
  type Input,
  replayCombat,
} from './combat.ts'
import { active } from './conditions.ts'
import { compile, stream, type Purchase } from './construction.ts'
import { budget } from './creation.ts'
import { additionCost, lookup, missingRequirement, type Binding } from './library.ts'
import { finishScene, refresh, type Unit } from './runtime.ts'

import {
  fusionQuote,
  ownedSkills,
  rewardTagged,
  offers,
  type Pair,
  type Reference,
} from './progression.ts'
type Gain = { skill: Reference; gain: number }
type Improvement = Gain & {
  die?: number
  choices: Binding[]
  companions?: (Binding | null)[]
  exchanges?: (number | null)[]
  remaining?: Gain[]
}
type Independent = Build['independent'][number]
export type Party = {
  build: Build
  field: Unit[]
  rng: number
  wealth: number
  live?: boolean
  expandedTags?: true
  mandatoryTags?: true
  variedFlaws?: true
  // v15 used true. v16 also develops the creature's existing defenses.
  progressiveEnemies?: true | 'defended'
  partners?: true | 'varied' | 'adaptive'
  marks: Reference[]
  pending?: Improvement
  phase: 'play' | 'improve'
}
function same(a: Reference, b: Reference) {
  return a.name === b.name && a.independent === b.independent
}
export function universal(s: Party, ref: Reference) {
  return ref.independent === undefined && s.build.universal.some((p) => p.name === ref.name)
}
export function trainingFee(s: Party, ref: Reference) {
  return training(
    universal(s, ref) ? s.build.universal.reduce((v, p) => v + p.points, 0) : purchase(s, ref).points
  )
}
function mark(s: Party, ref: Reference) {
  if (universal(s, ref)) {
    for (const { name } of s.build.universal)
      if (!s.marks.some((m) => same(m, { name }))) s.marks.push({ name })
    return
  }
  if (!s.marks.some((m) => same(m, ref))) s.marks.push(ref)
}
export function collect(s: Party) {
  for (const u of s.field) {
    for (const name of u.marks) {
      if (name === 'Health' && u.body) mark(s, { name: u.body.name })
      else if (!u.body || u.catalog.some((i) => i.inherited && i.purchase.name === name))
        mark(s, { name })
      else mark(s, { name, independent: u.body.name })
    }
    u.marks = []
  }
  // A limited Reward may have expired in a later battle, after it was
  // marked. A missing purchase must never block the next Improvement.
  s.marks = s.marks.filter((m) =>
    pool(s.build, m).some(
      (p) => p.name === m.name && p.fn !== 'Passive' && !p.labels.includes('No Improvement')
    )
  )
}
export function party(
  b: Build,
  seed: number,
  wealth: number = budget(b.characterPackage ?? 'Flexible Basic').wealth
): Party {
  if (
    !Number.isSafeInteger(wealth) ||
    wealth < 0 ||
    !Number.isInteger(seed) ||
    seed < 0 ||
    seed > 0xffffffff
  )
    throw Error('Invalid party')
  const build = structuredClone(b)
  return {
    build,
    field: members('player', build, true),
    rng: seed,
    wealth,
    marks: [],
    phase: 'play',
  }
}
export function fromCombat(c: Combat, seed: number, wealth?: number) {
  if (c.stage === 'dead') throw Error('Run ended')
  const s = party(c.player, seed, wealth)
  s.field = afterCombat(c).filter((u) => u.allied)
  collect(s)
  return s
}
// Replay an explicitly chosen encounter. Taking a consequence never starts
// another battle. Carry forward accumulated marks until a successful dungeon return.
export function fight(s: Party, spec: Omit<Setup, 'player'>, inputs: Input[]) {
  if (s.phase !== 'play' || s.pending || s.field[0].defeated) throw Error('Not ready for combat')
  const c = replayCombat({ ...spec, player: s.build }, inputs, s.field)
  return settleFight(s, c)
}
export function settleFight(s: Party, c: Combat, exit: 'finish' | 'flee' = 'finish') {
  if (exit === 'finish' && (c.stage === 'dead' || !finished(c))) return { combat: c }
  const next = structuredClone(s)
  next.build = structuredClone(c.player)
  next.field = afterCombat(c, exit).filter((u) => u.allied)
  reconcileRewards(next.build, next.field)
  collect(next)
  return { combat: c, party: next }
}
function pool(b: Build, ref: Reference) {
  return ref.independent !== undefined ? ownedSkills(b, ref) : [...b.universal, ...b.skills]
}
function purchase(s: Party, ref: Reference, fusion = false) {
  const p = pool(s.build, ref).find((p) => p.name === ref.name)
  if (
    !p ||
    p.fn === 'Flaw' ||
    (p.labels.includes('No Improvement') && !(fusion && durable(ownedSkills(s.build, ref), p)))
  )
    throw Error('Ineligible Skill')
  return p
}
function context(b: Build, extra: Context = {}) {
  return [...b.universal, ...b.skills, ...b.independent.flatMap((i) => i.skills)].reduce(extend, extra)
}
// Check each holder separately, including inherited copies. A scenario can
// supply external sources. Do not invalidate dependencies that were already
// external before this purchase (for example after a Reward was consumed).
function dependencies(field: Unit[], extra: Context = {}) {
  const missing = new Set<string>()
  for (const owner of field.filter((u) => !u.owner)) {
    const children = field.filter((t) => t.owner === owner.id)
    const canShare = children.some((u) => u.body && !independentGear(u.body))
    const inherited = children.flatMap((u) =>
      u.catalog.filter((i) => i.inherited && i.purchase.labels.includes('Inherited Only'))
    )
    for (const { purchase: p } of [...owner.catalog, ...owner.held, ...inherited]) {
      if (!canShare && p.labels.some((t) => t === 'Shared' || t === 'Shared Only'))
        missing.add(JSON.stringify([owner.id, p.name, 'Shared']))
      if (children.length < 2 && p.labels.some((t) => t === 'Inherited' || t === 'Inherited Only'))
        missing.add(JSON.stringify([owner.id, p.name, 'Inherited']))
    }
  }
  for (const u of field) {
    const items = u.catalog.map((i) => i.purchase)
    const events = new Set(items.flatMap((p) => [p.name, ...p.bindings.flatMap(aliases)]))
    const summons = items.filter((p) => p.labels.includes('Summon')).map((p) => p.name)
    for (const p of items) {
      for (const b of p.bindings) {
        if (
          b.id === 'trigger.on-x' &&
          typeof b.x === 'object' &&
          b.x.id === 'restriction.use-n-x' &&
          !events.has(labelOf(b.x))
        )
          missing.add(JSON.stringify([u.id, p.name, 'Trigger', labelOf(b.x)]))
        if (typeof b.x !== 'string') continue
        if (b.id.startsWith('flaw.n-when-x') && !events.has(b.x))
          missing.add(JSON.stringify([u.id, p.name, 'Flaw', b.x]))
        if (
          [
            'flaw-bane.disable-x',
            'flaw-bane.hinder-x',
            'flaw-bane.misfortune-x',
            'reward-unique.attached-to-x',
          ].includes(b.id) &&
          !items.some((other) => other.name === b.x) &&
          !u.held.some((i) => i.purchase.name === b.x)
        )
          missing.add(JSON.stringify([u.id, p.name, 'Skill', b.x]))
      }
      const needs = boonCosts(p)
      if (needs.length) {
        const sources = items.filter((q) => q !== p).reduce(extend, extra).boons
        for (const name of needs)
          if (!sources?.includes(name)) missing.add(JSON.stringify([u.id, p.name, 'Boon', name]))
      }
      for (const b of p.bindings)
        if (
          (b.id === 'flaw.n-when-summon-x' && !summons.includes(String(b.x))) ||
          (b.id === 'flaw.n-when-summon' && summons.length < 2)
        )
          missing.add(JSON.stringify([u.id, p.name, 'Summon', b.x]))
    }
  }
  return missing
}
export function takeConsequence(s: Party, offer: Purchase) {
  if (s.live && !s.variedFlaws) s.build.skills.push(offer)
  else acceptConsequence(s.build, offer)
  sync(s)
}
function sync(s: Party) {
  // Keep accumulated damage, lasting conditions and use counts. Updated
  // Static Magnitudes and inherited copies come from the same purchase.
  const next = members('player', s.build, true)
  for (const u of next) {
    const prior = s.field.find((a) => a.id === u.id)
    if (!prior) continue
    retainLosses(u, prior)
    u.damage = prior.damage
    u.defeated = prior.defeated
    u.mode = prior.mode
    u.conditions.push(...prior.conditions.filter((c) => !c.origin))
    for (const i of u.catalog) {
      const old = prior.catalog.find((t) => t.purchase.name === i.purchase.name)
      if (old) i.uses = old.uses
    }
    for (const c of u.conditions) {
      if (!c.origin || !c.noReset) continue
      const old = prior.conditions.find(
        (d) => d.origin === c.origin && d.label === c.label && d.x === c.x
      )
      if (old) c.magnitude = old.magnitude
    }
    refresh(u)
  }
  s.field = next
}
export function outside(u: Unit, before: number) {
  refresh(u)
  if (u.damage < u.threshold && (u.damage === 0 || u.damage < before)) u.defeated = false
  refresh(u)
}
export function regenerates(u: Unit, origin?: string) {
  return active(
    u.conditions.filter(
      (c) => c.label !== 'Regenerate' || (!!c.origin && (!origin || origin === c.origin))
    )
  ).some(
    (c) =>
      c.label === 'Regenerate' &&
      u.catalog.some((i) => i.purchase.name === c.origin && i.purchase.fn === 'Passive')
  )
}
export function scene(s: Party) {
  for (const u of s.field) {
    const before = u.damage
    refresh(u)
    if (regenerates(u)) u.damage = 0
    finishScene(u)
    outside(u, before)
  }
  reconcileRewards(s.build, s.field)
  collect(s)
}
function improveNext(s: Party, ref: Reference) {
  const p = purchase(s, ref)
  const die = random(s, 100) + 1
  const gain = improvementGain(p.points - p.cost, die)
  offerUpgrade(s, ref, gain, die)
}
// A condition name already bound on a purchased Skill remains valid when
// another purchase changes. It can describe an opponent's condition. The
// cost and trigger checks above still require real sources for dependencies.
function upgradeContext(b: Build, p: Purchase) {
  const scope = context(b)
  function retain(binding: Binding): void {
    if (typeof binding.x === 'object') return retain(binding.x)
    if (!binding.x) return
    if (accepts(binding.id, 'Bane')) scope.banes = [...new Set([...(scope.banes ?? []), binding.x])]
    if (accepts(binding.id, 'Boon')) scope.boons = [...new Set([...(scope.boons ?? []), binding.x])]
  }
  p.bindings.forEach(retain)
  return scope
}
// SRD 38, Upgrading a Skill. Never accept arbitrary replacement Tags from
// replay commands. A pair is part of its offer and consumes the one exception.
type Upgrade = { add?: number; remove?: number; repair?: number }
type Repair = { remove: number; tag?: undefined } | { tag: Binding; remove?: undefined }

function requirement(bindings: Binding[]) {
  return missingRequirement(bindings.map((b) => lookup(b.id)))
}

function requireCompanion(s: Party, before: Binding[], tag: Binding, companion: Binding) {
  const needs = requirement([...before, tag])
  for (const binding of [tag, companion]) {
    for (let b: Binding | undefined = binding; b; b = typeof b.x === 'object' ? b.x : undefined)
      if (b.id === 'bane.control' || b.id === 'unique.versatile') throw Error('Unavailable in Crawl')
  }
  const t = lookup(companion.id)
  if (!s.mandatoryTags || !needs || !(needs.includes(t.id) || needs.includes(t.category)))
    throw Error('Unnecessary additional Tag')
}

// When a removal breaks a mandatory link, the player can explicitly drop
// the dependent Tag. If the ordinary addition was already used, also try
// a seeded replacement for the missing requirement. Neither can cascade.
export function upgradeRepairs(s: Party, add: number | undefined, remove: number): Repair[] {
  const pending = s.pending!
  if (!s.mandatoryTags || (add !== undefined && pending.companions?.[add])) return []
  const p = purchase(s, pending.skill, pending.die === undefined)
  const kept = p.bindings.filter((_, i) => i !== remove)
  const after = add === undefined ? kept : [...kept, pending.choices[add]]
  const needs = requirement(after)
  if (!needs) return []
  const repairs: Repair[] = []
  for (const [i, b] of p.bindings.entries()) {
    if (i && i !== remove && !requirement(after.filter((t) => t !== b))) repairs.push({ remove: i })
  }
  if (add !== undefined) {
    const k = kitContext(s, pending.skill, p)
    const matches = companions(k, after, needs, stream(s.rng), p)
    for (const { tag } of matches.sort((a, b) => b.weight - a.weight))
      if (!p.labels.includes(labelOf(tag))) repairs.push({ tag })
  }
  return repairs
}

function upgrade(s: Party, a: Upgrade) {
  const { skill, gain, choices, companions, exchanges } = s.pending!
  const p = purchase(s, skill, s.pending!.die === undefined)
  if (a.remove !== undefined && (!Number.isInteger(a.remove) || !p.bindings[a.remove] || !a.remove))
    throw Error('Unknown Upgrade Tag')
  if (a.add !== undefined && (!Number.isInteger(a.add) || !choices[a.add]))
    throw Error('Choose an offered Tag')
  const repair =
    a.repair === undefined || a.remove === undefined
      ? undefined
      : upgradeRepairs(s, a.add, a.remove)[a.repair]
  if (a.repair !== undefined && (!Number.isInteger(a.repair) || !repair))
    throw Error('Choose a necessary Tag change')
  const bindings = p.bindings.filter((_, i) => i !== a.remove && i !== repair?.remove)
  if (a.add !== undefined) {
    const tag = choices[a.add]
    const required = exchanges?.[a.add]
    if (required != null && required !== a.remove) throw Error('Confirm the offered Tag exchange')
    const companion = companions?.[a.add] ?? repair?.tag
    if (companion) requireCompanion(s, bindings, tag, companion)
    // A voluntary removal can erase an offered Tag's prerequisite.
    if (s.expandedTags && a.remove !== undefined && required == null) {
      const k = kitContext(s, skill, p)
      if (
        !useful(k, companion ? [...bindings, companion] : bindings, tag) ||
        (companion && !useful(k, [...bindings, tag], companion))
      )
        throw Error('That removal prevents the chosen Tag from working')
    }
    bindings.push(tag)
    if (companion) bindings.push(companion)
  }
  if (rewardTagged(p)) {
    // Equipment keeps its ownership and use restrictions through exchanges
    // and mandatory repairs. Never grant shared copies of a saleable item.
    const locked = (b: Binding) => lookup(b.id).contexts.includes('Reward')
    if (
      p.bindings.some((b) => locked(b) && !bindings.includes(b)) ||
      bindings.some(
        (b) =>
          (locked(b) && !p.bindings.includes(b)) ||
          ['unique.shared', 'unique.shared-only'].includes(b.id)
      )
    )
      throw Error('Equipment Tags are fixed')
    // Linked purchases depend on the primary's damage school or named Boon.
    if (
      attachments(ownedSkills(s.build, skill), p).length &&
      p.bindings.some((b) => ['Damage', 'Boon'].includes(lookup(b.id).category) && !bindings.includes(b))
    )
      throw Error('Keep the linked effect')
  }
  const uncredited = p.uncredited.filter((l) => bindings.some((b) => labelOf(b) === l))
  const upgraded = compile(p.name, p.points + gain, bindings, {
    purpose: p.purpose,
    independent: !!skill.independent,
    context: upgradeContext(s.build, p),
    uncredited,
  })
  if (s.mandatoryTags && upgraded.cost < 0 && (!rewardTagged(p) || upgraded.cost < p.cost))
    throw Error('Negative cost requires approval')
  if (upgraded.fn !== p.fn) throw Error('Function replacement requires build review')
  if (p.total !== undefined) delete p.total
  Object.assign(p, upgraded)
  sync(s)
}
function offerUpgrade(s: Party, ref: Reference, gain: number, die?: number) {
  const p = purchase(s, ref, die === undefined)
  // The offer is rolled once, before the optional removal. Validation and
  // experimentation with removals never advance the Improvement dice.
  s.pending = { skill: ref, gain, choices: [], ...(die === undefined ? {} : { die }) }
  // Check the unchanged Tags too, so even an empty offer can be declined.
  upgrade(structuredClone(s), {})
  if (p.fn === 'Universal') return
  if (s.live || rewardTagged(p)) {
    const list = growthOffers(
      s,
      ref,
      p,
      random(s, 2 ** 32),
      gain,
      (b, remove, companion) => {
        const candidate = structuredClone(s)
        candidate.pending!.choices = [b]
        if (companion) candidate.pending!.companions = [companion]
        upgrade(candidate, { add: 0, remove })
        checkDependencies(s, candidate)
      },
      { scope: upgradeContext(s.build, p) }
    )
    s.pending.choices = list.map((o) => o.tag)
    if (list.some((o) => o.companion)) s.pending.companions = list.map((o) => o.companion ?? null)
    if (list.some((o) => o.remove !== undefined)) s.pending.exchanges = list.map((o) => o.remove ?? null)
    return
  }
  s.pending.choices = offers(p, random(s, 2 ** 32), context(s.build), (b) => {
    const candidate = structuredClone(s)
    candidate.pending!.choices = [b]
    upgrade(candidate, { add: 0 })
    checkDependencies(s, candidate)
  })
}
// Sacrificing an Independent removes its own purchases and marks. Never
// credit those Flaw Points to the survivor. Loss carries attachments with it.
function discard(s: Party, ref: Reference) {
  const list = ownedSkills(s.build, ref)
  const removed = list.find((p) => p.name === ref.name)
  if (!removed) throw Error('Missing purchase')
  const lost = new Set([ref.name])
  for (const p of list)
    if (p.bindings.some((b) => b.id === 'reward-unique.attached-to-x' && b.x === ref.name))
      lost.add(p.name)
  for (let i = list.length - 1; i >= 0; i--) if (lost.has(list[i].name)) list.splice(i, 1)
  if (removed.fn === 'Independent') {
    s.build.independent = s.build.independent.filter((i) => i.ownerSkill !== ref.name)
    s.marks = s.marks.filter((m) => m.independent !== ref.name)
  }
  s.marks = s.marks.filter((m) => m.independent !== ref.independent || !lost.has(m.name))
  sync(s)
}
// Clearing the objective secures the surviving finds. Never match gear by
// name alone: a different owner may hold a paid copy of the same purchase.
export function settleFinds(before: Party, keep: boolean) {
  const kits = (s: Party) => [{ skills: s.build.skills, ownerSkill: undefined }, ...s.build.independent]
  if (!kits(before).some((k) => k.skills.some((p) => p.unsecured))) return before
  const s = structuredClone(before)
  for (const { skills, ownerSkill } of kits(s)) {
    for (const p of skills.filter((p) => p.unsecured)) {
      if (keep) delete p.unsecured
      else discard(s, { name: p.name, independent: ownerSkill })
    }
  }
  if (keep)
    for (const u of s.field) for (const i of [...u.catalog, ...u.held]) delete i.purchase.unsecured
  return s
}
export type PartyCommand =
  | { type: 'fuse'; primary: Reference; secondary: Reference; pairs?: Pair[] }
  | { type: 'sell'; skill: Reference; price: number }
  | { type: 'transfer'; from: string; to: string; name: string }
  | {
      type: 'awardSkill'
      recipient?: string
      skill: Purchase
      context?: Context
      independent?: Omit<Independent, 'ownerSkill'>
    }
  | { type: 'awardWealth'; amount: number }
  | { type: 'awardTag'; skill: Reference; tag: Binding; companion?: Binding; context?: Context }
  | {
      type: 'buyEquipment'
      skill: Purchase
      price: number
      context?: Context
      independent?: Omit<Independent, 'ownerSkill'>
      attachments?: Purchase[]
    }
  | { type: 'townRest' }
  | { type: 'training'; train: Reference[] }
  | { type: 'activeScene' }
  | { type: 'improve'; skill: Reference }
  | ({ type: 'upgrade' } & Upgrade)
function act(s: Party, a: PartyCommand) {
  if (s.pending) {
    if (a.type !== 'upgrade') throw Error('Resolve Improvement first')
    const { skill, remaining } = s.pending
    upgrade(s, a)
    if (remaining?.length) {
      const [next, ...rest] = remaining
      offerUpgrade(s, next.skill, next.gain)
      if (rest.length) s.pending.remaining = rest
      return
    }
    delete s.pending
    if (s.phase === 'improve') {
      s.marks = s.marks.filter((m) => (universal(s, skill) ? !universal(s, m) : !same(m, skill)))
      if (s.marks.length) return
    }
    s.phase = 'play'
    return
  }
  if (s.phase === 'improve') {
    if (a.type !== 'improve' || !s.marks.some((m) => same(m, a.skill)))
      throw Error('Choose a marked Skill')
    return improveNext(s, a.skill)
  }
  switch (a.type) {
    case 'fuse': {
      const plan = fusionQuote(s.build, a.primary, a.secondary, a.pairs)
      if (plan.cost > s.wealth) throw Error('Insufficient Wealth')
      // Transfer original instances while both bodies exist. Attachments,
      // spent Uses, Charges and depleted [No Reset] Magnitudes follow.
      if (plan.equipment.length) {
        const from = s.field.find((u) => u.body?.name === a.secondary.name)!
        const to = s.field.find((u) => u.body?.name === a.primary.name)!
        for (const name of plan.equipment) handover(from, to, name, undefined, s.field)
        reconcileRewards(s.build, s.field)
      }
      s.wealth -= plan.cost
      discard(s, a.secondary)
      offerUpgrade(s, a.primary, plan.main.gain)
      if (plan.inner.length) {
        // Validate every survivor before committing any of the choices.
        for (const { skill, gain } of plan.inner) {
          const copy = structuredClone(s)
          copy.pending = { skill, gain, choices: [] }
          upgrade(copy, {})
        }
        s.pending!.remaining = plan.inner.map(({ skill, gain }) => ({ skill, gain }))
      }
      return
    }
    case 'sell': {
      const p = ownedSkills(s.build, a.skill).find((p) => p.name === a.skill.name)
      if (
        a.skill.independent &&
        s.build.skills.some((q) => q.name === a.skill.independent && independentGear(q))
      )
        throw Error('Sell the whole Independent')
      if (!p || !rewardTagged(p) || p.bindings.some((b) => b.id === 'reward-unique.attached-to-x'))
        throw Error('Not for sale')
      if (!Number.isSafeInteger(a.price) || a.price <= 0 || !Number.isSafeInteger(s.wealth + a.price))
        throw Error('Invalid price')
      discard(s, a.skill)
      s.wealth += a.price
      return
    }
    case 'awardWealth':
      if (!Number.isSafeInteger(a.amount) || a.amount <= 0 || !Number.isSafeInteger(s.wealth + a.amount))
        throw Error('Invalid Wealth')
      s.wealth += a.amount
      return
    case 'transfer': {
      const from = s.field.find((u) => u.id === a.from),
        to = s.field.find((u) => u.id === a.to)
      if (!from || !to) throw Error('Unknown entity')
      handover(from, to, a.name, undefined, s.field)
      reconcileRewards(s.build, s.field)
      return
    }
    case 'buyEquipment':
    case 'awardSkill': {
      const p = a.skill
      if (p.purpose !== 'Reward' || ['Universal', 'Flaw'].includes(p.fn))
        throw Error('Expected a Skill Reward')
      // Post-creation grants never draw on the body's original FP budget.
      if (a.type === 'awardSkill' && a.recipient !== undefined) {
        const child = s.build.independent.find((i) => i.ownerSkill === a.recipient)
        if (
          !child ||
          s.build.skills.some((q) => q.name === a.recipient && independentGear(q)) ||
          a.independent ||
          p.fn === 'Independent' ||
          rewardTagged(p)
        )
          throw Error('Invalid Independent Reward')
        const granted = compile(p.name, p.points, p.bindings, {
          purpose: 'Reward',
          independent: true,
          context: context(s.build),
        })
        if (
          granted.fn === 'Independent' ||
          granted.fn === 'Universal' ||
          granted.fn === 'Flaw' ||
          s.field.some((u) => [...u.catalog, ...u.held].some((i) => i.purchase.name === p.name))
        )
          throw Error('Invalid Independent Skill')
        child.skills.push(granted)
        sync(s)
        return
      }
      const granted = compile(p.name, p.points, p.bindings, {
        purpose: 'Reward',
        context: context(s.build, a.context),
        uncredited: p.uncredited,
      })
      if (granted.fn === 'Universal' || granted.fn === 'Flaw') throw Error('Invalid Reward')
      if ([...s.build.universal, ...s.build.skills].some((q) => q.name === granted.name))
        throw Error('Duplicate Reward')
      if (a.type === 'buyEquipment') {
        if (independentGear(granted)) {
          if (!a.independent?.skills.length || a.attachments?.length)
            throw Error('Invalid Independent equipment')
          s.build.independent.push(createIndependent(s.build, granted, a.independent, a.context))
        } else if (!granted.labels.includes('Transferable') || a.independent)
          throw Error('Equipment requires Transferable')
        if (!Number.isSafeInteger(a.price) || a.price < 1 || s.wealth < a.price)
          throw Error('Invalid price or insufficient Wealth')
        s.wealth -= a.price
      } else if (granted.fn === 'Independent')
        s.build.independent.push(createIndependent(s.build, granted, a.independent, a.context))
      else if (a.independent) throw Error('Unexpected Independent purchases')
      if (a.type === 'awardSkill' && p.unsecured && granted.labels.includes('Transferable'))
        granted.unsecured = true
      s.build.skills.push(granted)
      if (a.type === 'buyEquipment')
        for (const child of a.attachments ?? []) {
          if (
            !child.bindings.some(
              (t) => t.id === 'reward-unique.attached-to-x' && t.x === granted.name
            ) ||
            [...s.build.skills, ...s.build.universal].some((p) => p.name === child.name)
          )
            throw Error('Invalid attached Skill')
          s.build.skills.push(
            compile(child.name, child.points, child.bindings, {
              purpose: 'Reward',
              context: context(s.build),
            })
          )
        }
      sync(s)
      return
    }
    case 'awardTag': {
      const p = purchase(s, a.skill)
      // Designer extension of Wealth & Rewards. Fund each Tag at its
      // marginal price, then compile the whole Skill once.
      let grant = Math.abs(additionCost(p.bindings, a.tag))
      const bindings = [...p.bindings, a.tag]
      if (a.companion) {
        requireCompanion(s, p.bindings, a.tag, a.companion)
        grant += Math.abs(additionCost(bindings, a.companion))
        bindings.push(a.companion)
      }
      const updated = compile(p.name, p.points + grant, bindings, {
        purpose: p.purpose,
        context: context(s.build, a.context),
        independent: !!a.skill.independent,
        uncredited: p.uncredited,
      })
      if (s.mandatoryTags && updated.cost < 0) throw Error('Negative cost requires approval')
      Object.assign(p, updated)
      sync(s)
      return
    }
    case 'activeScene':
      return scene(s)
    case 'townRest': {
      // The town event is explicit. It cannot run during combat and is
      // never inferred from an encounter ending or a number of scenes.
      for (const u of s.field) {
        u.damage = 0
        u.removed = false
      }
      scene(s)
      if ('train' in a) throw Error('Training requires dungeon completion')
      return
    }
    case 'training': {
      if (!Array.isArray(a.train)) throw Error('Select Skills to Train')
      for (const ref of a.train) {
        purchase(s, ref)
        if (s.marks.some((m) => same(m, ref))) throw Error('Already marked')
        const cost = trainingFee(s, ref)
        if (cost > s.wealth) throw Error('Insufficient Wealth')
        s.wealth -= cost
        mark(s, ref)
      }
      if (s.marks.length) s.phase = 'improve'
      return
    }
    default:
      throw Error('Unavailable party command')
  }
}
function checkDependencies(before: Party, next: Party, extra?: Context) {
  const previous = dependencies(before.field, extra)
  for (const key of dependencies(next.field, extra))
    if (!previous.has(key)) throw Error('Missing dependency ' + key)
}
export function stepParty(before: Party, input: PartyCommand, historicalTransfer = false) {
  const next = structuredClone(before)
  act(next, structuredClone(input))
  if (
    input.type === 'upgrade' ||
    input.type === 'fuse' ||
    input.type === 'sell' ||
    (input.type === 'transfer' && !historicalTransfer) ||
    input.type === 'buyEquipment' ||
    input.type === 'awardSkill' ||
    input.type === 'awardTag'
  ) {
    checkDependencies(before, next, 'context' in input ? input.context : undefined)
  }
  return next
}

// An Independent Reward earns BP once, on creation. Only its own Flaws
// fund its additional purchases.
function createIndependent(
  b: Build,
  body: Purchase,
  items?: Omit<Independent, 'ownerSkill'>,
  extra?: Context
): Independent {
  const fixed = independentGear(body)
  const shared = fixed
    ? []
    : b.skills.filter((p) => p.labels.includes('Shared') || p.labels.includes('Shared Only'))
  const seen = new Set(shared.map((p) => p.name))
  let scope = shared.reduce(extend, extra ?? {})
  function bind(p: Purchase, purpose: 'Skill' | 'Flaw') {
    if (seen.has(p.name)) throw Error('Duplicate Independent purchase')
    seen.add(p.name)
    const fixedSkill = fixed && purpose === 'Skill'
    if (fixedSkill && !fixedPersonalSkill(p)) throw Error('Invalid fixed equipment Skill')
    const next = compile(p.name, p.points, p.bindings, {
      purpose: fixedSkill ? 'Reward' : purpose,
      context: scope,
      independent: true,
      uncredited: p.uncredited,
    })
    if (next.fn === 'Universal' || (purpose === 'Skill' && next.points < 10))
      throw Error('Invalid Independent Skill')
    scope = extend(scope, next)
    return next
  }
  const skills = (items?.skills ?? []).map((p) => bind(p, 'Skill'))
  const flaws = (items?.flaws ?? []).map((p) => bind(p, 'Flaw'))
  const total = (list: Purchase[]) => list.reduce((n, p) => n + p.points, 0)
  if (total(skills) > Math.min(body.points, total(flaws)))
    throw Error('Insufficient Independent Flaw Points')
  return { ownerSkill: body.name, skills, flaws }
}

// Encounter data supplies the rate. A normal reward cannot roll a new
// Skill unless a rare Skill has been explicitly configured for this table.
type Award = Extract<PartyCommand, { type: 'awardWealth' | 'awardTag' | 'awardSkill' }>
export function rollReward(
  seed: number,
  ordinary: Exclude<Award, { type: 'awardSkill' }>[],
  rare?: { oneIn: number; award: Extract<Award, { type: 'awardSkill' }> }
) {
  if (!ordinary.length || ordinary.some((a) => a.type !== 'awardWealth' && a.type !== 'awardTag'))
    throw Error('Expected Wealth or Tag Rewards')
  const r = stream(seed)
  if (rare) {
    if (
      !Number.isSafeInteger(rare.oneIn) ||
      rare.oneIn <= 2 ||
      rare.oneIn > 2 ** 32 ||
      rare.award.type !== 'awardSkill'
    )
      throw Error('Expected a less frequent Skill Reward')
    if (r.draw(rare.oneIn) === 0) return structuredClone(rare.award)
  }
  return structuredClone(r.pick(ordinary))
}

// Personal consequences award no BP. Independent Flaws are part of the
// original funding and cannot be bought off through this operation.
// Reuse the same compilation for the service quote and the transaction.
// Only a confirmed purchase needs a cloned party and a dependency check.
function weakerFlaw(p: Purchase, ctx: Context) {
  return compile(p.name, p.points - 5, p.bindings, { purpose: 'Flaw', context: ctx })
}
export function reductionPreview(s: Party) {
  const ctx = context(s.build)
  return (p: Purchase) => weakerFlaw(p, ctx)
}
export function relieve(before: Party, name: string, partial = false) {
  if (before.pending || before.phase !== 'play') throw Error('Finish Improvement first')
  const next = structuredClone(before)
  const p = next.build.skills.find((p) => p.name === name && p.fn === 'Flaw')
  if (!p) throw Error('Choose a personal Flaw')
  if (partial) {
    Object.assign(p, weakerFlaw(p, context(next.build)))
    sync(next)
  } else discard(next, { name })
  checkDependencies(before, next)
  return next
}
