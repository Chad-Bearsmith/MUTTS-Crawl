// SRD 33, Targeting, Order of Operations & Resolutions, Skill Tags.
// Decision inputs are explicit so simulations and the UI can share the same declarations.
import { aliases, concrete } from './bindings.ts'
import { active, apply, nameOf, type Kind, type Condition, type Pulse } from './conditions.ts'
import { declaration, canInitiate, targetPool, lockTargets, type Recipient } from './declaration.ts'
import { lookup, type Binding } from './library.ts'
import {
  interact,
  conditionFromTag,
  outcome,
  resolveEffect,
  type Effect,
  type Resolution,
} from './effects.ts'
import {
  inRange,
  affected,
  interpose,
  react,
  type Event,
  type EventEffect,
  type Frame,
} from './events.ts'
import { delay, type Delayed } from './timing.ts'

type Selection = { kind: Kind; name: string }
type Choice = {
  targets: string[]
  zones?: number[]
  includeSelf?: boolean
  interpose?: boolean
  damage?: string
  remove?: Record<string, Selection[]>
  omit?: Binding[]
}
export type TargetChoice = Pick<Choice, 'targets' | 'zones' | 'remove'>
type Plan = { bindings: Binding[]; effects: Part[]; includeSelf?: boolean; event?: Event }
type Part = { effect: Effect; wait?: number }
type Use = {
  source: string
  tags: string[]
  penalty: number
  plan?: Plan
  redirect?: string
  parts: { id: string; effects: Part[] }[]
}
function covers(b: Binding, c: Selection) {
  const label = lookup(b.id).label
  return label === 'Remove' || label === 'Remove ' + c.kind || (label === 'Remove X' && b.x === c.name)
}
// [Remove X] is determined by the purchase. Reserve its matches before
// offering the remaining conditions for manual selection, per recipient.
function removalChoices(conditions: Condition[], bindings: Binding[]) {
  const eligible = active(conditions.filter((c) => !c.environment && !c.permanent)).map((c) => ({
    kind: c.kind,
    name: nameOf(c),
  }))
  const fixed = bindings.filter((b) => b.id === 'effect.remove-specific').map(concrete)
  const automatic = eligible.filter((c) => fixed.some((b) => covers(b, c)))
  const manual = eligible.filter((c) => !automatic.includes(c) && bindings.some((b) => covers(b, c)))
  return { eligible, automatic, manual }
}
export function removalPool(conditions: Condition[], bindings: Binding[]) {
  return removalChoices(conditions, bindings).manual
}
// Each recipient has its own typed slots. A general Remove covers either kind
// after the typed slots are used. Named matches never spend these slots.
export function removalLimit(bindings: Binding[]) {
  if (bindings.some((b) => b.id === 'unique.multiremoval' || b.id === 'restriction.automatic')) return
  return {
    Bane: bindings.filter((b) => b.id === 'effect.remove-bane').length,
    Boon: bindings.filter((b) => b.id === 'effect.remove-boon').length,
    either: bindings.filter((b) => b.id === 'effect.remove').length,
  }
}
export type RemovalLimit = NonNullable<ReturnType<typeof removalLimit>>
export function fitsRemoval(limit: RemovalLimit, selected: Selection[]) {
  const banes = selected.filter((c) => c.kind === 'Bane').length
  return (
    Math.max(0, banes - limit.Bane) + Math.max(0, selected.length - banes - limit.Boon) <= limit.either
  )
}
function selectRemovals(target: Recipient, bindings: Binding[], choice: Choice, historical: boolean) {
  const chosen = choice.remove?.[target.id] ?? []
  if (!Array.isArray(chosen)) throw Error('Invalid removal selection')
  const removes = bindings.filter((b) => lookup(b.id).label.startsWith('Remove'))
  if (!removes.length && !chosen.length) return []
  const { eligible, automatic, manual } = removalChoices(target.conditions, removes)
  const key = (c: Selection) => JSON.stringify([c.kind, c.name])
  const available = new Set(eligible.map(key))
  const keys = new Set(chosen.map(key))
  if (chosen.length !== keys.size || chosen.some((c) => !available.has(key(c))))
    throw Error('Invalid or repeated removal')
  // Explicit repeats of an automatic match count once. The player can choose
  // any subset for flexible Tags, including an empty one with live matches.
  // SRD 41 · Automatic takes every permitted selection even when normally
  // optional. Fixed Remove X matches have already been reserved above.
  const all = !historical && bindings.some((b) => b.id === 'restriction.automatic')
  const selected = all ? manual : manual.filter((c) => keys.has(key(c)))
  const allowed = new Set([...automatic, ...selected].map(key))
  if (chosen.some((c) => !allowed.has(key(c)))) throw Error('Unexpected selection')
  const limit = removalLimit(bindings)
  if (limit && !fitsRemoval(limit, selected)) throw Error('Unexpected selection')
  return [...automatic, ...selected].map((selected): Part => ({ effect: { kind: 'Remove', selected } }))
}
// Lock the actual targets and Damage before rolling. Moving later cannot invalidate them.
export function declareUse(
  bindings: Binding[],
  who: Recipient,
  field: Recipient[],
  choice: Choice,
  event?: Event,
  uncredited: string[] = [],
  deferTargets = false,
  historical = false
): Use {
  const { applied: raw, penalty } = declaration(bindings, choice.omit, uncredited)
  const applied = raw.map(concrete)
  const tags = [...new Set(raw.flatMap((b) => [lookup(b.id).label, ...aliases(b)]))]
  if (!tags.includes(event ? 'Reaction' : 'Action')) throw Error('Wrong declaration window')
  if (!canInitiate(applied, who, field, event)) throw Error('Invalid targets or use conditions')
  if (deferTargets) {
    if (tags.includes('Automatic')) throw Error('Automatic selects immediately')
    if (!tags.includes('Delay') && !tags.includes('Delayed N')) throw Error('Delay required')
    if (choice.targets.length || choice.zones || choice.remove || choice.interpose)
      throw Error('Select targets at release')
    if (
      tags.includes('Explosive N') &&
      !tags.includes('Self-Destructive') &&
      choice.includeSelf === undefined
    )
      throw Error('Declare self eligibility')
  }
  const damages = applied
    .map((b) => lookup(b.id))
    .filter((t) => t.category === 'Damage')
    .map((t) => t.label)
  const damage = choice.damage ?? (damages.length === 1 ? damages[0] : undefined)
  if (damage ? !damages.includes(damage) : damages.length) throw Error('Declare one Damage Tag')
  const effects: Part[] = []
  if (damage) effects.push({ effect: { kind: 'Damage', label: damage } })
  for (const b of applied) {
    const { category, label } = lookup(b.id)
    if (category === 'Bane' || category === 'Boon') {
      const c = conditionFromTag(b, who.id)
      effects.push({
        effect: { kind: category, condition: c.condition, cumulative: c.cumulative },
        wait: c.delay,
      })
    } else if (label === 'Recover' || label === 'Oppose' || label === 'Defend' || label === 'Support')
      effects.push({ effect: { kind: label } })
    else if (label === 'Move') effects.push({ effect: { kind: 'Move', destination: 0 } })
    else if (label === 'Remove X') tags.push('Remove ' + b.x)
  }
  const use: Use = {
    source: who.id,
    tags: tags.filter((t) => !damages.includes(t) || t === damage),
    penalty,
    parts: [],
    plan: { bindings: applied, effects, includeSelf: choice.includeSelf, event },
  }
  if (deferTargets) return structuredClone(use)
  const locked = chooseTargets(use, who, field, choice, historical)
  if (choice.interpose) {
    if (!event || event.resolved || !tags.includes('Interpose') || locked.parts.length !== 1)
      throw Error('Expected one unresolved Interpose target')
    locked.redirect = locked.parts[0].id
  }
  return locked
}
// An invalid selection must never discard an otherwise legal use. Check
// availability independently of the caller's requested IDs and zones.
export function hasReleaseTarget(use: Use, who: Recipient, field: Recipient[]) {
  if (!use.plan) throw Error('Targets already locked')
  const { bindings, includeSelf, event } = use.plan
  const explosion = bindings.find((b) => b.id === 'unique.explosive-n')
  const area = explosion ?? bindings.find((b) => b.id === 'unique.multitarget-n')
  if (
    area &&
    [1, 2, 3, 4, 5].filter((z) => inRange(use.tags, Math.abs(who.zone - z), false)).length < area.n!
  )
    return false
  // Removal selections are checked on the chosen recipients at release.
  // A missing Bane or Boon never disqualifies the recipient.
  return targetPool(bindings, who, field, event).some((t) => {
    if (explosion && !includeSelf && !use.tags.includes('Self-Destructive') && who.id === t.id)
      return false
    return (
      !area ||
      (t.environmentalZones ?? [t.zone]).some((z) => inRange(use.tags, Math.abs(who.zone - z), false))
    )
  })
}
export function chooseTargets(
  use: Use,
  who: Recipient,
  field: Recipient[],
  choice: TargetChoice,
  historical = false
): Use {
  const { plan, ...locked } = use
  if (!plan || who.id !== use.source) throw Error('Targets already locked')
  const { bindings, effects, includeSelf, event } = plan
  const candidates = targetPool(bindings, who, field, event)
  const ids = lockTargets(bindings, who, candidates, choice.targets, choice.zones, includeSelf)
  if (Object.keys(choice.remove ?? {}).some((id) => !ids.includes(id)))
    throw Error('Unknown removal target')
  const parts = ids.map((id) => {
    const target = candidates.find((c) => c.id === id)!
    return { id, effects: [...effects, ...selectRemovals(target, bindings, choice, historical)] }
  })
  return structuredClone({ ...locked, parts })
}
type Adjustment = { opposition: number[]; support: number[] }
type Pending = Frame & {
  movement?: number
  detached?: boolean
  waitingFor?: string
  use: Use
  critical: boolean
  adjustments: Map<string, Adjustment>
}
function describe(e: Effect): EventEffect {
  if (e.kind === 'Remove') return { kind: e.kind, label: e.kind, removed: e.selected }
  return {
    kind: e.kind,
    label: e.kind === 'Damage' ? e.label : 'condition' in e ? nameOf(e.condition) : e.kind,
  }
}
export function rolledUse(
  use: Use,
  skill: string,
  roll: { degrees: number; critical: boolean },
  parent?: Pending,
  detached = false
): Pending {
  if (use.plan) throw Error('Select targets at release')
  if (parent?.waitingFor) throw Error('Resolve the pending Reaction first')
  const { tags, parts, source } = use
  if ((!!parent || detached) !== tags.includes('Reaction')) throw Error('Missing or unexpected trigger')
  const effects = parts.flatMap((p) => p.effects.map(({ effect }) => describe(effect)))
  const event: Event = {
    kind: parent || detached ? 'Reaction' : 'Action',
    source,
    tags,
    targets: parts.map((p) => p.id),
    effects,
    initial: roll.degrees,
  }
  // Interpose changes the trigger, not the target of the Reaction itself.
  // A merged target with conflicting earlier selections needs adjudication.
  let redirect
  if (parent && use.redirect !== undefined) {
    const replaced = affected(parent.event, use.redirect)
    const parts = parent.use.parts.filter((p) => replaced.includes(p.id) || p.id === source)
    const first = parts[0]
    if (
      parent.event.resolved ||
      !first ||
      parts.some(
        (p) =>
          JSON.stringify(p.effects) !== JSON.stringify(first.effects) ||
          JSON.stringify(parent.adjustments.get(p.id)) !==
            JSON.stringify(parent.adjustments.get(first.id))
      )
    )
      throw Error('Conflicting Interpose selections')
    redirect = { event: interpose(parent.event, use.redirect, source), parts, first }
  }
  const frame = parent
    ? react(parent, skill, event, tags.includes('Innate'))
    : { skill, event, used: [], innateEdges: [] }
  if (parent && redirect) {
    parent.event = redirect.event
    const { first, parts: replaced } = redirect
    const adjustments = parent.adjustments.get(first.id)!
    for (const part of replaced) parent.adjustments.delete(part.id)
    parent.adjustments.set(source, adjustments)
    parent.use.parts = parent.use.parts.flatMap((p) =>
      p === first ? [{ ...p, id: source }] : replaced.includes(p) ? [] : [p]
    )
  }
  if (parent) parent.waitingFor = skill
  return {
    ...frame,
    detached,
    use,
    critical: roll.critical,
    adjustments: new Map(parts.map((p) => [p.id, { opposition: [], support: [] }])),
  }
}
type Decisions = {
  destinations?: Record<string, number>
  order?: Record<string, number[]>
  turn?: number
}
type Deferred = { condition: Condition; cumulative: boolean }
export function releaseCondition(item: Delayed<Deferred>, target: Recipient) {
  if (item.targets?.[0] !== target.id) throw Error('Wrong delayed target')
  return apply(target.conditions, item.rolled.condition, item.rolled.cumulative)
}
// SRD 42 [Automatic]. Resolve as far as the final result and board allow.
// On a tie use the recipient's own back edge. Immobile then consumes
// attempted movement normally, including when all movement is prevented.
function automaticZone(zone: number, allied: boolean, result: ReturnType<typeof outcome>) {
  if (!result.success) return zone
  const steps = Math.ceil(result.final / 25)
  const left = Math.max(1, zone - steps)
  const right = Math.min(5, zone + steps)
  const difference = zone - left - (right - zone)
  return difference > 0 || (difference === 0 && allied) ? left : right
}
// Commit on copies. Each effect sees the same pre-resolution adjustments even if
// another effect in this use adds or removes a condition. Invalid choices commit nothing.
export function resolveUse(
  frame: Pending,
  field: (Recipient & { body?: { labels: readonly string[] } })[],
  choices: Decisions = {},
  parent?: Pending
) {
  if (frame.waitingFor) throw Error('Resolve the pending Reaction first')
  if (frame.event.resolved) throw Error('Already resolved')
  if (
    !frame.detached &&
    frame.event.kind === 'Reaction' &&
    (!parent || parent.waitingFor !== frame.skill)
  )
    throw Error('Missing parent event')
  const { source, tags, parts } = frame.use
  const delayed: Delayed<Deferred>[] = []
  const modifiers: { id: string; kind: keyof Adjustment; value: number }[] = []
  const staged = parts.map(({ id, effects }) => {
    const target = field.find((a) => a.id === id)
    if (!target) throw Error('Unknown target')
    const next = structuredClone(target)
    const r: Resolution = {
      initial: frame.event.initial!,
      critical: frame.critical,
      own: frame.event.kind === 'Other' || id === source,
      tags,
      ...frame.adjustments.get(id)!,
    }
    const order = choices.order?.[id] ?? effects.map((_, i) => i)
    if (
      order.length !== effects.length ||
      new Set(order).size !== order.length ||
      order.some((i) => !Number.isInteger(i) || !effects[i])
    )
      throw Error('Invalid effect order')
    const results = order.map((i) => {
      const { effect, wait } = effects[i]
      let e = effect
      if (effect.kind === 'Move') {
        let destination = choices.destinations?.[id] ?? next.zone
        if (tags.includes('Automatic')) {
          const fixed = target.body?.labels.some((t) => t === 'Anchored' || t === 'Stationary')
          destination = fixed
            ? next.zone
            : automaticZone(next.zone, next.allied, outcome(target.conditions, r, effect))
        }
        e = { ...effect, destination }
      }
      if (target.environmentalZones) {
        if (e.kind !== 'Remove') throw Error('Invalid Environmental target')
        // The zone stores its unadjusted Magnitudes. Its effects apply to
        // occupants, never to the zone itself.
        const value = outcome([], r, e)
        const selected = next.conditions.find(
          (c) => c.kind === e.selected.kind && nameOf(c) === e.selected.name
        )
        if (value.success && selected) {
          const env = { zones: target.environmentalZones, interactable: true, effects: next.conditions }
          interact(env, target.zone, selected, value.final)
          next.conditions = env.effects
        }
        return value
      }
      const value = outcome(target.conditions, r, e)
      if (wait && 'condition' in e) {
        if (!Number.isSafeInteger(choices.turn) || choices.turn! < 0) throw Error('Missing source turn')
        if (value.success && value.final > 0)
          delayed.push(
            delay(
              source,
              {
                condition: { ...e.condition, magnitude: Math.ceil(value.final / 5) },
                cumulative: !!e.cumulative,
              },
              { type: 'turnStart', owner: source, number: choices.turn! + wait },
              [id]
            )
          )
        return value
      }
      if (
        (e.kind === 'Oppose' || e.kind === 'Defend' || e.kind === 'Support') &&
        parent &&
        !parent.event.resolved &&
        value.success
      )
        for (const recipient of affected(parent.event, frame.use.redirect === id ? source : id))
          modifiers.push({
            id: recipient,
            kind: e.kind === 'Support' ? 'support' : 'opposition',
            value: value.final,
          })
      return resolveEffect(next, e, r, target.conditions)
    })
    // Result order and even the set of Remove selections may differ by recipient.
    const outcomes = order.map((index, i) => ({
      ...describe(effects[index].effect),
      success: results[i].success,
    }))
    return { target, next, results, outcomes }
  })
  for (const change of modifiers) parent!.adjustments.get(change.id)![change.kind].push(change.value)
  for (const { target, next } of staged) {
    target.zone = next.zone
    target.damage = next.damage
    target.defeated = next.defeated
    target.conditions = next.conditions
  }
  if (parent) delete parent.waitingFor
  frame.event.resolved = Object.fromEntries(staged.map(({ next, outcomes }) => [next.id, outcomes]))
  return { delayed, results: staged.map(({ next, results }) => ({ id: next.id, results })) }
}

// SRD 33, Trigger Events and [On Health]/[On Stamina]. Universals can
// receive Support or Opposition. Their outcomes are specific to the roll.
export function universalFrame(
  id: string,
  name: 'Health' | 'Stamina',
  roll: { degrees: number; critical: boolean }
): Pending {
  const tags = ['Universal', name]
  return {
    skill: JSON.stringify([id, name]),
    used: [],
    innateEdges: [],
    critical: roll.critical,
    event: { kind: 'Other', tags, effects: [], source: id, targets: [id], initial: roll.degrees },
    use: { source: id, tags, penalty: 0, parts: [{ id, effects: [] }] },
    adjustments: new Map([[id, { opposition: [], support: [] }]]),
  }
}

// Banes & Boons / Reaction Skills. The condition itself is the source.
// No character acts, pays, rolls, or acquires a Skill improvement mark.
// Hidden only applies to Skills. Recurring and Regenerate are separate events.
export function pulseFrame(target: string, pulse: Pulse): Pending {
  const damage = pulse.effect === 'Damage'
  const effect: Effect = damage ? { kind: 'Damage', label: pulse.x! } : { kind: 'Recover' }
  const label = damage ? pulse.x! : 'Recover'
  const tags = [label]
  return {
    skill: JSON.stringify(['', target, pulse.effect, label]),
    used: [],
    innateEdges: [],
    critical: false,
    event: {
      kind: 'Other',
      tags,
      effects: [{ kind: pulse.effect, label }],
      source: '',
      targets: [target],
      initial: pulse.degrees,
    },
    use: { source: '', tags, penalty: 0, parts: [{ id: target, effects: [{ effect }] }] },
    adjustments: new Map([[target, { opposition: [], support: [] }]]),
  }
}

// SRD [On Move], [On Other]. A paid adjacent movement is an unrolled
// event. It has neither initial degrees nor a Skill's Improvement mark.
export function movementFrame(id: string, to: number): Pending {
  return {
    skill: JSON.stringify([id, null, 'movement']),
    movement: to,
    used: [],
    innateEdges: [],
    critical: false,
    event: {
      kind: 'Other',
      source: id,
      targets: [id],
      tags: [],
      effects: [{ kind: 'Move', label: 'Move' }],
    },
    use: {
      source: id,
      tags: [],
      penalty: 0,
      parts: [{ id, effects: [{ effect: { kind: 'Move', destination: to } }] }],
    },
    adjustments: new Map([[id, { opposition: [], support: [] }]]),
  }
}
