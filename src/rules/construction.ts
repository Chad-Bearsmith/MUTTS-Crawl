// SRD 33 Skill Rules, Skill Tags, Flaw Rules, Wealth & Rewards, R10–R28.
// A purchase retains the complete declarations, including the nested Tag IDs.
// Targeting decisions, actions, context and the caller's BP pool are separate.
import { lookup, priceTags, quote, checkStructure, tags, type Binding } from './library.ts'
import {
  allowedInCrawl,
  aliases,
  concrete,
  domains,
  labelOf,
  pricedReference,
  validateBinding,
  type Context,
} from './bindings.ts'
import { makeFlaw, requiredPermanentMagnitude } from './flaws.ts'
import { random } from '../random.ts'

type Purpose = 'Skill' | 'Flaw' | 'Reward'
export type Purchase = {
  displayName?: string
  // Carried by the actual treasure instance, even after transfer.
  unsecured?: true
  name: string
  purpose: Purpose
  points: number
  cost: number
  bindings: Binding[]
  labels: string[]
  fn: string
  total?: number
  magnitude?: number
  remainder?: number
  uncredited: string[]
}
export type Request = {
  name?: string
  purpose?: Purpose
  points?: number
  required?: (string | Binding)[]
  context?: Context
  independent?: boolean
  uncredited?: string[]
}
const fnOf = (list: Binding[]) =>
  lookup(list.find((b) => lookup(b.id).category === 'Function')!.id).label
const has = (list: Binding[], id: string) => list.some((b) => b.id === id)
const group = (list: Binding[], category: string) =>
  list.filter((b) => lookup(b.id).category === category)
function classify(list: Binding[]): Purpose {
  if (list.some((b) => lookup(b.id).contexts.includes('Reward'))) return 'Reward'
  if (list.some((b) => b.id.startsWith('flaw'))) return 'Flaw'
  return 'Skill'
}
function order(fn: string) {
  const chain =
    fn === 'Flaw'
      ? ['Function', 'Flaw', 'Bane']
      : fn === 'Passive'
        ? ['Function', 'Unique', 'Restriction', 'Boon']
        : [
            'Function',
            'Trigger',
            'Opposition',
            'Effect',
            'Damage',
            'Bane',
            'Boon',
            'Expertise',
            'Unique',
            'Restriction',
            'Range',
            'Independent',
          ]
  return (b: Binding) => chain.indexOf(lookup(b.id).category)
}
export function compile(
  name: string,
  points: number,
  bindings: Binding[],
  options: Omit<Request, 'name' | 'points' | 'required'> = {}
): Purchase {
  const {
    context: ctx = {},
    purpose = classify(bindings),
    independent = false,
    uncredited = [],
  } = options
  if (!name.trim() || !Number.isSafeInteger(points) || points < 1) throw Error('Invalid purchase')
  if (group(bindings, 'Function').length !== 1) throw Error('Expected one Function')
  const fn = fnOf(bindings),
    rank = order(fn)
  function verify(b: Binding) {
    validateBinding(b, ctx)
    if (typeof b.x !== 'object' || !pricedReference(b.id)) return
    const t = lookup(b.x.id)
    if (
      fn === 'Flaw'
        ? !t.contexts.includes('Flaw')
        : t.category !== 'Restriction' && t.functions && !t.functions.includes(fn)
    )
      throw Error('Invalid nested context ' + t.label)
    verify(b.x)
  }
  for (const b of bindings) verify(b)
  const list = structuredClone(bindings).sort((a, b) => rank(a) - rank(b))
  const compact = list.map(concrete)
  const labels = list.map((b) => labelOf(b))
  const common = { name, points, bindings: list, labels, fn, purpose, uncredited: [...uncredited] }
  if (fn === 'Flaw') {
    const banes = group(compact, 'Bane'),
      mods = group(compact, 'Flaw')
    if (purpose !== 'Flaw' || banes.length !== 1 || mods.length + 2 !== list.length || uncredited.length)
      throw Error('Expected one Flaw Bane')
    if (
      (labels.includes('Inherited') || labels.includes('Inherited Only')) &&
      (ctx.independents?.length ?? 0) < 2
    )
      throw Error('Needs multiple Independents')
    if (has(list, 'flaw.n-when-summon') && (ctx.summons?.length ?? 0) < 2)
      throw Error('Needs multiple Summons')
    const { magnitude } = makeFlaw(name, points, banes[0], mods, independent ? 'independent' : 'owner')
    const cost = [...mods, ...banes].reduce((sum, b) => sum + quote(b), 0)
    return { ...common, cost, magnitude, remainder: points - cost - magnitude * 5 }
  }
  if (purpose !== 'Reward' && list.some((b) => lookup(b.id).contexts.includes('Reward')))
    throw Error('Reward only')
  if (purpose === 'Flaw') throw Error('Missing Flaw Function')
  // Crawl designer ruling. Never grant or import a trainable consumable.
  if (has(list, 'reward.uses') && !has(list, 'reward-restriction.no-improvement'))
    throw Error('[N Uses] requires [No Improvement]')
  if (
    independent &&
    (fn === 'Independent' || labels.includes('Shared') || labels.includes('Shared Only'))
  )
    throw Error('Invalid Independent purchase')
  if ((labels.includes('Shared') || labels.includes('Shared Only')) && !ctx.independents?.length)
    throw Error('Missing Independent')
  if (fn === 'Universal' && !['Health', 'Stamina'].includes(name)) throw Error('Unknown Universal')
  checkStructure(compact, purpose === 'Reward')
  // A Passive that raises its own wound threshold can oscillate forever.
  // Reject that purchase during offer validation, including funded Tags.
  if (
    fn === 'Passive' &&
    has(list, 'restriction.over-n-10-wounded') &&
    labels.some((l) => ['Boost', 'Boost Health', 'Boost Universal'].includes(l))
  )
    throw Error('Health would change this Passive’s own Wounded threshold')
  if (
    fn === 'Passive' &&
    list.some((b) => ['Range', 'Trigger', 'Opposition', 'Effect'].includes(lookup(b.id).category))
  )
    throw Error('Invalid Passive targeting')
  if (labels.includes('Self Only') && labels.includes('Others')) throw Error('No eligible target')
  if (labels.includes('Shared Only') && labels.includes('Shared')) throw Error('Conflicting ownership')
  if (labels.includes('If Targeted') && labels.includes('If Not Targeted'))
    throw Error('Conflicting targets')
  if (labels.includes('Lucky') && labels.includes('Unlucky')) throw Error('Cancelled Advantage')
  if (labels.includes('If Initial Failure') && labels.includes('If Initial Success'))
    throw Error('Conflicting initial results')
  if (
    fn === 'Passive' &&
    list.some(
      (b) =>
        lookup(b.id).category === 'Restriction' &&
        ![
          'If X',
          'If Wounded',
          'If Not Wounded',
          'If Defeated',
          'If Not Defeated',
          'Under (N×10)% Wounded',
          'Over (N×10)% Wounded',
          'X Activation',
          'No Reset',
          'No Improvement',
          'No Stunt',
        ].includes(lookup(b.id).label)
    )
  )
    throw Error('Invalid Passive restriction')
  if (
    labels.includes('If Not Targeted') &&
    labels.includes('Self Only') &&
    !labels.includes('Dynamic') &&
    !labels.includes('Target Self') &&
    labels.includes('Reactive')
  )
    throw Error('Unreachable Reaction')
  const credits = new Set(uncredited)
  if (
    credits.size !== uncredited.length ||
    uncredited.some(
      (t) => !list.some((b) => lookup(b.id).category === 'Restriction' && labelOf(b) === t)
    )
  )
    throw Error('Unknown Restriction credit')
  const cost =
    priceTags(compact) - list.reduce((sum, b) => sum + (credits.has(labelOf(b)) ? quote(b) : 0), 0)
  if (cost < 0 && purpose !== 'Reward') throw Error('Negative cost requires approval')
  const total = points - cost
  if (!Number.isSafeInteger(total) || total < (fn === 'Passive' ? 5 : 1))
    throw Error('Insufficient points')
  return fn === 'Passive'
    ? { ...common, cost, magnitude: Math.floor(total / 5), remainder: total % 5 }
    : { ...common, cost, total }
}

export function stream(seed: number) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw Error('Invalid seed')
  const state = { rng: seed }
  function draw(n: number) {
    return random(state, n)
  }
  function pick<T>(items: readonly T[]): T {
    if (!items.length) throw Error('No eligible binding in this context')
    return items[draw(items.length)]
  }
  return { draw, pick }
}
type Stream = ReturnType<typeof stream>
const pool = (category: string) =>
  tags
    .filter((t) => allowedInCrawl(t.id) && t.category === category && t.contexts.includes('Skill'))
    .map((t) => t.id)
const damage = pool('Damage'),
  boons = pool('Boon'),
  banes = pool('Bane')
export function bind(r: Stream, input: Binding | string, ctx: Context): Binding {
  const b = typeof input === 'string' ? { id: input } : structuredClone(input)
  const t = lookup(b.id)
  if (pricedReference(b.id) && typeof b.x === 'object' && b.x) b.x = bind(r, b.x, ctx)
  for (const p of t.parameters) {
    if (p.name === 'N' && b.n === undefined) {
      b.n =
        t.id === 'restriction.charges' || t.id === 'reward.uses'
          ? 1 + r.draw(10)
          : t.id.includes('wounded')
            ? 1 + r.draw(9)
            : ['unique.n-targets', 'restriction.exhausting-n'].includes(t.id)
              ? 2 + r.draw(3)
              : t.id === 'restriction.draining-n'
                ? 1 + r.draw(20)
                : 1 + r.draw(2)
    }
    if (p.name === 'Z' && !b.z)
      b.z = r.pick(t.category === 'Bane' ? (ctx.customBanes ?? []) : (ctx.customBoons ?? []))
    if (p.name !== 'X' || b.x !== undefined) continue
    if (pricedReference(b.id)) {
      const nested =
        t.category === 'Bane'
          ? banes
          : t.category === 'Boon'
            ? boons
            : [
                'restriction.charges',
                'restriction.exhausting-n',
                'restriction.draining-n',
                'restriction.cooldown-1',
                'restriction.cooldown-2',
                'restriction.if-wounded',
              ]
      b.x = bind(r, r.pick(nested.filter((id) => !pricedReference(id))), ctx)
    } else b.x = r.pick(domains(b.id, ctx))
  }
  return b
}
const passive = [
  'unique.activated',
  'unique.permanent',
  'unique.stackable',
  'restriction.x-activation',
  'reward-restriction.no-reset',
]
function fill(r: Stream, required: (Binding | string)[], purpose: Purpose, ctx: Context) {
  const list = required.map((b) => bind(r, b, ctx))
  const hasId = (id: string) => has(list, id)
  const any = (category: string) => group(list, category).length > 0
  function add(id: string) {
    if (!hasId(id)) list.push(bind(r, id, ctx))
  }
  if (!any('Function')) {
    const specific = list.map((b) => lookup(b.id).functions).find((f) => f?.length === 1)
    const fn =
      purpose === 'Flaw'
        ? 'Flaw'
        : (specific?.[0] ??
          (passive.some(hasId) ||
          hasId('restriction.if-defeated') ||
          hasId('restriction.if-not-defeated')
            ? 'Passive'
            : hasId('unique.deployment')
              ? 'Action'
              : any('Boon') && list.length === 1 && r.draw(2)
                ? 'Passive'
                : r.pick(['Action', 'Reaction'])))
    add(fn === 'Flaw' ? 'flaw.function' : 'function.' + fn.toLowerCase())
  }
  const fn = fnOf(list)
  if (fn === 'Flaw') {
    if (!any('Bane'))
      add(
        r.pick(
          banes.filter(
            (id) =>
              !pricedReference(id) &&
              !['bane.control', 'bane.compel', 'bane.compel-x', 'bane.z-bane'].includes(id)
          )
        )
      )
    return list
  }
  if (
    hasId('reward.uses') ||
    hasId('reward-unique.transferable') ||
    hasId('reward-unique.attached-to-x')
  )
    add('reward-restriction.no-improvement')
  if (fn === 'Universal') return list
  if (fn === 'Independent') {
    if (hasId('independent.revive')) add('independent.reset')
    if (hasId('independent.revive') || hasId('independent.x-summon')) add('independent.summon')
    if (hasId('independent.self-directed')) add('independent.autonomous-n')
    return list
  }
  if (fn === 'Passive') {
    if (hasId('restriction.x-activation')) add('unique.activated')
    if (!any('Boon')) add(r.pick(boons.filter((id) => !id.includes('delayed'))))
    return list
  }
  if (hasId('unique.resuscitate') || hasId('restriction.if-target-defeated')) add('effect.recover')
  if (
    hasId('unique.multiremoval') &&
    !list.some((b) => ['Remove', 'Remove Bane', 'Remove Boon'].includes(lookup(b.id).label))
  )
    add(r.pick(['effect.remove', 'effect.remove-bane', 'effect.remove-boon']))
  if (hasId('restriction.self-destructive')) add('unique.explosive-n')
  if (
    any('Bane') ||
    any('Damage') ||
    hasId('unique.undefendable') ||
    hasId('restriction.self-destructive')
  )
    add('effect.attack')
  if (any('Boon')) add('effect.bolster')
  if (hasId('unique.interpose') && !any('Opposition')) add(r.pick(pool('Opposition')))
  if (fn === 'Reaction' && !any('Trigger')) {
    const trigger = hasId('opposition.defend')
      ? ['trigger.on-attack', 'trigger.on-damage', 'trigger.on-bane']
      : hasId('opposition.oppose')
        ? ['trigger.on-defend', 'trigger.on-recover', 'trigger.on-move', 'trigger.on-boon']
        : pool('Trigger').filter((t) => !['trigger.on-all', 'trigger.on-other'].includes(t))
    add(r.pick(trigger))
  }
  if (!any('Effect') && !any('Opposition')) {
    const effects = pool('Effect').filter(
      (id) =>
        !(id === 'effect.support' && fn !== 'Reaction') &&
        !(id === 'effect.attack' && (hasId('restriction.others') || hasId('unique.unopposable')))
    )
    add(r.pick(effects))
  }
  if (hasId('effect.attack') && hasId('range.self') && group(list, 'Range').length === 1)
    add('range.same-zone')
  if (hasId('effect.attack') && !any('Bane') && !any('Damage')) add(r.pick(damage))
  if (hasId('effect.bolster') && !any('Boon'))
    add(r.pick(boons.filter((id) => !lookup(id).functions || lookup(id).functions!.includes(fn))))
  if (hasId('unique.ignore') && !any('Restriction')) add('restriction.cooldown-1')
  if (hasId('unique.versatile') && list.length < 5) add('unique.lucky')
  if (!any('Range'))
    add(
      hasId('effect.recover') ||
        hasId('effect.bolster') ||
        hasId('opposition.defend') ||
        hasId('unique.explosive-n') ||
        hasId('unique.multitarget-n')
        ? 'range.any'
        : r.pick(['range.same-zone', 'range.any', 'range.distance-1', 'range.distance-2'])
    )
  return list
}
// Independent streams and bounded retries keep previews replayable. Missing
// dependencies must be supplied by the build or encounter, never fabricated.
export function generateSkill(seed: number, request: Request = {}): Purchase {
  const r = stream(seed)
  const ctx = request.context ?? {}
  const supplied = request.required ?? []
  for (const t of supplied) {
    const id = typeof t === 'string' ? t : t.id
    let nested = typeof t === 'string' ? undefined : t.x
    while (typeof nested === 'object' && nested) {
      if (!allowedInCrawl(nested.id)) throw Error('Reference only in Crawl: ' + nested.id)
      nested = nested.x
    }
    if (!allowedInCrawl(id)) throw Error('Reference only in Crawl: ' + id)
  }
  const pool = tags.filter(
    (t) => allowedInCrawl(t.id) && t.contexts.includes(request.purpose ?? 'Skill')
  )
  let reason = ''
  for (let i = 0; i < 64; i++) {
    try {
      const required = supplied.length ? supplied : [r.pick(pool).id]
      const purpose =
        request.purpose ?? classify(required.map((t) => (typeof t === 'string' ? { id: t } : t)))
      const list = fill(r, required, purpose, ctx)
      const fn = fnOf(list)
      const name =
        request.name ??
        (fn === 'Universal'
          ? r.pick(['Health', 'Stamina'])
          : r.pick(['Cloud', 'Lantern', 'Cinder', 'Thorn', 'Moon', 'Reed']) +
            ' ' +
            r.pick(['Wake', 'Song', 'Crown', 'Arc', 'Drift', 'Bloom']))
      const cost =
        fn === 'Flaw'
          ? list.reduce((v, b) => v + quote(b), 0)
          : priceTags(list) -
            list.reduce((n, b) => n + (request.uncredited?.includes(labelOf(b)) ? quote(b) : 0), 0)
      const fixed =
        fn === 'Flaw' && has(list, 'flaw.permanent')
          ? requiredPermanentMagnitude(group(list, 'Bane')[0])
          : undefined
      const points =
        request.points ??
        (fn === 'Universal'
          ? 50
          : fn === 'Flaw'
            ? Math.max(5, cost + 5 * (fixed ?? 5 + r.draw(10)))
            : Math.max(100, cost + 5 * (4 + r.draw(9))))
      return compile(name, points, list, { ...request, purpose })
    } catch (e) {
      reason = (e as Error).message
    }
  }
  throw Error('Cannot construct Skill: ' + reason)
}
export function matchingLabels(p: Purchase) {
  return [...new Set([p.name, ...p.bindings.flatMap(aliases)])]
}
